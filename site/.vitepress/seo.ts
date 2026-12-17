import type { HeadConfig, PageData, TransformContext } from "vitepress";

export const SITE_ORIGIN = "https://depscian.github.io";
export const SITE_TITLE = "RWKit";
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

function resolveTitle(pageData: PageData): string {
  const title = pageData.title || SITE_TITLE;
  if (pageData.titleTemplate === false || title === SITE_TITLE) return title;
  return `${title} | ${SITE_TITLE}`;
}

function metaFor(title: string, description: string, url: string): HeadConfig[] {
  return [
    ["link", { rel: "canonical", href: url }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: SITE_TITLE }],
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

function tagKey([tag, attrs = {}]: HeadConfig): string | null {
  if (tag === "link" && attrs.rel === "canonical") return "link:canonical";
  if (tag === "meta" && typeof attrs.property === "string" && attrs.property.startsWith("og:")) {
    return `meta:${attrs.property}`;
  }
  if (tag === "meta" && typeof attrs.name === "string" && attrs.name.startsWith("twitter:")) {
    return `meta:${attrs.name}`;
  }
  if (tag === "script" && attrs.type === "application/ld+json") return "script:ld+json";
  return null;
}

/**
 * Sets route-specific tags (canonical, Open Graph, Twitter, home JSON-LD) in the page's
 * frontmatter head, replacing any page-defined tag with the same key and keeping unrelated
 * entries. VitePress renders them into the static HTML once and swaps them on client-side
 * navigation, so they never go stale.
 */
export function attachSeoHead(pageData: PageData): void {
  const url = canonicalUrl(pageData.relativePath);
  const tags = metaFor(resolveTitle(pageData), pageData.description || SITE_DESCRIPTION, url);
  if (pageData.relativePath === "index.md") {
    tags.push(["script", { type: "application/ld+json" }, JSON.stringify(softwareSourceCode)]);
  }
  const managedKeys = new Set(tags.map(tagKey));
  const existing = (pageData.frontmatter.head ?? []) as HeadConfig[];
  const unrelated = existing.filter((entry) => {
    const key = tagKey(entry);
    return key === null || !managedKeys.has(key);
  });
  pageData.frontmatter.head = [...unrelated, ...tags];
}

/** Keeps the built-in 404 page out of search indexes. It is the only static-only head tag. */
export function staticHead({ pageData }: TransformContext): HeadConfig[] {
  return pageData.relativePath === "404.md" ? [["meta", { name: "robots", content: "noindex" }]] : [];
}
