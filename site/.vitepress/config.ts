import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";
import { REPO_URL, SITE_BASE, SITE_DESCRIPTION, SITE_URL, attachCanonical, pageHead } from "./seo";
import { sidebar } from "./sidebar";

const rwkitSource = fileURLToPath(new URL("../../src/index.ts", import.meta.url));

export default defineConfig({
  title: "RWKit",
  description: SITE_DESCRIPTION,
  base: SITE_BASE,
  lang: "en-US",
  cleanUrls: true,
  lastUpdated: true,
  sitemap: { hostname: SITE_URL },
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: `${SITE_BASE}favicon.svg` }],
    ["meta", { name: "theme-color", content: "#0b1220" }],
  ],
  transformPageData: attachCanonical,
  transformHead: pageHead,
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
