import express from "express";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { randomUUID, timingSafeEqual } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { marked } from "marked";
import sanitize from "sanitize-html";
import { brand, sections, nav, path, link, seed } from "./src/content.ts";
const dev = process.argv.includes("--dev"),
  app = express(),
  port = Number(process.env.PORT || 5173);
const dir = process.env.DATA_DIR || ".private";
mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(dir + "/press.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, value TEXT);CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,data BLOB, private INTEGER)",
);
const get = (id) =>
  JSON.parse(db.prepare("SELECT value FROM records WHERE id=?").get(id)?.value || "null");
const put = (id, data) =>
  db.prepare("INSERT OR REPLACE INTO records VALUES (?,?)").run(id, JSON.stringify(data));
if (!get("posts")) put("posts", seed(Date.now()));
const visible = () =>
  get("posts")
    .filter((p) => p.published && Date.parse(p.date) <= Date.now())
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
const site = () => get("site") || {};
const base = (process.env.SITE_URL || "http://localhost:" + port).replace(/\/$/, "");
const sessions = new Map();
const limit = (n) =>
  rateLimit({ limit: n, windowMs: 600000, message: { error: "Please try again in ten minutes." } });
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff").set("X-Frame-Options", "DENY");
  if (req.path.startsWith("/api")) res.set("Cache-Control", "no-store");
  req.token = req.headers.cookie?.match(/(?:^|; )press=([\w-]+)/)?.[1];
  req.admin = sessions.get(req.token) > Date.now();
  if (
    req.method !== "GET" &&
    req.method !== "HEAD" &&
    (!req.is("application/json") ||
      (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host))
  )
    return res.sendStatus(403);
  next();
});
app.use("/api", express.json({ limit: "5mb" }));
app.post("/api/login", limit(8), (req, res) => {
  const key = process.env.ADMIN_PASSWORD;
  if (!key || key.length < 16)
    return res.status(503).json({ error: "Set ADMIN_PASSWORD on the server (16+ characters)." });
  const pass = Buffer.from(String(req.body.password));
  if (pass.length !== Buffer.byteLength(key) || !timingSafeEqual(pass, Buffer.from(key)))
    return res.status(401).json({ error: "Incorrect password" });
  const id = randomUUID();
  sessions.set(id, Date.now() + 28800000);
  res
    .cookie("press", id, {
      httpOnly: true,
      sameSite: "strict",
      secure: base.startsWith("https:"),
      maxAge: 28800000,
    })
    .json(true);
});
app.post("/api/logout", (req, res) => {
  sessions.delete(req.token);
  res.clearCookie("press").json(true);
});
const cache = new Map();
function render(body) {
  if (cache.has(body)) return cache.get(body);
  const html = sanitize(marked.parse(body), {
    allowedTags: [...sanitize.defaults.allowedTags, "img"],
    allowProtocolRelative: false,
  });
  if (cache.size >= 128) cache.clear();
  cache.set(body, html);
  return html;
}
app.post("/api/admin/preview", (req, res) =>
  req.admin ? res.json(render(req.body.body)) : res.sendStatus(403),
);
app.get("/api/feed", (req, res) =>
  res.json({ posts: visible().map((p) => ({ ...p, body: render(p.body) })), site: site() }),
);
const picture = async (data, hidden) => {
  if (!/^data:image\/(png|jpeg|webp);base64,/.test(data)) throw Error();
  const file = sharp(Buffer.from(data.split(",")[1], "base64"), { limitInputPixels: 22000000 });
  if (!["png", "webp", "jpeg"].includes((await file.metadata()).format)) throw Error();
  const id = randomUUID();
  db.prepare("INSERT INTO media VALUES(?,?,?)").run(
    id,
    await file.rotate().resize({ width: 1600, withoutEnlargement: true }).webp().toBuffer(),
    +hidden,
  );
  return "/api/media/" + id;
};
app.get("/api/media/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM media WHERE id=?").get(req.params.id);
  if (!row || (row.private && !req.admin)) return res.sendStatus(404);
  res.type("image/webp").end(row.data);
});
const str = z.string().trim().min(1).max(250);
const contact = {
  name: str,
  phone: z
    .string()
    .regex(/^[+\d ()-]{7,22}$/)
    .refine((v) => v.replace(/\D/g, "").length >= 7),
  message: z.string().trim().min(5).max(8000),
};
app.post("/api/send", limit(20), async (req, res) => {
  const row = z
    .object({ email: z.email(), type: z.enum(["Newsletter", "Inquiries", "Submissions"]) })
    .parse(req.body);
  if (row.type !== "Newsletter") Object.assign(row, z.object(contact).parse(req.body));
  if (row.type === "Inquiries") Object.assign(row, z.object({ service: str }).parse(req.body));
  if (row.type === "Submissions") {
    Object.assign(
      row,
      z
        .object({
          company: str,
          role: str,
          industry: str,
          website: z.url({ protocol: /^https?$/ }),
          consent: z.literal("on"),
        })
        .parse(req.body),
    );
    if (req.body.photo) row.photo = await picture(req.body.photo, true);
  }
  const inbox = get("inbox") || [];
  if (row.type !== "Newsletter" || !inbox.some((r) => r.type === row.type && r.email === row.email))
    put("inbox", [
      { ...row, id: randomUUID(), date: new Date().toISOString(), status: "Pending" },
      ...inbox,
    ]);
  res.json(true);
});
app.post("/api/view", limit(180), (req, res) => {
  const posts = get("posts"),
    p = posts.find((v) => v.id === req.body.id && v.published);
  if (p) {
    p.views++;
    put("posts", posts);
  }
  res.json(true);
});
app.use("/api/admin", (req, res, next) =>
  req.admin ? next() : res.status(401).json({ error: "Please sign in." }),
);
app.get("/api/admin", (req, res) =>
  res.json({
    posts: get("posts"),
    site: site(),
    inbox: get("inbox") || [],
    images: db
      .prepare("SELECT id FROM media WHERE private=0")
      .all()
      .map((r) => "/api/media/" + r.id),
  }),
);
app.post("/api/admin/upload", async (req, res) => res.json(await picture(req.body.photo, false)));
app.post("/api/admin/save", (req, res) => {
  const { kind, id, data } = req.body;
  if (kind === "site") put("site", z.record(z.string(), z.string().max(4000)).parse(data));
  else if (kind === "inbox") {
    let rows = get("inbox") || [];
    const item = rows.find((r) => r.id === id);
    if (data) item.status = z.enum(["Approved", "Rejected", "Handled"]).parse(data);
    else {
      if (item?.photo) db.prepare("DELETE FROM media WHERE id=?").run(item.photo.split("/").pop());
      rows = rows.filter((r) => r.id !== id);
    }
    put("inbox", rows);
  } else if (kind === "posts") {
    const posts = get("posts").filter((p) => p.id !== id);
    if (data) {
      const p = z
        .object({
          id: str.regex(/^[a-z0-9-]+$/),
          section: z.enum(sections),
          date: z.iso.datetime(),
          title: str,
          summary: z.string().trim().min(1).max(2000),
          body: z.string().min(1),
          category: str,
          image: str.regex(/^(\/[^/]|https:\/\/)/),
          published: z.boolean(),
        })
        .passthrough()
        .parse(data);
      if (posts.some((r) => r.id === p.id))
        return res.status(409).json({ error: "Choose a unique URL slug." });

      posts.unshift(p);
    }
    put("posts", posts);
  } else return res.sendStatus(400);
  res.json(true);
});
app.use("/api", (err, req, res, next) =>
  res
    .status(400)
    .json({ error: "Check the fields and image format. Use JPEG, PNG or WebP under 3 MB." }),
);
app.use("/api", (req, res) => res.sendStatus(404));
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const pages = [...nav, "Feature Your Business", "Privacy Policy", "Terms and Conditions", "Search"];
app.get("/robots.txt", (req, res) =>
  res.type("text").send("User-agent: *\nDisallow: /admin\nSitemap: " + base + "/sitemap.xml"),
);
app.get("/sitemap.xml", (req, res) =>
  res
    .type("xml")
    .send(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        [...pages.map(link), ...visible().map(path)]
          .map((p) => "<url><loc>" + esc(base + p) + "</loc></url>")
          .join("") +
        "</urlset>",
    ),
);
app.get("/rss.xml", (req, res) =>
  res.type("xml").send(
    '<rss version="2.0"><channel><title>' +
      brand +
      "</title><link>" +
      base +
      "</link><description>Pune business journal</description>" +
      visible()
        .filter((p) => p.section !== sections[5])
        .map(
          (p) =>
            "<item><title>" +
            esc((p.demo ? "Demo · " : "") + p.title) +
            "</title><link>" +
            base +
            path(p) +
            "</link><pubDate>" +
            new Date(p.date).toUTCString() +
            "</pubDate></item>",
        )
        .join("") +
      "</channel></rss>",
  ),
);
let vite;
if (dev) {
  vite = await (
    await import("vite")
  ).createServer({ server: { middlewareMode: true }, appType: "custom" });
  app.use(vite.middlewares);
} else app.use(express.static("dist", { index: false }));
app.use(async (req, res) => {
  const p = visible().find((r) => path(r) === req.path),
    s = site(),
    page = pages.find((r) => link(r) === req.path);
  const title = (p?.seo || p?.title || page || "Page") + " | " + brand,
    desc =
      p?.description ||
      p?.summary ||
      s.description ||
      "Business stories, founders and marketing from Pune.",
    url = base + req.path,
    img = new URL(p?.image || "/emblem.png", base).href;
  const schema = [{ "@type": "Organization", name: brand, url: base, logo: base + "/emblem.png" }];
  if (p) {
    schema.push({
      "@type":
        p.section === sections[2]
          ? "NewsArticle"
          : p.section === sections[5]
            ? "Service"
            : "Article",
      name: p.title,
      headline: p.title,
      datePublished: p.date,
      image: img,
      description: desc,
    });
    if (p.section === sections[0])
      schema.push({ "@type": "Person", name: p.name, jobTitle: p.role });
    const faq = [...p.body.matchAll(/^### (.+)\r?\n([^\r\n]+)/gm)].map((m) => ({
      "@type": "Question",
      name: m[1],
      acceptedAnswer: { "@type": "Answer", text: m[2] },
    }));
    if (faq.length && p.section === sections[5])
      schema.push({ "@type": "FAQPage", mainEntity: faq });
  }
  const head =
    "<title>" +
    esc(title) +
    '</title><link rel="canonical" href="' +
    esc(url) +
    '">' +
    Object.entries({
      description: desc,
      "og:description": desc,
      "og:title": title,
      "og:image": img,
      "og:url": url,
      "twitter:card": "summary_large_image",
      "twitter:title": title,
      "twitter:image": img,
      "google-site-verification": s.verification || "",
      robots: p?.demo || (!page && !p) ? "noindex" : "index,follow",
    })
      .map(
        ([k, v]) =>
          "<meta " +
          (k.startsWith("og:") ? "property" : "name") +
          '="' +
          k +
          '" content="' +
          esc(v) +
          '">',
      )
      .join("") +
    '<script type="application/ld+json">' +
    JSON.stringify({ "@context": "https://schema.org", "@graph": schema }).replaceAll(
      "<",
      "\\u003c",
    ) +
    "</script>";
  let html = readFileSync(dev ? "index.html" : "dist/index.html", "utf8");
  if (dev) html = await vite.transformIndexHtml(req.originalUrl, html);
  res
    .status(page || p || req.path === "/admin" ? 200 : 404)
    .type("html")
    .send(
      html
        .replace("<!--head-->", () => head)
        .replace(
          '<div id="root"></div>',
          () =>
            '<div id="root">' +
            (p
              ? "<h1>" + esc((p.demo ? "Demo · " : "") + p.title) + "</h1>" + render(p.body)
              : "") +
            "</div>",
        ),
    );
});
app.listen(port, process.env.HOST || "127.0.0.1", () => console.log(base));
