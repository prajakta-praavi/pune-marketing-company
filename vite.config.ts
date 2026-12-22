import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { resolve } from "node:path";
import { marked } from "marked";
import sanitize from "sanitize-html";
import { brand, seed, path, nav, link } from "./src/content";

const staticEdition = process.env["VERCEL"] === "1" || process.env["STATIC_EDITION"] === "1";
export default defineConfig({
  define: { "import.meta.env.STATIC_EDITION": JSON.stringify(staticEdition) },
  plugins: [
    react(),
    tailwind(),
    staticEdition && {
      name: "public-edition",
      apply: "build",
      generateBundle() {
        const posts = seed(Date.now())
          .filter((p) => p.published && Date.parse(p.date) <= Date.now())
          .map((p) => ({ ...p, body: sanitize(marked.parse(p.body, { async: false })) }));
        const base =
          "https://" +
          (process.env["VERCEL_PROJECT_PRODUCTION_URL"] || "pune-marketing-company.vercel.app");
        const emit = (fileName: string, source: string) =>
          this.emitFile({ type: "asset", fileName, source });
        emit("edition.json", JSON.stringify({ posts, site: {} }));
        const urls = [...nav, "Feature Your Business", "Terms and Conditions", "Privacy Policy"]
          .map(link)
          .concat(posts.map(path));
        emit(
          "sitemap.xml",
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
            urls.map((u) => "<url><loc>" + base + u + "</loc></url>").join("") +
            "</urlset>",
        );
        emit(
          "rss.xml",
          '<rss version="2.0"><channel><title>' +
            brand +
            "</title><link>" +
            base +
            "</link><description>Demo edition</description>" +
            posts
              .filter((p) => p.ticker)
              .map(
                (p) =>
                  "<item><title><![CDATA[Demo · " +
                  p.title +
                  "]]></title><link>" +
                  base +
                  path(p) +
                  "</link></item>",
              )
              .join("") +
            "</channel></rss>",
        );
      },
    },
  ],
  resolve: { alias: { "@": resolve("src") } },
  server: {
    fs: {
      deny: [".env", ".env.*", "**/.git/**", "**/.private/**", "**/*.sqlite*", "**/*.{crt,pem}"],
    },
  },
});
