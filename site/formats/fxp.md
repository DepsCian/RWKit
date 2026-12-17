---
title: "Parse San Andreas FXP particle effect files"
description: "Read GTA San Andreas FXP particle effect projects with RWKit: systems, emitters, textures, interpolated effect info entries and RwParseError handling."
---

# FXP particle effects

An FXP file is a text file that defines particle effect systems for GTA San Andreas. It is not a RenderWare binary stream like DFF, TXD and IFP. The parser reads it into a project: a map of effect systems, each with emitters and a list of effect info entries such as emission rate, size, color and force.

## What does RWKit extract from an FXP?

- Every system by name, with `filename`, `length`, loop timing, `playMode`, `cullDist` and an optional bounding sphere.
- Every emitter of a system: name, transform matrix, up to four texture names, alpha and blend settings, LOD range.
- Every recognized effect info entry of an emitter as a typed object. Most carry interpolated keyframe curves; the `underwater` and `selflit` entries are markers with no curves.

## How do I parse an FXP file?

`parseFxpContent` takes the file content as a string, so you read the file yourself.

```ts
import { readFileSync } from "node:fs";
import { parseFxpContent } from "rwkit";

const project = parseFxpContent(readFileSync("effects.fxp", "utf-8"));
const system = project.systems.get("prt_blood");
const emitter = system?.prims[0];

console.log(project.systems.size, "systems");
console.log(system?.name, system?.length, system?.playMode, system?.cullDist);
console.log(emitter?.name, JSON.stringify(emitter?.textures), emitter?.alphaOn);
console.log(emitter?.infos.map((info) => info.type).join(" "));

for (const info of emitter?.infos ?? []) {
  if (info.type === "emrate") console.log(JSON.stringify(info.rate));
}
```

Real output for `effects.fxp` (a San Andreas effects file from the repository test assets, captured with Bun):

```text
237 systems
prt_blood 1 2 50
ParticleEmitter ["sphere",null,null,null] true
emspeed emdir emlife emrate emangle force spriterect dir size colour
{"looped":false,"keys":[{"time":0,"value":150}]}
```

## Which function reads a file from disk?

`parseFxpFile(path)` reads the file as UTF-8 through Node's filesystem and then parses it. It is Node.js only. `parseFxpContent(text)` works on any string and is the function to use when you already have the text, for example from a `fetch` response; see the [browser guide](/guide/browser).

```ts
import { parseFxpFile } from "rwkit";

console.log(parseFxpFile("effects.fxp").systems.size, "systems");
```

Output:

```text
237 systems
```

## What is the structure of the result?

Both functions return `FxProject`, whose `systems` is a `Map<string, FxSystemBP>`.

| Type | Field | Type of field |
| --- | --- | --- |
| `FxSystemBP` | `name`, `filename` | `string` |
| | `length`, `loopIntervalMin`, `loopLength`, `cullDist` | `number` |
| | `playMode` | `number` |
| | `boundingSphere` | `FxBoundingSphere \| null` (`x`, `y`, `z`, `radius`) |
| | `prims` | `FxEmitterBP[]` |
| `FxEmitterBP` | `name` | `string` |
| | `matrix` | `FxMatrix` (`right`, `up`, `at`, `pos`, each with `x`, `y`, `z`) |
| | `textures` | `(string \| null)[]` |
| | `alphaOn` | `boolean` |
| | `srcBlendId`, `dstBlendId`, `lodStart`, `lodEnd` | `number` |
| | `infos` | `FxInfo[]` |
| `FxInfo` | `type` | string tag such as `"emrate"` that selects the variant |
| `FxInterpData` | `looped`, `keys` | `boolean`, `FxKeyframe[]` (`time`, `value`) |

Each `FxInfo` variant carries named `FxInterpData` fields. For `emrate` that is `rate`; for `emspeed` they are `speed` and `bias`; the `smoke` variant holds an `interps` array. Narrow on `info.type` to reach them with full typing, as the `emrate` check above does.

## Which effect info types are supported?

emrate, emsize, emspeed, emdir, emangle, emlife, empos, emweather, emrotation, noise, force, friction, attractpt, attractline, groundcollide, wind, jitter, rotspeed, float, underwater, colour, size, spriterect, heathaze, trail, flat, dir, animtex, colourrange, selflit, colourbright and smoke.

An info entry with an unknown `FX_INFO_` marker is skipped, not reported, so `infos` can have fewer entries than the file declares.

## Which FXP versions are supported?

Each system block starts with a file format version number (the sample file uses 109). From the parser source: version above 100 adds the `FILENAME` field, version 103 and below has no bounding sphere (it is `null`), and version 106 and above adds the loop interval and loop length fields. The parser does not reject other version numbers. The RenderWare version table does not apply to FXP.

## How do I handle FXP errors?

Structural problems throw `RwParseError`: invalid `NUM_PRIMS`, `NUM_INFOS` or `NUM_KEYS` counts, a declared emitter, info entry or key that is missing, and keys without finite `TIME:` and `VAL:` values. The parser does not run past the end of the input or swallow the next block when entries are missing.

```ts
import { readFileSync } from "node:fs";
import { parseFxpContent, RwParseError } from "rwkit";

const content = readFileSync("effects.fxp", "utf-8").replace("NUM_PRIMS: 1", "NUM_PRIMS: 2");

try {
  parseFxpContent(content);
} catch (error) {
  console.log(error instanceof RwParseError, (error as Error).message);
}
```

Output (the snippet declares two emitters for a system that has one):

```text
true Expected emitter 2 of 2 for system "prt_blood" at line 288, found OMITTEXTURES: 0
```

Other field parsing is lenient. For example, text without any `FX_SYSTEM_DATA:` block returns an empty project (`systems.size` is 0) instead of throwing, so check `systems.size` if you need to confirm you received an FXP file.

## Where can I see more?

- [DFF models](/formats/dff) can carry 2D particle effects that have an `effectName`.
- [Getting started](/guide/getting-started) shows the shortest FXP snippet next to the other formats.
- Every type above is documented in the <a href="/RWKit/api/" target="_self">API reference</a>.
