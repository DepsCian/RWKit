import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE_URL } from "../.vitepress/seo";

const distDir = join(import.meta.dirname, "..", ".vitepress", "dist");
const apiUrlPrefix = `${SITE_URL}api/`;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function listApiUrls(): Promise<string[]> {
  const entries = await readdir(join(distDir, "api"), { recursive: true });
  return entries
    .map((entry) => entry.split("\\").join("/"))
    .filter((entry) => entry.endsWith(".html"))
    .sort()
    .map((entry) => (entry === "index.html" ? apiUrlPrefix : `${apiUrlPrefix}${entry}`));
}

async function main(): Promise<void> {
  const sitemapPath = join(distDir, "sitemap.xml");
  const sitemap = await readFile(sitemapPath, "utf8");
  const urls = await listApiUrls();
  if (urls.length === 0) throw new Error("No TypeDoc pages found under dist/api; run typedoc first.");
  const closing = "</urlset>";
  if (!sitemap.includes(closing)) throw new Error("sitemap.xml has no closing </urlset> tag.");
  const staleApiEntry = new RegExp(`<url><loc>${escapeRegExp(apiUrlPrefix)}[^<]*</loc>(?:(?!</url>).)*</url>`, "g");
  const withoutApi = sitemap.replace(staleApiEntry, "");
  const entries = urls.map((url) => `<url><loc>${url}</loc></url>`).join("");
  await writeFile(sitemapPath, withoutApi.replace(closing, `${entries}${closing}`));
  console.log(`Synced ${urls.length} API pages in sitemap.xml`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
