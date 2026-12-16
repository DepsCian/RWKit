import type { HeadConfig, PageData, TransformContext } from "vitepress";

export const SITE_ORIGIN = "https://depscian.github.io";
export const SITE_BASE = "/RWKit/";
export const SITE_URL = `${SITE_ORIGIN}${SITE_BASE}`;
export const REPO_URL = "https://github.com/DepsCian/RWKit";
export const SITE_DESCRIPTION =
  "RenderWare parser for JavaScript and TypeScript. Read DFF models, TXD textures and IFP animations from GTA III, Vice City and San Andreas, plus San Andreas FXP particle effects.";

const OG_IMAGE = `${SITE_URL}og.png`;

/** Returns the absolute, cleanUrls-aware, base-aware URL for a page's relative source path. */
export function canonicalUrl(relativePath: string): string {
  const withoutExtension = relativePath.replace(/\.md$/, "");
  if (withoutExtension === "index") return SITE_URL;
  if (withoutExtension.endsWith("/index")) {
    return `${SITE_URL}${withoutExtension.slice(0, -"index".length)}`;
  }
  return `${SITE_URL}${withoutExtension}`;
}

/** Stores the canonical URL in page data so head transforms and themes share one source. */
export function attachCanonical(pageData: PageData): void {
  pageData.frontmatter.canonicalUrl = canonicalUrl(pageData.relativePath);
}

const softwareSourceCode = {
  "@context": "https://schema.org",
  "@type": "SoftwareSourceCode",
  name: "RWKit",
  description: SITE_DESCRIPTION,
  codeRepository: REPO_URL,
  programmingLanguage: "TypeScript",
  license: "https://www.gnu.org/licenses/gpl-3.0.html",
  url: SITE_URL,
  author: { "@type": "Person", name: "DepsCian", url: "https://github.com/DepsCian" },
};

function metaFor(title: string, description: string, url: string): HeadConfig[] {
  return [
    ["link", { rel: "canonical", href: url }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "RWKit" }],
    ["meta", { property: "og:title", content: title }],
    ["meta", { property: "og:description", content: description }],
    ["meta", { property: "og:url", content: url }],
    ["meta", { property: "og:image", content: OG_IMAGE }],
    ["meta", { property: "og:image:width", content: "1280" }],
    ["meta", { property: "og:image:height", content: "640" }],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
    ["meta", { name: "twitter:title", content: title }],
    ["meta", { name: "twitter:description", content: description }],
    ["meta", { name: "twitter:image", content: OG_IMAGE }],
  ];
}

/** Builds per-page head tags (canonical, Open Graph, Twitter, home JSON-LD). */
export function pageHead({ pageData, title, description }: TransformContext): HeadConfig[] {
  const url = canonicalUrl(pageData.relativePath);
  const head = metaFor(title, pageData.description || description, url);
  if (pageData.relativePath === "index.md") {
    head.push(["script", { type: "application/ld+json" }, JSON.stringify(softwareSourceCode)]);
  }
  return head;
}
