---
title: "Load a GTA DFF model into Three.js with RWKit"
description: "Convert a parsed GTA III, Vice City or San Andreas DFF model to Three.js BufferGeometry and MeshStandardMaterial objects, running headless in Node.js or Bun."
---

# Load a GTA DFF model into Three.js

DFF is the model format of GTA III, Vice City and San Andreas. This example parses a DFF with RWKit and converts each geometry to a `THREE.BufferGeometry` (positions, normals, UVs, indices, material groups) inside a `THREE.Group` of meshes. It uses no renderer and no DOM, so it runs in Node.js or Bun. The same functions work in a browser scene.

## Requirements

- Node.js (a version that runs TypeScript files directly) or Bun.
- The libraries: `npm install rwkit three` (or `bun add rwkit three`). Add `@types/three` for TypeScript.

## The code

<<< @/snippets/threejs-dff-loader.ts

## Run it

```sh
bun site/snippets/threejs-dff-loader.ts
```

Without a path the script reads `tests/assets/infernus.dff` from the RWKit repository. For your own model:

```sh
bun threejs-dff-loader.ts model.dff
```

## Expected output

This is the real output of the command above:

```text
geometry-0    298 vertices, 250 triangles
geometry-1    102 vertices, 68 triangles
geometry-2    18 vertices, 20 triangles
geometry-3    21 vertices, 20 triangles
geometry-4    135 vertices, 120 triangles
geometry-5    161 vertices, 126 triangles
geometry-6    135 vertices, 120 triangles
geometry-7    169 vertices, 128 triangles
geometry-8    110 vertices, 104 triangles
geometry-9    106 vertices, 102 triangles
geometry-10   20 vertices, 24 triangles
geometry-11   41 vertices, 28 triangles
geometry-12   136 vertices, 124 triangles
geometry-13   151 vertices, 128 triangles
geometry-14   1970 vertices, 1710 triangles
infernus.dff: 15 meshes, 3573 vertices, 3072 triangles
bounding box size: 3.185 x 5.452 x 1.580
```

## How it works

- `buildIndex` reads `triangleInformation`: each entry has `vector.x`, `vector.y`, `vector.z` as the three vertex indices and a `materialId`. Triangles are bucketed by material and written as one index list, with one `addGroup` per material, so the mesh can take an array of materials.
- Vertex positions come from `vertexInformation`, normals from `normalInformation` when its length matches the vertex count, and UVs from the first set in `textureMappingInformation`. A missing channel is left out. Missing normals are computed with `computeVertexNormals()`.
- Each `RwMaterial` becomes a `MeshStandardMaterial`. The RGB color is converted from 0-255 and the alpha channel sets `opacity` (and `transparent` when below 255). The texture name is stored in `material.name`. No texture images are loaded.
- The bounding box size is computed with `Box3.setFromObject`.
- A missing file, a parse failure, or a triangle that points outside the vertex or material list prints a message and exits with code 1.

## Winding and orientation

The parser stores triangle corners in the order that Three.js treats as front-facing (counter-clockwise) when you use the raw coordinates. This was checked by computing each face normal as `(b - a) x (c - a)` from `triangleInformation` and comparing it with the stored vertex normals. On `infernus.dff`, `trafficlight1.dff` and `wuzimu.dff`, 4513 of 4532 triangles pointed the same way as their vertex normals. The other 19 did not agree, and their cause was not investigated. Models without stored normals (for example `lamppost1.dff`) cannot be checked this way. The example therefore passes the indices through without reordering.

## Limitations

- No coordinate conversion. The `infernus.dff` bounding box is 3.185 wide (X), 5.452 long (Y) and 1.580 high (Z), which matches the game's Z-up convention, while Three.js scenes are usually Y-up. Rotate the group yourself if you need that. No particular conversion was verified.
- UVs are copied unchanged. Depending on how you load the texture, you may need to flip V; this was not tested.
- Material colors are treated as sRGB values. This was not compared with the game's rendering.
- Frames, the frame hierarchy and `atomics` are ignored, so meshes are not positioned relative to each other. `infernus.dff` contains several geometries that are variants of the same car part (for example intact and damaged), and all 15 are added to the group.
- Skinning data, the second UV set, vertex colors and the bin mesh are not converted.
- Run with Bun 1.4.5 against the repository source with `three` 0.187, and with Node.js 26 against the built `rwkit` package.

## Next steps

- [DFF format reference](/formats/dff) for geometry, frame and skin data.
- [DFF to JSON](/examples/dff-to-json) to inspect the same fields as JSON.
- [TXD to PNG](/examples/txd-to-png) to export textures for these materials, and [IFP animation data](/examples/ifp-animation-data).
- <a href="/RWKit/api/" target="_self">API reference</a> for `DffParser`, `RwGeometry` and `RwMaterial`.
