import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";
import { REPO_URL, SITE_BASE, SITE_DESCRIPTION, SITE_URL, SITE_TITLE, attachSeoHead, staticHead } from "./seo";
import { sidebar } from "./sidebar";

const rwkitSource = fileURLToPath(new URL("../../src/index.ts", import.meta.url));

export default defineConfig({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  base: SITE_BASE,
  lang: "en-US",
  cleanUrls: true,
  lastUpdated: true,
  srcExclude: ["README.md"],
  sitemap: { hostname: SITE_URL },
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: `${SITE_BASE}favicon.svg` }],
    ["meta", { name: "theme-color", content: "#0b1220" }],
    ["meta", { name: "google-site-verification", content: "2Q8SNl4x_Eb959PKsZbBH9FPTdGpJRJkHF0yY-6uj8U" }],
  ],
  transformPageData: attachSeoHead,
  transformHead: staticHead,
  vite: {
    resolve: { alias: { rwkit: rwkitSource } },
    server: { fs: { allow: ["..", "../.."] } },
  },
  themeConfig: {
    search: { provider: "local" },
    editLink: {
      pattern: `${REPO_URL}/edit/master/site/:path`,
      text: "Edit this page on GitHub",
    },
    socialLinks: [
      { icon: "github", link: REPO_URL },
      { icon: "npm", link: "https://www.npmjs.com/package/rwkit" },
    ],
    nav: [
      { text: "Guide", link: "/guide/getting-started" },
      { text: "Formats", link: "/formats/dff" },
      { text: "Examples", link: "/examples/txd-to-png" },
      { text: "Demo", link: "/demo" },
      { text: "API", link: "/api/", target: "_self" },
      { text: "FAQ", link: "/faq" },
    ],
    sidebar,
  },
});
