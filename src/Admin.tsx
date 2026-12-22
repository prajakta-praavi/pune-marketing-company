import { useState, useEffect, useRef } from "react";
import { api, photo, Site } from "./feed";
import { Post, sections, slug } from "./content";
type Data = {
  site: Site;
  posts: Post[];
  images: string[];
  inbox: (Site & { type: string; id: string; status: string })[];
};
const modules = [
  "Overview",
  ...sections,
  "Categories",
  "Homepage Featured",
  "Ticker",
  "Promotions",
  "Submissions",
  "Inquiries",
  "Newsletter",
  "Media",
  "SEO",
  "Website",
];
const settings: Record<string, string[]> = {
  Categories: ["categories"],
  Promotions: ["banner", "instagramPost"],
  SEO: ["description", "verification", "ga"],
  Website: [
    "email",
    "phone",
    "whatsapp",
    "address",
    "Instagram",
    "Facebook",
    "LinkedIn",
    "YouTube",
    "team",
    "privacy",
    "terms",
  ],
};
const blank = (section: string): Post => ({
  section,
  id: "",
  title: "",
  summary: "",
  category: "",
  body: "",
  date: new Date().toISOString(),
  image: "",
  company: "",
  name: "",
  role: "",
  published: false,
  demo: false,
  featured: false,
  ticker: false,
  trending: false,
  views: 0,
});
export default function Admin() {
  const [data, set] = useState<Data>(),
    [tab, select] = useState("Overview"),
    [post, edit] = useState<Post>(),
    [original, key] = useState(""),
    [msg, say] = useState(""),
    [preview, show] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  async function load() {
    set(await api("admin"));
  }
  useEffect(() => {
    load().catch(() => {});
  }, []);
  async function run(work: () => Promise<void>) {
    say("Working…");
    try {
      await work();
      say("Saved");
    } catch (e) {
      say((e as Error).message);
    }
  }
  function save(kind: string, id: string | undefined, value: unknown) {
    if (!value && !confirm("Delete permanently?")) return;
    run(async () => {
      await api("admin/save", { kind, id, data: value });
      await load();
      edit(undefined);
    });
  }
  function start(p: Post) {
    key(p.id);
    edit(p);
    show("");
    say("");
    scrollTo(0, 0);
  }
  function insert(s: string) {
    const el = area.current;
    if (el && post) {
      edit({
        ...post,
        body: post.body.slice(0, el.selectionStart) + s + post.body.slice(el.selectionEnd),
      });
      el.focus();
    }
  }
  function upload(field: string) {
    return (
      <input
        type="file"
        accept="image/jpeg,image/webp,image/png"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file)
            run(async () => {
              const url = await api("admin/upload", { photo: await photo(file) });
              if (post)
                edit({
                  ...post,
                  [field]:
                    field === "gallery" ? [post.gallery, url].filter(Boolean).join(",") : url,
                });
              await load();
            });
        }}
      />
    );
  }
  if (!data)
    return (
      <form
        className="info form"
        onSubmit={(e) => {
          e.preventDefault();
          const password = new FormData(e.currentTarget).get("password");
          run(async () => {
            await api("login", { password });
            await load();
          });
        }}
      >
        <h2>Editorial sign in</h2>
        <input required aria-label="Admin password" name="password" type="password" />
        <button className="btn">Sign in</button>
        <output>{msg}</output>
        <a href="/">Return home</a>
      </form>
    );
  const posts = data.posts.filter((p) =>
    tab === "Homepage Featured" ? p.featured : tab === "Ticker" ? p.ticker : tab === p.section,
  );
  const categories = [
    ...new Set(
      [...(data.site["categories"] || "").split(","), ...data.posts.map((p) => p.category)]
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  return (
    <div className="admin">
      <div className="menu">
        <a href="/">← Publication</a>
        {modules.map((m) => (
          <button
            key={m}
            aria-pressed={tab === m}
            onClick={() => {
              select(m);
              edit(undefined);
              say("");
            }}
          >
            {m}
          </button>
        ))}
        <button
          onClick={async () => {
            await api("logout", {});
            set(undefined);
          }}
        >
          Sign out
        </button>
      </div>
      <div>
        <h2>{tab}</h2>
        <output role="status">{msg}</output>
        {tab === "Overview" && (
          <>
            {sections.map((s) => (
              <p key={s}>
                {s} · {data.posts.filter((p) => p.section === s).length}
              </p>
            ))}
            <p>Pending messages · {data.inbox.filter((r) => r.status === "Pending").length}</p>
          </>
        )}
        {settings[tab] && (
          <form
            className="form"
            key={tab}
            onSubmit={(e) => {
              e.preventDefault();
              save("site", "", {
                ...data.site,
                ...Object.fromEntries(new FormData(e.currentTarget)),
              });
            }}
          >
            {settings[tab].map((k) => (
              <label key={k}>
                {k}
                {k === "categories"
                  ? " · comma separated suggestions (edit assigned categories in articles)"
                  : k === "whatsapp"
                    ? " · country code and digits only"
                    : ""}
                <textarea name={k} defaultValue={data.site[k]} />
              </label>
            ))}
            <button className="btn">Save settings</button>
          </form>
        )}
        {tab === "Media" && (
          <>
            Upload public image {upload("image")}
            <div className="cards">
              {data.images.map((i) => (
                <label key={i}>
                  <img src={i} alt="Uploaded" />
                  <input readOnly value={i} onFocus={(e) => e.target.select()} />
                </label>
              ))}
            </div>
          </>
        )}
        {data.inbox
          .filter((r) => r.type === tab)
          .map((r) => (
            <div className="form" key={r.id}>
              {Object.entries(r).map(([k, v]) =>
                k === "photo" ? (
                  <img key={k} src={v} alt="Submission" />
                ) : (
                  <p key={k}>
                    {k} · {v}
                  </p>
                ),
              )}
              <div className="filters">
                {(tab === "Submissions" ? ["Approved", "Rejected"] : ["Handled"]).map((s) => (
                  <button key={s} onClick={() => save("inbox", r.id, s)}>
                    {s}
                  </button>
                ))}

                {tab === "Submissions" && r.status === "Approved" && (
                  <button
                    onClick={() => {
                      select("Startup Stories");
                      start({
                        ...blank("Startup Stories"),
                        title: r["company"] || "",
                        name: r["name"] || "",
                        role: r["role"] || "",
                        company: r["company"] || "",
                        category: r["industry"] || "",
                        body: r["message"] || "",
                      });
                    }}
                  >
                    Prepare draft
                  </button>
                )}
                <button onClick={() => save("inbox", r.id, null)}>Delete</button>
              </div>
            </div>
          ))}
        {!post ? (
          <>
            {sections.includes(tab) && (
              <button className="btn" onClick={() => start(blank(tab))}>
                New entry
              </button>
            )}
            {["Ticker", "Homepage Featured"].includes(tab) && (
              <p>Use the ticker or featured checkbox on an entry to add it here.</p>
            )}
            {posts.map((p) => (
              <div key={p.id} className="manage">
                <div>
                  {p.title}
                  <small>
                    {!p.published
                      ? "Draft"
                      : Date.parse(p.date) > Date.now()
                        ? "Scheduled"
                        : "Published"}{" "}
                    · {p.views} views
                  </small>
                </div>
                <button onClick={() => start(p)}>Edit</button>
                <button onClick={() => save("posts", p.id, null)}>Delete</button>
              </div>
            ))}
          </>
        ) : (
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              save("posts", original, { ...post, id: post.id || slug(post.title) });
            }}
          >
            <datalist id="categories">
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </datalist>
            {(
              [
                "title",
                "id",
                "summary",
                "category",
                "name",
                "company",
                "role",
                "tags",
                "image",
                "alt",
                "gallery",
                "media",
                "seo",
                "description",
                "headline",
              ] as const
            ).map((k) => (
              <label key={k}>
                {(
                  {
                    id: "URL slug · optional for English titles",
                    media: "YouTube or audio URL",
                    gallery: "Gallery · comma separated URLs",
                    seo: "SEO title",
                    description: "Meta description",
                    headline: "Ticker override",
                  } as Site
                )[k] || k}
                <input
                  required={["title", "summary", "category", "image"].includes(k)}
                  list={k === "category" ? "categories" : undefined}
                  value={post[k] || ""}
                  onChange={(e) => edit({ ...post, [k]: e.target.value })}
                />
                {(k === "image" || k === "gallery") && upload(k)}
              </label>
            ))}
            <label>
              Publish at · local time
              <input
                required
                type="datetime-local"
                value={new Date(
                  Date.parse(post.date) - new Date(post.date).getTimezoneOffset() * 60000,
                )
                  .toISOString()
                  .slice(0, 16)}
                onChange={(e) => {
                  if (e.target.value)
                    edit({ ...post, date: new Date(e.target.value).toISOString() });
                }}
              />
            </label>
            {(["demo", "published", "featured", "trending", "ticker"] as const).map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={post[k]}
                  onChange={() => edit({ ...post, [k]: !post[k] })}
                />{" "}
                {k}
              </label>
            ))}
            <div className="filters">
              {Object.entries({
                Heading: "\n## Heading\n",
                Paragraph: "\n\nParagraph\n",
                Bold: "**text**",
                Quote: "\n> Quote\n",
                Link: "[label](https://)",
                Image: "![description](/api/media/id)",
                Table: "\n|Column|Value|\n|---|---|\n|Item|Detail|\n",
              }).map(([k, v]) => (
                <button type="button" key={k} onClick={() => insert(v)}>
                  {k}
                </button>
              ))}
            </div>
            <textarea
              aria-label="Article Markdown"
              rows={18}
              required
              ref={area}
              value={post.body}
              onChange={(e) => edit({ ...post, body: e.target.value })}
            />
            <button
              type="button"
              onClick={() => run(async () => show(await api("admin/preview", { body: post.body })))}
            >
              Preview formatted text
            </button>
            <div className="copy" dangerouslySetInnerHTML={{ __html: preview }} />
            <button className="btn">Save {post.published ? "publication" : "draft"}</button>
            <button type="button" onClick={() => edit(undefined)}>
              Cancel
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
