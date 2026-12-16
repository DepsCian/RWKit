# RWKit documentation site

Static site for https://depscian.github.io/RWKit/ (base `/RWKit/`), built with VitePress plus TypeDoc. It is not a workspace member: `site/package.json` is private and has its own `bun.lock`.

## Layout

- `*.md`, `guide/`, `formats/`, `examples/`, `migration/`: pages. Each needs `title` and `description` frontmatter (they feed SEO tags).
- `.vitepress/config.ts`: site config (`srcExclude` hides this README). `seo.ts`: per-route SEO. `sidebar.ts`: sidebar.
- `.vitepress/theme/`: default theme plus the `TxdInspector` demo (`demo/README.md`). It is not registered globally: `demo.md` imports it with `<script setup>`, so only `/demo` loads its code.
- `scripts/append-api-sitemap.ts`: adds the TypeDoc HTML pages to `sitemap.xml` (see Build).
- `public/`: `favicon.svg`, `og.svg`, `og.png`, `llms.txt`. No `robots.txt` (not honored under `/RWKit/`).
- `typedoc.json`: API reference, written to `.vitepress/dist/api` after the VitePress build. TypeDoc hardcodes `Documentation for <name>` as the meta description of every API page; it has no option to change it.

## Commands

- `bun install` then `bun run dev` (live site), `bun run build` (VitePress, TypeDoc, then the sitemap script), `bun run preview` (serves `/RWKit/` on 4173).
- `bun run typecheck:examples` typechecks `snippets/` with `snippets/tsconfig.json`, which maps `rwkit` to `../../src/index.ts`.

## SEO

`transformPageData` (`attachSeoHead` in `seo.ts`) appends canonical, `og:*`, `twitter:*` (and the SoftwareSourceCode JSON-LD on the home page only) to `frontmatter.head`. VitePress renders them once into the static HTML and swaps them on client-side navigation, so they never go stale. `transformHead` only adds `noindex` to the built-in 404 page, which has no canonical.

## Build

`bun run build` runs VitePress, then TypeDoc, then `scripts/append-api-sitemap.ts`, which appends every `dist/api/**/*.html` URL to `dist/sitemap.xml` (sorted, no `lastmod`; it first removes existing API entries, so reruns never leave stale or duplicate URLs).

## Demo limits

Files up to 64 MiB, first section must be the TXD dictionary. A mip level is previewed only if both sides are at most 16384 pixels and `width * height * 4` is at most 128 MiB; larger levels show an inline message and keep metadata listed.

## Source alias

`vite.resolve.alias` maps `rwkit` to `../src/index.ts` (resolved from the config file), so pages and demo code compile against live source. Vite transpiles the TypeScript; no extra plugin. TypeDoc reads `../tsconfig.json` and `../src/index.ts`.

The API reference is not a VitePress page. Link it with raw HTML, `<a href="/RWKit/api/" target="_self">API</a>`, so the router does not intercept it. A markdown link to `/api/` fails the dead-link check.

## Deployment

`.github/workflows/docs.yml` (`Docs`): `docs-build` runs on PRs and master pushes touching `site/`, `src/`, root `tsconfig.json`, `package.json`, `bun.lock` or the workflow, and cancels superseded builds of the same ref (job-level concurrency, so an active deploy is never cancelled); `docs-deploy` publishes on master push and manual dispatch only, in the `pages` group without cancellation. Its first step compares `github.sha` with the current head of master and skips `deploy-pages` when master has moved on, so an older build cannot overwrite a newer one.
One-time setup: repository Settings -> Pages -> Source: GitHub Actions.
TypeScript is held at 5.x because TypeDoc does not yet support 7.

## Page ownership

| Pages | Writer |
| --- | --- |
| `index.md`, config, theme, workflow, `public/` | scaffold |
| `guide/*`, `faq.md`, `migration/*` | guide author |
| `formats/*` | format reference author |
| `examples/*` and `snippets/` (runnable code the pages embed) | examples author |
| `demo.md`, `.vitepress/theme/TxdInspector.vue`, `.vitepress/theme/demo/` | demo author |

## OG image

`public/og.svg` is hand drawn. `public/og.png` (1280x640) is rendered with `rsvg-convert -w 1280 -h 640 public/og.svg -o public/og.png`. Re-run it after editing the SVG.
