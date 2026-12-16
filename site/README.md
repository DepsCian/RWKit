# RWKit documentation site

Static site for https://depscian.github.io/RWKit/ (base `/RWKit/`), built with VitePress plus TypeDoc. It is not a workspace member: `site/package.json` is private and has its own `bun.lock`.

## Layout

- `*.md`, `guide/`, `formats/`, `examples/`, `migration/`: pages. Each needs `title` and `description` frontmatter (they feed SEO tags).
- `.vitepress/config.ts`: site config. `seo.ts`: canonical, Open Graph, Twitter and home JSON-LD. `sidebar.ts`: sidebar.
- `.vitepress/theme/`: default theme plus the global `TxdInspector` component (registered in `index.ts`).
- `public/`: `favicon.svg`, `og.svg`, `og.png`, `llms.txt`. No `robots.txt` (not honored under `/RWKit/`).
- `typedoc.json`: API reference, written to `.vitepress/dist/api` after the VitePress build.

## Commands

- `bun install` then `bun run dev` (live site), `bun run build` (site + API), `bun run preview` (serves `/RWKit/` on 4173).
- `bun run typecheck:examples` typechecks `snippets/` with `snippets/tsconfig.json`, which maps `rwkit` to `../../src/index.ts`.

## Source alias

`vite.resolve.alias` maps `rwkit` to `../src/index.ts` (resolved from the config file), so pages and demo code compile against live source. Vite transpiles the TypeScript; no extra plugin. TypeDoc reads `../tsconfig.json` and `../src/index.ts`.

The API reference is not a VitePress page. Link it with raw HTML, `<a href="/RWKit/api/" target="_self">API</a>`, so the router does not intercept it. A markdown link to `/api/` fails the dead-link check.

## Deployment

`.github/workflows/docs.yml` (`Docs`): `docs-build` runs on PRs and master pushes touching `site/`, `examples/`, `src/` or the workflow; `docs-deploy` publishes on master push and manual dispatch only.
One-time setup: repository Settings -> Pages -> Source: GitHub Actions.
TypeScript is held at 5.x because TypeDoc does not yet support 7.

## Page ownership

| Pages | Writer |
| --- | --- |
| `index.md`, config, theme, workflow, `public/` | scaffold |
| `guide/*`, `faq.md`, `migration/*` | guide author |
| `formats/*` | format reference author |
| `examples/*` and `snippets/` (runnable code the pages embed) | examples author |
| `demo.md`, `.vitepress/theme/TxdInspector.vue` | demo author |

## OG image

`public/og.svg` is hand drawn. `public/og.png` (1280x640) is rendered with `rsvg-convert -w 1280 -h 640 public/og.svg -o public/og.png`. Re-run it after editing the SVG.
