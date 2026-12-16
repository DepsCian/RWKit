/**
 * Convert a parsed GTA DFF model to Three.js objects without rendering anything.
 *
 * Usage: bun threejs-dff-loader.ts [model.dff]
 */
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { DffParser, type RwDff, type RwGeometry, type RwMaterial } from "rwkit";
import * as THREE from "three";

function toMaterial({ color, texture }: RwMaterial): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    name: texture?.textureName ?? "",
    color: new THREE.Color().setRGB(
      color.r / 255,
      color.g / 255,
      color.b / 255,
      THREE.SRGBColorSpace,
    ),
    opacity: color.a / 255,
    transparent: color.a < 255,
  });
}

function buildIndex(geometry: RwGeometry, bufferGeometry: THREE.BufferGeometry): void {
  const vertexCount = geometry.vertexInformation.length;
  const materialCount = geometry.materialList.materialData.length;
  const trianglesByMaterial: number[][] = Array.from({ length: materialCount }, () => []);

  for (const { vector, materialId } of geometry.triangleInformation) {
    const corners = [vector.x, vector.y, vector.z];
    if (corners.some((corner) => corner >= vertexCount) || materialId >= materialCount) {
      throw new RangeError("Triangle references a vertex or material out of range");
    }
    trianglesByMaterial[materialId].push(...corners);
  }

  const indices: number[] = [];
  trianglesByMaterial.forEach((corners, materialIndex) => {
    if (corners.length > 0) {
      bufferGeometry.addGroup(indices.length, corners.length, materialIndex);
      indices.push(...corners);
    }
  });
  bufferGeometry.setIndex(indices);
}

function toBufferGeometry(geometry: RwGeometry): THREE.BufferGeometry {
  const { vertexInformation, normalInformation, textureMappingInformation } = geometry;
  const bufferGeometry = new THREE.BufferGeometry();

  bufferGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      vertexInformation.flatMap(({ x, y, z }) => [x, y, z]),
      3,
    ),
  );
  buildIndex(geometry, bufferGeometry);

  if (normalInformation.length === vertexInformation.length) {
    bufferGeometry.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(
        normalInformation.flatMap(({ x, y, z }) => [x, y, z]),
        3,
      ),
    );
  } else {
    bufferGeometry.computeVertexNormals();
  }

  const uvSet = textureMappingInformation[0];
  if (uvSet && uvSet.length === vertexInformation.length) {
    bufferGeometry.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(
        uvSet.flatMap(({ u, v }) => [u, v]),
        2,
      ),
    );
  }

  bufferGeometry.computeBoundingBox();
  return bufferGeometry;
}

function toGroup(dff: RwDff, name: string): THREE.Group {
  const group = new THREE.Group();
  group.name = name;
  (dff.geometryList?.geometries ?? []).forEach((geometry, index) => {
    const mesh = new THREE.Mesh(
      toBufferGeometry(geometry),
      geometry.materialList.materialData.map(toMaterial),
    );
    mesh.name = `geometry-${index}`;
    group.add(mesh);
  });
  return group;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const defaultDff = fileURLToPath(new URL("../../tests/assets/infernus.dff", import.meta.url));
const dffPath = process.argv[2] ?? defaultDff;

let input: Buffer;
try {
  input = readFileSync(dffPath);
} catch (error) {
  fail(`Cannot read ${dffPath}: ${error instanceof Error ? error.message : error}`);
}

let group: THREE.Group;
try {
  group = toGroup(new DffParser(input).parse(), basename(dffPath));
} catch (error) {
  fail(`Cannot convert ${basename(dffPath)}: ${error instanceof Error ? error.message : error}`);
}

let totalVertices = 0;
let totalTriangles = 0;
for (const child of group.children) {
  if (!(child instanceof THREE.Mesh)) continue;
  const mesh = child;
  const vertices = mesh.geometry.getAttribute("position").count;
  const triangles = (mesh.geometry.getIndex()?.count ?? 0) / 3;
  totalVertices += vertices;
  totalTriangles += triangles;
  console.log(`${mesh.name.padEnd(13)} ${vertices} vertices, ${triangles} triangles`);
}

const size = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
console.log(
  `${group.name}: ${group.children.length} meshes, ${totalVertices} vertices, ${totalTriangles} triangles`,
);
console.log(
  `bounding box size: ${size.x.toFixed(3)} x ${size.y.toFixed(3)} x ${size.z.toFixed(3)}`,
);
