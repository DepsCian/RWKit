---
title: "Getting started: parse GTA DFF, TXD, IFP and FXP"
description: "Install the rwkit npm package and parse GTA DFF models, TXD textures, IFP animations and FXP particle effects in JavaScript or TypeScript."
---

# Getting started

RWKit is a TypeScript library that parses RenderWare binary stream files used by GTA III, Vice City and San Andreas. It reads four formats: DFF models, TXD textures, IFP animations and San Andreas FXP particle effects. The npm package is `rwkit`.

## How do I install RWKit?

::: code-group

```sh [npm]
npm install rwkit
```

```sh [bun]
bun add rwkit
```

```sh [pnpm]
pnpm add rwkit
```

```sh [yarn]
yarn add rwkit
```

:::

The package declares no runtime dependencies and ships its own TypeScript declarations. The pnpm and yarn commands are the standard add commands of those tools; the npm and bun commands come from the project README.

## How do I parse a DFF model?

Pass a Node.js `Buffer` to `DffParser` and call `parse()`. The snippets on this page ran against sample files from the repository test assets, with Bun; the output blocks are the real results.

```ts
import { readFileSync } from "node:fs";
import { DffModelType, DffParser } from "rwkit";

const dff = new DffParser(readFileSync("infernus.dff")).parse();

console.log(dff.version);
console.log(DffModelType[dff.modelType]);
console.log(dff.geometryList?.geometries.length, "geometries");
console.log(dff.frameList?.frames.length, "frames");
```

Output:

```text
RenderWare 3.6.0.3 (SA)
VEHICLE
15 geometries
36 frames
```

See [DFF models](/formats/dff) for geometry, materials, skinning and 2D effects.

## How do I parse a TXD texture dictionary?

`TxdParser.parse()` returns every texture with its first mipmap already decoded to RGBA bytes.

```ts
import { readFileSync } from "node:fs";
import { TxdParser } from "rwkit";

const txd = new TxdParser(readFileSync("infernus.txd")).parse();

for (const texture of txd.textureDictionary.textureNatives) {
  console.log(texture.textureName, `${texture.width}x${texture.height}`, texture.d3dFormat);
}
```

Output:

```text
infernus92wheel32 32x32 DXT1
infernus92interior128 128x128 DXT1
infernus92handle32 32x16 DXT3
```

See [TXD textures](/formats/txd) for selective mip decoding and shared byte views.

## How do I parse an IFP animation file?

```ts
import { readFileSync } from "node:fs";
import { IfpParser, IfpVersion } from "rwkit";

const ifp = new IfpParser(readFileSync("ped.ifp")).parse();

console.log(ifp.name, IfpVersion[ifp.version]);
console.log(ifp.animations.length, "animations, first:", ifp.animations[0].name);
```

Output:

```text
ped ANP3
7 animations, first: bomber
```

See [IFP animations](/formats/ifp) for bones and keyframes.

## How do I parse an FXP particle effects file?

FXP files are text. `parseFxpContent` takes the file content as a string.

```ts
import { readFileSync } from "node:fs";
import { parseFxpContent } from "rwkit";

const project = parseFxpContent(readFileSync("effects.fxp", "utf-8"));
const [name, system] = [...project.systems][0];

console.log(project.systems.size, "systems");
console.log(name, system.length, system.prims.length);
```

Output:

```text
237 systems
prt_blood 1 1
```

See [FXP particle effects](/formats/fxp) for emitters and effect info entries.

## What does a parse result look like?

Each parser returns a plain object tree of typed data, not a wrapper around the file.

| Format | Parser | Result | Top-level fields |
| --- | --- | --- | --- |
| DFF | `new DffParser(buffer).parse()` | `RwDff` | `version`, `modelType`, `geometryList`, `frameList`, `atomics`, `dummies`, `animNodes` |
| TXD | `new TxdParser(buffer).parse()` | `RwTxd` | `textureDictionary.textureNatives[]` |
| IFP | `new IfpParser(buffer).parse()` | `RwIfp` | `version`, `name`, `animations[]` |
| FXP | `parseFxpContent(text)` | `FxProject` | `systems` (a `Map` keyed by system name) |

Malformed input usually throws. Most parse failures are `RwParseError`, which you can check with `instanceof`; each format page lists the exceptions. The parsers do not detect the file type for you: `TxdParser` does not check the root section id (a 40-byte file with unrelated ids parses as an empty dictionary), and `parseFxpContent` returns an empty project for text that is not FXP. Validate the input yourself before parsing.

## Which games and RenderWare versions are supported?

Only `DffParser` checks the RenderWare version. The table lists the version IDs it recognizes: the value of `RwDff.versionNumber`, decoded from the section header, not the separate build number in the header's low 16 bits. The Game column repeats the label in the version string the parser returns; it is not a statement of platform support. TXD, IFP and FXP parsing do not use the table.

| Version | Version ID | Game |
|---------|------------|------|
| 3.1.0.0 | 200704 | GTA III (PS2) |
| 3.2.0.0 | 204800 | GTA III (PC) |
| 3.3.0.2 | 208898 | GTA III (PC), Vice City (PS2) |
| 3.4.0.3 | 212995 | Vice City (PC) |
| 3.4.0.5 | 212997 | GTA III (PS2), Vice City (Android/PC) |
| 3.5.0.0 | 217088 | GTA III/VC (Xbox) |
| 3.6.0.3 | 221187 | San Andreas |

## Where do I go next?

- [DFF](/formats/dff), [TXD](/formats/txd), [IFP](/formats/ifp) and [FXP](/formats/fxp) format references.
- Worked examples: [TXD to PNG](/examples/txd-to-png), [DFF to JSON](/examples/dff-to-json), [IFP animation data](/examples/ifp-animation-data) and the [Three.js DFF loader](/examples/threejs-dff-loader).
- [Browser guide](/guide/browser) for using RWKit in a web page, and the [live demo](/demo).
- [FAQ](/faq) and the full <a href="/RWKit/api/" target="_self">API reference</a>.
- Coming from the old package? See [migrating from rw-parser-ng](/migration/rw-parser-ng).
