---
title: "Read GTA IFP animation files in JavaScript"
description: "Parse RenderWare IFP skeletal animation files (ANP3 and ANPK) from GTA III, Vice City and San Andreas with RWKit: bones, keyframes and error handling."
---

# IFP animations

An IFP file is an animation pack: a named set of skeletal animations, each with one track per bone and a list of keyframes per track. GTA III, Vice City and San Andreas use the format for skeletal animation. RWKit reads the two IFP layouts it supports, ANP3 and ANPK, into one common result type.

## What does RWKit extract from an IFP?

- The pack name and the layout version (`ANP3` or `ANPK`).
- Every animation by name.
- Every bone track: name, bone id, keyframe type and its keyframes.
- Keyframes as `time`, `position` (vector), `rotation` (quaternion) and `scale` (vector).

## How do I parse an IFP file?

`IfpParser` reads the first four bytes as a signature and picks the ANP3 or ANPK reader. You do not choose the layout yourself.

```ts
import { readFileSync } from "node:fs";
import { IfpParser, IfpVersion } from "rwkit";

const ifp = new IfpParser(readFileSync("ped.ifp")).parse();
const animation = ifp.animations[0];
const bone = animation.bones[0];
const key = bone.keyframes[0];

console.log(ifp.name, IfpVersion[ifp.version], ifp.animations.length);
console.log(animation.name, animation.bones.length, "bones");
console.log(bone.name, bone.boneId, bone.keyframeType, bone.keyframes.length, "keyframes");
console.log(key.time, JSON.stringify(key.position), JSON.stringify(key.rotation));
```

Real output for `ped.ifp` (an ANP3 file from the repository test assets, captured with Bun):

```text
ped ANP3 7
bomber 32 bones
Root 0 KR00 2 keyframes
0 {"x":0,"y":0,"z":0} {"w":0.824462890625,"x":0.004638671875,"y":0.00537109375,"z":0.565673828125}
```

## What is the structure of the result?

`parse()` returns `RwIfp`.

| Type | Field | Type of field |
| --- | --- | --- |
| `RwIfp` | `version` | `IfpVersion` (`ANP3`, `ANPK` or `UNSUPPORTED`, numeric enum) |
| | `name` | `string` |
| | `animations` | `RwIfpAnimation[]` |
| `RwIfpAnimation` | `name` | `string` |
| | `bones` | `RwIfpBone[]` |
| `RwIfpBone` | `name` | `string` |
| | `boneId` | `number` |
| | `useBoneId` | `boolean` |
| | `keyframeType` | `string`, for example `KR00` or `KRT0` |
| | `keyframes` | `RwIfpKeyframe[]` |
| `RwIfpKeyframe` | `time` | `number` |
| | `position`, `scale` | `RwVector3` (`x`, `y`, `z`) |
| | `rotation` | `RwQuaternion` (`x`, `y`, `z`, `w`) |

The keyframe type tells which components the file stores. A keyframe without stored translation has position `0, 0, 0`, and one without stored scale has scale `1, 1, 1`.

## What differs between ANP3 and ANPK?

- **ANP3** has fixed-size records with 24-byte names. Rotation components are 16-bit integers divided by 4096, translation is a 16-bit integer divided by 1024, and `time` is the raw 16-bit value. The bone type is `KRT0` when the stored type field is 4 and `KR00` (no translation) otherwise. Scale is always 1 and `useBoneId` is always `true`.
- **ANPK** is a tree of tagged chunks (root, INFO, then NAME and DGAN per animation). Keyframes are 32-bit floats. The type tag, for example `KRTS`, shows whether translation (third character `T`) and scale (fourth character `S`) are present. `useBoneId` is `true` only when the ANIM chunk length is 44.

The repository test assets contain only an ANP3 file, so the output above shows ANP3; the ANPK behavior comes from the source and its README.

## Which versions are supported?

Only the ANP3 and ANPK signatures. Any other signature is rejected. RenderWare versions apply to DFF and TXD files; the IFP parser does not read a RenderWare version.

## How do I handle IFP errors?

The ANPK reader checks every chunk against its declared length and throws `RwParseError` for lengths or counts that do not fit, restoring the stream position. An unrecognized signature is different: it throws a plain `Error` with the message `Unsupported IFP version`, which is not an `RwParseError`.

```ts
import { IfpParser, RwParseError } from "rwkit";

try {
  new IfpParser(Buffer.from("not an ifp file")).parse();
} catch (error) {
  console.log(error instanceof RwParseError, (error as Error).message);
}
```

Output:

```text
false Unsupported IFP version
```

The ANP3 reader reads the header size field and the per-animation keyframe size field but does not enforce either. It has no other bounds checks beyond the stream reads, so a truncated ANP3 file fails with the stream's `RangeError` (for example `Invalid byte stream range`), not an `RwParseError`. Bytes after the last declared animation are ignored: `ped.ifp` is 1,433,248 bytes, but parsing reads only the first 42,642, and truncating the file anywhere after that point still parses.

## Where can I see more?

- [IFP animation data](/examples/ifp-animation-data) walks bones and keyframes.
- [DFF models](/formats/dff) hold the frame hierarchy and animation nodes of a model.
- Every type above is documented in the <a href="/RWKit/api/" target="_self">API reference</a>.
