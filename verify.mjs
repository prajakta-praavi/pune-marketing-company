import { chromium } from "playwright-core";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import sharp from "sharp";
process.env.PORT = "5413";
process.env.DATA_DIR = tmpdir() + "/press-" + randomUUID();
process.env.ADMIN_PASSWORD = randomUUID();
await import("./server.mjs");
let browser;
try {
  const base = "http://localhost:5413";
  const req = (u, d, c = "") =>
    fetch(
      base + "/api/" + u,
      d
        ? {
            method: "POST",
            headers: { "content-type": "application/json", cookie: c },
            body: JSON.stringify(d),
          }
        : { headers: { cookie: c } },
    );
  assert.equal((await req("admin")).status, 401);
  const cookie = (await req("login", { password: process.env.ADMIN_PASSWORD })).headers
    .get("set-cookie")
    .split(";")[0];
  const data = await (await req("admin", null, cookie)).json();
  assert.equal(data.posts.length, 60);
  for (const published of [false, true]) {
    const post = {
      ...data.posts[0],
      id: "test",
      published,
      date: new Date(Date.now() + 600000).toISOString(),
    };
    assert.ok((await req("admin/save", { kind: "posts", id: "test", data: post }, cookie)).ok);
    assert.equal((await (await req("feed")).json()).posts.length, 60);
  }
  const draft = {
    ...data.posts[0],
    id: "test",
    published: true,
    featured: false,
    body: "## Test body",
  };
  assert.ok((await req("admin/save", { kind: "posts", id: "test", data: draft }, cookie)).ok);
  assert.equal((await (await req("feed")).json()).posts.length, 61);
  assert.ok((await req("admin/save", { kind: "posts", id: "test", data: null }, cookie)).ok);
  assert.equal((await (await req("feed")).json()).posts.length, 60);
  for (const url of ["/rss.xml", "/sitemap.xml", "/robots.txt"]) {
    assert.ok((await fetch(base + url)).ok);
  }
  const photo =
    "data:image/webp;base64," + (await sharp("public/0.webp").toBuffer()).toString("base64");
  assert.ok(
    (
      await req("send", {
        type: "Submissions",
        name: "Test",
        message: "hello there",
        phone: "123456789",
        email: "hello@example.com",
        industry: "Retail",
        role: "Owner",
        company: "Test",
        website: "https://example.com",
        consent: "on",
        photo,
      })
    ).ok,
  );
  const row = (await (await req("admin", null, cookie)).json()).inbox[0];
  assert.equal((await fetch(base + row.photo)).status, 404);
  assert.ok((await fetch(base + row.photo, { headers: { cookie } })).ok);
  console.log("API passed");
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(5500);
  page.on("pageerror", console.error);
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  for (let width of [1440, 390]) {
    await page.setViewportSize({ width, height: 940 });
    await page.goto(base);
    await page.waitForSelector(".hero");
    assert.equal(
      await page.locator(".cover").getAttribute("href"),
      "/business-leaders/" + data.posts[0].id,
    );
    await page.waitForTimeout(1100);
    await sharp(await page.screenshot())
      .resize(Math.min(990, width))
      .toFile("check" + width + ".jpg");
    for (const url of [
      "/",
      "/case-studies",
      "/marketing-services",
      "/contact-us",
      "/feature-your-business",
      "/search",
      "/about-us",
      "/business-leaders/" + data.posts[0].id,
    ]) {
      await page.goto(base + url);
      await page.waitForSelector("main");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, url);
    }
    await page.goto(base + "/search");
    await page.fill("main input", "Paithani");
    assert.ok((await page.locator(".card").count()) > 0);
    await page.goto(base + "/case-studies");
    await page.getByRole("button", { name: "Healthcare" }).click();
    assert.equal(await page.locator(".card").count(), 1);
    await page.locator(".card").first().click();
    await page.waitForSelector("article");
  }
  await page.goto(base + "/contact-us");
  await page.fill("main input[name=name]", "Reader");
  await page.fill("main input[name=phone]", "123456789");
  await page.fill("main input[name=email]", "reader@example.com");
  await page.fill("main textarea", "Inquiry");
  await page.click("main button");
  await page.getByText(/was received/).waitFor();
  await page.goto(base + "/admin");
  await page.fill("input", process.env.ADMIN_PASSWORD);
  await page.click("button");
  await page.waitForSelector(".menu");
  console.log("Browser passed");
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser?.close();
  process.exit(process.exitCode || 0);
}
