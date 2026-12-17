---
title: "RWKit FAQ: GTA DFF, TXD, IFP and FXP parsing"
description: "Answers about RWKit: supported GTA games and formats, Node.js and Bun, TypeScript types, license, error handling, TXD mip levels and rw-parser-ng."
---

# FAQ

## Which GTA games does RWKit support?

RWKit targets GTA III, Vice City and San Andreas. The [version table](/guide/getting-started#which-games-and-renderware-versions-are-supported) lists the RenderWare versions it recognizes, from 3.1.0.0 (GTA III on PS2) to 3.6.0.3 (San Andreas). FXP particle effect files are San Andreas only.

## Which file formats can RWKit read?

Four: DFF models, TXD texture dictionaries, IFP animations (ANP3 and ANPK) and FXP particle effects. See [DFF](/formats/dff), [TXD](/formats/txd), [IFP](/formats/ifp) and [FXP](/formats/fxp). RWKit parses files; it does not write them.

## Does RWKit work in Node.js and Bun?

Yes. The documentation snippets were run with Bun, and the compiled package build was also checked under Node.js 26 for all four parsers. The package ships a compiled CommonJS build in `lib/` and exposes it through both `import` and `require`. See [getting started](/guide/getting-started) for install commands.

## Can I use RWKit in the browser?

Yes, with a Buffer. The parsers need Buffer-style input, and DFF parsing and `dispose()` also need a global `Buffer`; the dedicated [browser guide](/guide/browser) covers the verified setup. One thing applies everywhere: `parseFxpFile` reads from the filesystem and is Node.js only, so use `parseFxpContent` with a string when you already have the text.

## Does RWKit include TypeScript types?

Yes. The package is written in TypeScript and publishes declarations (`lib/index.d.ts`) next to the compiled code. Result types such as `RwDff`, `RwTxd`, `RwIfp` and `FxProject`, and enums such as `DffModelType` and `IfpVersion`, are exported from the package root. The <a href="/RWKit/api/" target="_self">API reference</a> lists them all.

## Does RWKit have runtime dependencies?

No. The package declares no runtime dependencies, only development tooling. It expects a Node.js `Buffer` as input for the binary formats; see [getting started](/guide/getting-started).

## What license is RWKit under, and what does that mean?

RWKit is licensed under GPL-3.0. In one sentence: this is a copyleft license, so software that you distribute and that includes RWKit has to be offered under GPL-3.0 terms too; read the [LICENSE](https://github.com/DepsCian/RWKit/blob/master/LICENSE) text and ask a lawyer if your case is unclear. This is not legal advice.

## How do parse errors surface?

Parsers throw. Most format errors are `RwParseError` (an `Error` subclass), so `error instanceof RwParseError` catches them. A few cases are different: `DffParser` throws `RwParseStructureNotFoundError` (a subclass of `RwParseError`), an unrecognized IFP signature throws a plain `Error`, and low-level out-of-range reads throw `RangeError`. Each format page has an error example: [DFF](/formats/dff#how-do-i-handle-dff-errors), [TXD](/formats/txd#what-happens-with-an-unsupported-or-broken-texture), [IFP](/formats/ifp#how-do-i-handle-ifp-errors) and [FXP](/formats/fxp#how-do-i-handle-fxp-errors).

## How do I decode only one texture mip level?

Call `parseStructure()` on `TxdParser` to get the encoded mipmaps without decoding any pixels, then pass a texture and a level to `decodeTextureMipmap`, for example `decodeTextureMipmap(texture, 0)`. The result is a fresh RGBA `Uint8Array`, and an invalid level throws `RangeError`. See [TXD textures](/formats/txd#how-do-i-decode-a-single-mip-level).

## Why does a TXD throw for some textures?

`TxdParser.parse()` decodes the first mipmap of every texture, and an unsupported texture format throws `RwParseError` instead of returning an empty bitmap. If you only need metadata, `parseStructure()` keeps unknown formats and defers the error until you decode. Details are on the [TXD page](/formats/txd#what-happens-with-an-unsupported-or-broken-texture).

## Why does DffParser say "Structure version not found"?

`DffParser` only accepts the RenderWare versions in the [version table](/guide/getting-started#which-games-and-renderware-versions-are-supported), and it needs a geometry list (a missing list gives `Structure geometry list not found.`). A file that is not a DFF, or a DFF with another version, fails with `Structure version not found.` See [DFF models](/formats/dff#which-renderware-versions-does-dffparser-accept).

## What is the difference between rwkit and rw-parser-ng?

`rwkit` is the continuation of `rw-parser-ng` under a new package name and a new version series that starts at 1.0.0. Parser classes, functions, types and exports keep their names, so migration is a package swap and an import rename. See [migrating from rw-parser-ng](/migration/rw-parser-ng).

## How is RWKit related to the upstream rw-parser?

RWKit incorporates code from [rw-parser](https://github.com/Timic3/rw-parser), originally developed by Timic3, with contributions from MegadreamsBE, AlterSDB and other contributors. DepsCian maintains RWKit, which was modified and rebranded as RWKit on November 15, 2026. The inherited code and RWKit are distributed under GNU GPL version 3. RWKit is not the upstream `rw-parser` package, which remains a separate project. See [CREDITS.md](https://github.com/DepsCian/RWKit/blob/master/CREDITS.md).
