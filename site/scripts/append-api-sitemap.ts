import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE_URL } from "../.vitepress/seo";

const distDir = join(import.meta.dirname, "..", ".vitepress", "dist");
const apiUrlPrefix = `${SITE_URL}api/`;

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
  if (sitemap.includes(`<loc>${apiUrlPrefix}`)) return;
  const urls = await listApiUrls();
  if (urls.length === 0) throw new Error("No TypeDoc pages found under dist/api; run typedoc first.");
  const closing = "</urlset>";
  if (!sitemap.includes(closing)) throw new Error("sitemap.xml has no closing </urlset> tag.");
  const entries = urls.map((url) => `<url><loc>${url}</loc></url>`).join("");
  await writeFile(sitemapPath, sitemap.replace(closing, `${entries}${closing}`));
  console.log(`Appended ${urls.length} API pages to sitemap.xml`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
