---
title: "Parse GTA DFF model files in JavaScript"
description: "Read RenderWare DFF models from GTA III, Vice City and San Andreas with RWKit: geometry, materials, frames, skinning, 2D effects and the result types."
---

# DFF models

A DFF file stores a RenderWare clump: the 3D model of a vehicle, pedestrian, building or other object in GTA III, Vice City and San Andreas. `DffParser` reads one file into an `RwDff` object. Textures are not stored in a DFF; materials only name the textures, which live in a [TXD file](/formats/txd).

## What does RWKit extract from a DFF?

- Geometry: vertex positions, normals, multiple UV sets, vertex colors, triangles and the bounding sphere.
- Materials with color, lighting coefficients and the texture name.
- The frame list (node hierarchy with rotation, offset and parent index).
- Node names (`dummies`), atomic-to-frame mapping and animation nodes.
- Plugin data on a geometry: bin mesh, skin weights with inverse bone matrices, 2D effects, extra vertex colors and breakable data.
- A heuristic `modelType`: `GENERIC`, `SKIN` or `VEHICLE`.

## How do I parse a DFF file?

```ts
import { readFileSync } from "node:fs";
import { DffModelType, DffParser } from "rwkit";

const dff = new DffParser(readFileSync("infernus.dff")).parse();
const geometry = dff.geometryList?.geometries[0];
const materials = geometry?.materialList.materialData ?? [];

console.log(dff.version, dff.versionNumber, DffModelType[dff.modelType]);
console.log("vertices:", geometry?.vertexInformation.length);
console.log("triangles:", geometry?.triangleInformation.length);
console.log("materials:", materials.length);
console.log("textures:", JSON.stringify(materials.map((m) => m.texture?.textureName).filter(Boolean)));
console.log("nodes:", JSON.stringify(dff.dummies.slice(0, 4)));
console.log("first vertex:", JSON.stringify(geometry?.vertexInformation[0]));
```

Real output for `infernus.dff` (a San Andreas vehicle model from the repository test assets, captured with Bun):

```text
RenderWare 3.6.0.3 (SA) 221187 VEHICLE
vertices: 298
triangles: 250
materials: 4
textures: ["vehicletyres128","infernus92wheel32","infernus92interior128"]
nodes: ["infernus","headlights","wheel_lb_dummy","wheel_rf_dummy"]
first vertex: {"x":0.011610686779022217,"y":-0.34009382128715515,"z":6.604368252283166e-8}
```

One material has no texture, so four materials yield three texture names.

## What is the structure of the result?

`parse()` returns `RwDff`.

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | `string` | Human-readable RenderWare version, for example `RenderWare 3.6.0.3 (SA)` |
| `versionNumber` | `number` | Numeric version, for example `221187` |
| `modelType` | `DffModelType` | `GENERIC`, `SKIN` or `VEHICLE` (numeric enum) |
| `geometryList` | `RwGeometryList \| null` | `geometries: RwGeometry[]` plus `geometricObjectCount` |
| `frameList` | `RwFrameList \| null` | `frames: RwFrame[]` plus `frameCount` |
| `atomics` | `number[]` | Frame index for each geometry index |
| `dummies` | `string[]` | Node names from the frame extensions |
| `animNodes` | `RwAnimNode[]` | Animation hierarchy: `boneId`, `bonesCount`, `bones` |

`RwGeometry` holds the mesh data.

| Field | Type |
| --- | --- |
| `vertexInformation`, `normalInformation` | `RwVector3[]` (`x`, `y`, `z`) |
| `textureMappingInformation` | `RwTextureCoordinate[][]` (`u`, `v`, one array per UV set) |
| `textureCoordinatesCount` | `number` |
| `vertexColorInformation` | `RwColor[]` (`r`, `g`, `b`, `a`) |
| `triangleInformation` | `RwTriangle[]` (`vector` holds the three vertex indices, plus `materialId`) |
| `isTriangleStrip`, `hasVertices`, `hasNormals` | `boolean` |
| `boundingSphere` | `RwSphere` (optional) |
| `materialList` | `RwMaterialList` (`materialData: RwMaterial[]`) |
| `binMesh`, `skin`, `effects2d`, `extraVertColour`, `breakable` | optional plugin data |

`RwMaterial` has `color`, `isTextured`, optional `ambient`, `specular`, `diffuse`, and an optional `texture` with `textureName`, filtering and addressing fields. `RwSkin` has `boneCount`, `usedBoneCount`, `maxWeightsPerVertex`, `boneVertexIndices`, `vertexWeights` and `inverseBoneMatrices`.

2D effects (`effects2d`) are a union discriminated by `type` (`Rw2dEffectType`): lights, particles, ped attractors, enter/exit markers, road signs, cover points and escalators have typed fields; sun glare, interior and trigger point effects keep their raw `data` bytes.

## How is the model type detected?

`modelType` is `SKIN` when any geometry has skin data, `VEHICLE` when a node name matches a known vehicle part name (for example `chassis`, `wheel_lf`, `door_rf`, `bonnet`), and `GENERIC` otherwise. The source marks this as a heuristic, not an authoritative classification: GTA itself decides model types from its IDE and DAT files.

## Which RenderWare versions does DffParser accept?

The version IDs in the [version table](/guide/getting-started#which-games-and-renderware-versions-are-supported), 3.1.0.0 through 3.6.0.3. The table covers version recognition only; it does not mean every platform variant of those games is supported. A clump whose version ID is not in the table makes `parse()` throw `RwParseStructureNotFoundError` with the message `Structure version not found.`, even though the file does contain a version field, so the message is misleading (checked by changing the version field of a test file). A file whose clump has no geometry list throws the same error class with `Structure geometry list not found.`

## What are the limitations?

- Native-platform geometries (the native format flag) are only partially supported: layout-specific plugins such as skin and non-trivial bin meshes are skipped, and their fields stay `undefined`. There is no native test fixture.
- A truncated or oversized section does not throw by itself. The parser logs a warning with `console.warn` and stops reading, then fails only if the version or geometry list is still missing.
- Geometry plugins and 2D effect records are bounded by their declared sizes; violations throw `RwParseError`.
- The parser reads; there is no DFF writer.

## How do I handle DFF errors?

Parse failures are `RwParseError` or a subclass. `RwParseStructureNotFoundError` extends `RwParseError`, so one `instanceof` check covers both.

```ts
import { readFileSync } from "node:fs";
import { DffParser, RwParseError } from "rwkit";

try {
  new DffParser(readFileSync("infernus.txd")).parse();
} catch (error) {
  console.log(error instanceof RwParseError, (error as Error).message);
}
```

Output (a TXD file is not a DFF, so no clump version is found):

```text
true Structure version not found.
```

Some low-level reads throw a plain `Error` or `RangeError`, so keep a rethrow branch for errors you do not recognize.

## Where can I see more?

- [DFF to JSON](/examples/dff-to-json) exports the parsed model as JSON.
- [Three.js DFF loader](/examples/threejs-dff-loader) builds a mesh from `RwDff`.
- Pair models with their textures using [TXD textures](/formats/txd).
- Every type above is documented in the <a href="/RWKit/api/" target="_self">API reference</a>.
