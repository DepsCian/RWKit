/**
 * Export a GTA DFF model as JSON: geometry summary, materials and frame hierarchy.
 *
 * Usage: bun dff-to-json.ts [model.dff] [--full] [--out file.json]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DffModelType, DffParser, type RwDff, type RwGeometry } from "rwkit";

interface MaterialJson {
  color: [number, number, number, number];
  texture: string | null;
}

interface GeometryJson {
  index: number;
  frame: number | null;
  vertexCount: number;
  triangleCount: number;
  uvSets: number;
  hasNormals: boolean;
  materials: MaterialJson[];
  positions?: number[];
  normals?: number[];
  uvs?: number[];
  indices?: number[];
  triangleMaterials?: number[];
}

interface FrameJson {
  index: number;
  name: string | null;
  parent: number;
  position: [number, number, number];
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function describeGeometry(dff: RwDff, geometry: RwGeometry, index: number, full: boolean) {
  const summary: GeometryJson = {
    index,
    frame: dff.atomics[index] ?? null,
    vertexCount: geometry.vertexInformation.length,
    triangleCount: geometry.triangleInformation.length,
    uvSets: geometry.textureMappingInformation.length,
    hasNormals: geometry.normalInformation.length > 0,
    materials: geometry.materialList.materialData.map(({ color, texture }) => ({
      color: [color.r, color.g, color.b, color.a],
      texture: texture?.textureName ?? null,
    })),
  };
  if (!full) return summary;

  summary.positions = geometry.vertexInformation.flatMap(({ x, y, z }) => [x, y, z]);
  summary.normals = geometry.normalInformation.flatMap(({ x, y, z }) => [x, y, z]);
  summary.uvs = (geometry.textureMappingInformation[0] ?? []).flatMap(({ u, v }) => [u, v]);
  summary.indices = geometry.triangleInformation.flatMap(({ vector }) => [
    vector.x,
    vector.y,
    vector.z,
  ]);
  summary.triangleMaterials = geometry.triangleInformation.map(({ materialId }) => materialId);
  return summary;
}

function describeFrames(dff: RwDff): FrameJson[] {
  const frames = dff.frameList?.frames ?? [];
  const namesMatch = dff.dummies.length === frames.length;
  return frames.map((frame, index) => ({
    index,
    name: namesMatch ? dff.dummies[index] : null,
    parent: frame.parentFrame,
    position: [frame.coordinatesOffset.x, frame.coordinatesOffset.y, frame.coordinatesOffset.z],
  }));
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { full: { type: "boolean", default: false }, out: { type: "string" } },
});
const defaultDff = fileURLToPath(new URL("../../tests/assets/infernus.dff", import.meta.url));
const dffPath = positionals[0] ?? defaultDff;

let input: Buffer;
try {
  input = readFileSync(dffPath);
} catch (error) {
  fail(`Cannot read ${dffPath}: ${error instanceof Error ? error.message : error}`);
}

let dff: RwDff;
try {
  dff = new DffParser(input).parse();
} catch (error) {
  fail(`Cannot parse ${basename(dffPath)}: ${error instanceof Error ? error.message : error}`);
}

const geometries = dff.geometryList?.geometries ?? [];
const document = {
  file: basename(dffPath),
  version: dff.version,
  modelType: DffModelType[dff.modelType],
  geometries: geometries.map((geometry, index) =>
    describeGeometry(dff, geometry, index, values.full),
  ),
  frames: describeFrames(dff),
};
const json = JSON.stringify(document);

if (values.out) {
  writeFileSync(values.out, json);
  console.log(`Wrote ${json.length} bytes to ${values.out}`);
} else {
  console.log(json);
}
