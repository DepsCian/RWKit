---
title: "Use RWKit in the browser"
description: "Parse GTA TXD, DFF, IFP and FXP files in a Vite browser app with RWKit: the Buffer polyfill recipe, exact errors, TypeScript setup and bundle size."
---

# Use RWKit in the browser

RWKit is written for Node.js, but it runs in a browser bundle with two requirements: the input you pass to a parser must have the Node `Buffer` API, and DFF parsing and `dispose()` also need a global `Buffer`. This page has the minimal recipe for Vite, the reason behind each requirement, the errors you see when one is missing, and what was and was not tested.

The [live demo](/demo) is a working reference implementation. Its source is in [`site/.vitepress/theme/demo`](https://github.com/DepsCian/RWKit/tree/master/site/.vitepress/theme/demo).

## What is the minimal setup in Vite?

```sh
bun add rwkit buffer
```

```ts
import { Buffer } from "buffer";
import { TxdParser, decodeTextureMipmap } from "rwkit";

(globalThis as { Buffer?: typeof Buffer }).Buffer = Buffer;

const input = document.querySelector<HTMLInputElement>("#file")!;

input.addEventListener("change", async () => {
  const file = input.files?.[0];
  if (!file) return;

  const parser = new TxdParser(Buffer.from(await file.arrayBuffer()));
  const { textureDictionary } = parser.parseStructure();
  const [texture] = textureDictionary.textureNatives;
  const rgba = decodeTextureMipmap(texture, 0);
  console.log(texture.textureName, texture.width, texture.height, rgba.length);
});
```

No Vite configuration is needed. The same pattern works for `DffParser`, `IfpParser` and `TxdParser`; registering the global is the one recipe that covers all of them. To keep the cost off pages that do not need it, load both modules with `await import("buffer")` and `await import("rwkit")` on first use, as the demo does.

## Why are a Buffer input and a global Buffer needed?

Two separate facts, both verified in Chromium against a Vite production bundle:

- **The input must have the Buffer API.** This applies to `DffParser`, `IfpParser` and `TxdParser`. The byte reader calls `readUInt8`, `readUInt16LE`, `readUInt32LE`, `readInt8`, `readInt16LE`, `readInt32LE`, `readFloatLE`, `toString("ascii", start, end)` and `subarray` on the object you pass to the constructor. A `Uint8Array` has `subarray` and a `toString` that ignores its arguments, but not the numeric reads or the ASCII slice, and an `ArrayBuffer` has none of them. Use `Buffer.from(arrayBuffer)` from the `buffer` package.
- **A global `Buffer` is needed only for DFF parsing and `dispose()`.** The DFF record reader calls `Buffer.from`, and every parser's `dispose()` calls `Buffer.alloc`. TXD, IFP and FXP parsing never touch the global: with Buffer-API input and no global, they parsed correctly in the test. Importing `Buffer` from `buffer` in your module does not create the global; assign it to `globalThis` as in the recipe above.

The declared constructor type is the Node `Buffer`, so TypeScript with `@types/node` also rejects `Uint8Array` and `ArrayBuffer`.

## Which errors appear when it is wrong?

All of these were reproduced. Several are misleading because the real cause is the input type, not the file.

| Setup | Result |
| --- | --- |
| `new TxdParser(new Uint8Array(buffer))` | `this._stream.readUInt32LE is not a function` |
| `new DffParser(new Uint8Array(buffer))` | `Structure version not found.` |
| `new IfpParser(new Uint8Array(buffer))` | `Unsupported IFP version` |
| Buffer-API input, but no global `Buffer`, DFF parsing | `ReferenceError: Buffer is not defined` |
| Same, calling `dispose()` on any parser | `ReferenceError: Buffer is not defined` |
| `Buffer` imported from `buffer` but not assigned to `globalThis` | the same `ReferenceError` for DFF and `dispose()`; TXD, IFP and FXP parse fine |

If you see `Unsupported IFP version` or `Structure version not found.` on a file that works in Node.js, check the input type first.

## What about TypeScript?

`lib/core/byte-stream.d.ts` refers to the global `Buffer` type. In a browser project without `@types/node`, `tsc` reports `TS2591: Cannot find name 'Buffer'` inside the library declaration file. Either:

- install `@types/node` as a dev dependency, or
- set `"skipLibCheck": true`. The unresolved `Buffer` type then resolves to `any`, so the constructor accepts any argument and you lose the input check.

With `@types/node` installed, `new TxdParser(new Uint8Array(1))` is a compile error (`Uint8Array` is not assignable to `Buffer`), and the snippet above compiles because `buffer` resolves to the Node `Buffer` type. This was checked with TypeScript 5.9.3 and `moduleResolution: "bundler"`. Without `@types/node` and with `skipLibCheck` on, the snippet also compiles.

## Does parseFxpFile work in the browser?

No. `parseFxpFile(path)` reads from disk with `require("node:fs")`. In a Vite browser bundle `node:fs` is replaced by an empty stub, the build prints an "externalized" warning, and calling it throws `TypeError: ... readFileSync is not a function`. Read the file yourself and call `parseFxpContent(text)` instead; it was verified in the browser.

## How much does it add to the bundle?

Measured with Vite 8 on 2026-12-17, single minified chunk, gzip level 9, importing the published `rwkit` 1.1.1 package (CommonJS build):

| Contents | Raw | Gzip |
| --- | --- | --- |
| Whole library | 57,224 B | 14,696 B |
| `TxdParser` only | 57,182 B | 14,679 B |
| `buffer` polyfill | 26.84 kB | 8.17 kB |

The published package is CommonJS, so the bundler cannot tree-shake it: importing only `TxdParser` saves 42 bytes. The demo on this site measures differently because VitePress (Vite 5.4) compiles the TypeScript source directly through an alias, which tree-shakes. Its lazy chunks, measured from the same build, are about 14 kB raw / 4.5 kB gzip for RWKit and about 28 kB raw / 8.5 kB gzip for the polyfill. Do not expect those figures from `npm install rwkit`.

## What was not verified?

- Runtime behavior in webpack and esbuild bundles. Their builds succeeded, but those bundles were never run in a browser. esbuild needs `--external:node:fs` and webpack needs a `node:` scheme replacement because of the `node:fs` import.
- Vite dev server mode. Only production builds were run.
- Browsers other than Chromium, and Vite versions other than 8.
- Rollup without `@rollup/plugin-commonjs`: it fails with `"TxdParser" is not exported by lib/index.js`. With the plugin it builds.
- A hand-written global shim with only `alloc` and `from`, paired with a Buffer-like input, worked in one test. It is not recommended here; use the `buffer` package.

## Related pages

- [Live TXD viewer](/demo)
- [Getting started](/guide/getting-started)
- [TXD format reference](/formats/txd)
