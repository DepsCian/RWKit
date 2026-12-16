import type { RwColor, RwTextureCoordinate } from "../../common/types";
import { RwParseError } from "../../core/errors";
import type { RwFile, RwSectionHeader } from "../../core/rw-file";
import { RwSections } from "../../core/rw-sections";
import { unpackVersion } from "../../core/rw-version";
import type {
  Rw2dEffect,
  RwBinMesh,
  RwBreakable,
  RwGeometry,
  RwGeometryList,
  RwSkin,
} from "../types";
import { read2dEffects } from "./2d-effect";
import { readMaterialList } from "./material";
import { readGeometryBinMesh, readSkin } from "./mesh";
import { readBoundedHeader, readRecord } from "./record";

export function readGeometryList(file: RwFile, header: RwSectionHeader): RwGeometryList {
  file.readSectionHeader();
  const geometricObjectCount = file.readUint32();
  const geometries: RwGeometry[] = [];
  const versionNumber = unpackVersion(header.versionNumber);

  for (let i = 0; i < geometricObjectCount; i++) {
    const geometryHeader = file.readSectionHeader();
    const geometryEnd = file.getPosition() + geometryHeader.sectionSize;
    if (geometryEnd > file.getSize()) {
      throw new RwParseError(
        `Geometry declares ${geometryHeader.sectionSize} bytes past the end of the file`,
      );
    }
    file.readSectionHeader();
    geometries.push(readGeometry(file, versionNumber, geometryEnd));
  }

  return { geometricObjectCount, geometries };
}

export function readGeometry(
  file: RwFile,
  versionNumber: number,
  geometryEnd: number = file.getSize(),
): RwGeometry {
  const flags = file.readUint16();
  const textureCoordinatesCount = file.readUint8();
  const isNativeGeometry = (file.readUint8() & 1) !== 0;
  const triangleCount = file.readUint32();
  const vertexCount = file.readUint32();
  file.readUint32();

  if (versionNumber < 0x34000) {
    file.skip(12);
  }

  const isTriangleStrip = (flags & (1 << 0)) !== 0;
  const isTexturedUV1 = (flags & (1 << 2)) !== 0;
  const isGeometryPrelit = (flags & (1 << 3)) !== 0;
  const isTexturedUV2 = (flags & (1 << 7)) !== 0;

  const vertexColorInformation = [];
  if (isGeometryPrelit) {
    for (let i = 0; i < vertexCount; i++) {
      vertexColorInformation.push({
        r: file.readUint8(),
        g: file.readUint8(),
        b: file.readUint8(),
        a: file.readUint8(),
      });
    }
  }

  const textureMappingInformation: RwTextureCoordinate[][] = [];
  if (isTexturedUV1 || isTexturedUV2) {
    for (let t = 0; t < textureCoordinatesCount; t++) {
      textureMappingInformation[t] = [];
      for (let v = 0; v < vertexCount; v++) {
        textureMappingInformation[t][v] = {
          u: file.readFloat(),
          v: file.readFloat(),
        };
      }
    }
  }

  const triangleInformation = [];
  for (let i = 0; i < triangleCount; i++) {
    const vertex2 = file.readUint16();
    const vertex1 = file.readUint16();
    const materialId = file.readUint16();
    const vertex3 = file.readUint16();
    triangleInformation.push({
      vector: { x: vertex1, y: vertex2, z: vertex3 },
      materialId,
    });
  }

  const boundingSphere = {
    vector: { x: file.readFloat(), y: file.readFloat(), z: file.readFloat() },
    radius: file.readFloat(),
  };

  const hasVertices = !!file.readUint32();
  const hasNormals = !!file.readUint32();

  const vertexInformation = [];
  if (hasVertices) {
    for (let i = 0; i < vertexCount; i++) {
      vertexInformation.push({
        x: file.readFloat(),
        y: file.readFloat(),
        z: file.readFloat(),
      });
    }
  }

  const normalInformation = [];
  if (hasNormals) {
    for (let i = 0; i < vertexCount; i++) {
      normalInformation.push({
        x: file.readFloat(),
        y: file.readFloat(),
        z: file.readFloat(),
      });
    }
  }

  const materialList = readMaterialList(file);
  const extensionHeader = readBoundedHeader(file, geometryEnd, "Geometry extension");
  const extensionEnd = file.getPosition() + extensionHeader.sectionSize;
  if (extensionEnd > geometryEnd) {
    throw new RwParseError(
      `Geometry extension declares ${extensionHeader.sectionSize} bytes past the end of its geometry`,
    );
  }

  let binMesh: RwBinMesh | undefined;
  let skin: RwSkin | undefined;
  let effects2d: Rw2dEffect[] | undefined;
  let extraVertColour: RwColor[] | undefined;
  let breakable: RwBreakable | undefined;

  while (file.getPosition() < extensionEnd) {
    const extHeader = readBoundedHeader(file, extensionEnd, "Geometry extension");

    readRecord(file, extHeader.sectionSize, extensionEnd, "Geometry plugin", (pluginFile) => {
      switch (extHeader.sectionType) {
        case RwSections.RwBinMesh:
          binMesh = readGeometryBinMesh(pluginFile, isNativeGeometry);
          break;
        case RwSections.RwSkin:
          skin = isNativeGeometry ? undefined : readSkin(pluginFile, vertexCount);
          break;
        case RwSections.Rw2dEffect:
          effects2d = read2dEffects(pluginFile, extHeader.sectionSize);
          break;
        case RwSections.RwExtraVertColour:
          if (pluginFile.readUint32() !== 0) {
            extraVertColour = [];
            for (let i = 0; i < vertexCount; i++) {
              extraVertColour.push({
                r: pluginFile.readUint8(),
                g: pluginFile.readUint8(),
                b: pluginFile.readUint8(),
                a: pluginFile.readUint8(),
              });
            }
          }
          break;
        case RwSections.RwBreakable:
          breakable = readBreakable(pluginFile);
          break;
        default:
          pluginFile.skip(extHeader.sectionSize);
          break;
      }
    });
  }

  return {
    textureCoordinatesCount,
    textureMappingInformation,
    boundingSphere,
    hasVertices,
    hasNormals,
    isTriangleStrip,
    vertexColorInformation,
    vertexInformation,
    normalInformation,
    triangleInformation,
    materialList,
    binMesh,
    skin,
    effects2d,
    extraVertColour,
    breakable,
  };
}

function readBreakable(file: RwFile): RwBreakable | undefined {
  const sectionHeader = file.readUint32();
  if (!sectionHeader) return undefined;

  const positionRule = file.readUint32();
  const numVertices = file.readUint16();
  file.skip(2);
  file.skip(4 * 3);
  const numTriangles = file.readUint16();
  file.skip(2);
  file.skip(4 * 2);
  const numMaterials = file.readUint16();
  file.skip(2);
  file.skip(4 * 4);

  const vertices = [];
  for (let i = 0; i < numVertices; i++) {
    vertices.push({
      x: file.readFloat(),
      y: file.readFloat(),
      z: file.readFloat(),
    });
  }

  const texCoords = [];
  for (let i = 0; i < numVertices; i++) {
    texCoords.push({ u: file.readFloat(), v: file.readFloat() });
  }

  const colors = [];
  for (let i = 0; i < numVertices; i++) {
    colors.push({
      r: file.readUint8(),
      g: file.readUint8(),
      b: file.readUint8(),
      a: file.readUint8(),
    });
  }

  const triangles = [];
  for (let i = 0; i < numTriangles; i++) {
    triangles.push({
      a: file.readUint16(),
      b: file.readUint16(),
      c: file.readUint16(),
    });
  }

  const triangleMaterialIndices = [];
  for (let i = 0; i < numTriangles; i++) {
    triangleMaterialIndices.push(file.readUint16());
  }

  const textureNames: string[] = [];
  for (let i = 0; i < numMaterials; i++) {
    textureNames.push(file.readString(32).replace(/\0+$/, ""));
  }

  const maskNames: string[] = [];
  for (let i = 0; i < numMaterials; i++) {
    maskNames.push(file.readString(32).replace(/\0+$/, ""));
  }

  const materials = [];
  for (let i = 0; i < numMaterials; i++) {
    materials.push({
      textureName: textureNames[i],
      maskName: maskNames[i],
      color: { r: file.readFloat(), g: file.readFloat(), b: file.readFloat() },
    });
  }

  return {
    positionRule,
    vertices,
    texCoords,
    colors,
    triangles,
    triangleMaterialIndices,
    materials,
  };
}
