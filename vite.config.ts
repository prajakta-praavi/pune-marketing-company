import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { resolve } from "node:path";
export default defineConfig({
  plugins: [react(), tailwind()],
  resolve: { alias: { "@": resolve("src") } },
  server: {
    fs: {
      deny: [".env", ".env.*", "**/.git/**", "**/.private/**", "**/*.sqlite*", "**/*.{crt,pem}"],
    },
  },
});
