---
title: "GTA DFF to JSON: export model data with RWKit"
description: "Parse a GTA III, Vice City or San Andreas DFF model in Node.js or Bun and export geometry counts, materials and the frame hierarchy as JSON."
---

# Convert a GTA DFF model to JSON

A DFF file holds a RenderWare model from GTA III, Vice City or San Andreas: geometries, materials and a frame hierarchy. This example parses one with RWKit and prints a compact JSON document. By default you get a summary (counts, materials, frames). With `--full` it also includes flat position, normal, UV and index arrays.

## Requirements

- Node.js (a version that runs TypeScript files directly) or Bun.
- The library: `npm install rwkit` (or `bun add rwkit`).

## The code

<<< @/snippets/dff-to-json.ts

## Run it

```sh
bun site/snippets/dff-to-json.ts tests/assets/lamppost1.dff
```

Without a path the script reads `tests/assets/infernus.dff` from the RWKit repository. For your own model, and to include the mesh data in a file:

```sh
bun dff-to-json.ts model.dff --full --out model.json
```

## Expected output

This is the real output for the command above, as a single line:

```json
{"file":"lamppost1.dff","version":"RenderWare 3.6.0.3 (SA)","modelType":"GENERIC","geometries":[{"index":0,"frame":0,"vertexCount":81,"triangleCount":45,"uvSets":1,"hasNormals":false,"materials":[{"color":[255,255,255,255],"texture":"Metal1_128"},{"color":[255,255,255,255],"texture":"white64"}]}],"frames":[{"index":0,"name":"lamppost1_L0","parent":-1,"position":[0,0,0]},{"index":1,"name":"Omni02","parent":0,"position":[-0.43525123596191406,0.048412322998046875,3.2019999027252197]}]}
```

With `--full --out lamp.json` the same model prints `Wrote 8026 bytes to lamp.json`.

## How it works

- `new DffParser(buffer).parse()` returns an `RwDff`. `geometryList` and `frameList` are typed as nullable, so the code falls back to empty arrays.
- Per geometry: `vertexCount` is `vertexInformation.length`, `triangleCount` is `triangleInformation.length`, and `uvSets` is the number of UV channels. Each material gives its RGBA `color` and `texture.textureName` (or `null` when untextured).
- `frame` is the frame index of the geometry, read from `dff.atomics[geometryIndex]`.
- Each frame gives `parentFrame` (`-1` for the root) and `coordinatesOffset` as `position`.
- `--full` flattens `vertexInformation`, `normalInformation`, UV set 0 and the triangle index triples. `triangleMaterials` holds one material index per triangle.
- A missing file or a parse failure prints a message and exits with code 1.

## Limitations

- Frame names come from `dff.dummies`, which lists node names in file order. The example only assigns them when the name count equals the frame count (true for `infernus.dff` and `lamppost1.dff`); otherwise `name` is `null`. `wuzimu.dff` has 33 frames and 32 names, so its names are `null`.
- Only the first UV set, and no vertex colors, skinning, bin mesh or 2D effects, are exported. The parse result has them, so extend the document if you need them.
- `triangleInformation` is read as plain index triples even when the geometry has `isTriangleStrip` set. For the sample files, the face normals computed from those triples point the same way as the stored vertex normals, which supports that reading.
- Models without stored normals (`lamppost1.dff`) report `hasNormals: false` and `--full` writes an empty `normals` array.
- Checked by running `JSON.parse` on the summary and the `--full` output for `infernus.dff`, `wuzimu.dff`, `lamppost1.dff` and `trafficlight1.dff` and comparing geometry, vertex, triangle, material and frame counts with the parser result. All matched. `--full` output for `infernus.dff` is about 600 KB.

## Next steps

- [DFF format reference](/formats/dff) for the full parse result.
- [Three.js DFF loader](/examples/threejs-dff-loader) to turn the same data into a mesh.
- [TXD to PNG](/examples/txd-to-png) to export the textures the materials name, and [IFP animation data](/examples/ifp-animation-data).
- <a href="/RWKit/api/" target="_self">API reference</a> for `DffParser` and the `RwDff` types.
