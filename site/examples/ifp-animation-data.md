---
title: "Read GTA IFP animations in JavaScript with RWKit"
description: "Read animation names, bones and keyframe counts from a GTA III, Vice City or San Andreas IFP file in Node.js or Bun, as a table or as JSON."
---

# Read GTA IFP animations in JavaScript

IFP files hold the skeletal animations of GTA III, Vice City and San Andreas. RWKit reads both the ANP3 and ANPK variants. This example parses an IFP and prints, for every animation, its name, bone count, keyframe count and the time of its last keyframe. With `--json` it prints a JSON document that also lists each bone.

## Requirements

- Node.js (a version that runs TypeScript files directly) or Bun.
- The library: `npm install rwkit` (or `bun add rwkit`).

## The code

<<< @/snippets/ifp-animation-data.ts

## Run it

```sh
bun site/snippets/ifp-animation-data.ts
```

Without a path the script reads `tests/assets/ped.ifp` from the RWKit repository. For your own file, or for JSON:

```sh
bun ifp-animation-data.ts anim.ifp --json
```

## Expected output

This is the real output of the first command above:

```text
ped (ANP3): 7 animations
animation            bones keyframes last time
bomber                  32       153        36
run_player              32       604        44
WALK_player             32       968        72
woman_idlestance        32       552       320
woman_run               32       463        46
WOMAN_runsexy           32       388        42
WOMAN_walksexy          32       220        70
```

## How it works

- `new IfpParser(buffer).parse()` reads the signature and picks the ANP3 or ANPK reader. The result has `version`, `name` and `animations`; each animation has `name` and `bones`.
- Each bone has `name`, `boneId`, `keyframeType` (for example `KR00` or `KRT0`) and `keyframes`. A keyframe has `time`, `position`, `rotation` and `scale`.
- The keyframe count is the sum over all bones. The last keyframe time is the largest `time` found in any bone, so it does not depend on keyframe order.
- `IfpVersion[ifp.version]` turns the numeric enum into `ANP3` or `ANPK`.
- A missing file or an unsupported file prints a message and exits with code 1. For example, passing a DFF fails with `Unsupported IFP version`.

## Limitations

- The `time` values are printed exactly as the parser returns them: ANP3 stores a raw 16-bit integer, ANPK stores a 32-bit float. This example does not convert them to seconds, so the "last time" column is not a duration in seconds.
- Only `ped.ifp` (ANP3) was run here. The ANPK code path is documented in the library but it was not run this example on an ANPK file.
- Bone names are returned as stored. In `ped.ifp` most bone names start with a space (for example `" Pelvis"`).
- In ANP3 the parser sets scale to 1 for every keyframe, and bones of type `KR00` have no translation. In `ped.ifp`, 218 bones are `KR00` and 6 are `KRT0`.
- The `--json` output lists per-bone keyframe counts, not the keyframe values. Read `bone.keyframes` directly for positions and rotations.

## Next steps

- [IFP format reference](/formats/ifp) for the ANP3 and ANPK differences.
- [DFF to JSON](/examples/dff-to-json) for the models the animations drive, and [Three.js DFF loader](/examples/threejs-dff-loader).
- [TXD to PNG](/examples/txd-to-png).
- <a href="/RWKit/api/" target="_self">API reference</a> for `IfpParser`, `RwIfp` and `RwIfpKeyframe`.
