import { RwParseError } from "../../core/errors";
import type { RwFile } from "../../core/rw-file";
import {
  IfpVersion,
  type RwIfp,
  type RwIfpAnimation,
  type RwIfpBone,
  type RwIfpKeyframe,
} from "../types";
import { chunkEnd, requireBytes, requireItems } from "./anpk-chunk";

const CHUNK_HEADER_SIZE = 8;
const BONE_NAME_SIZE = 28;
const MIN_ANIMATION_SIZE = 32;

function pad4(length: number): number {
  return (4 - (length % 4)) % 4;
}

export function readAnpk(file: RwFile): RwIfp {
  const start = file.getPosition();
  try {
    return readAnpkChunks(file);
  } catch (error) {
    file.setPosition(start);
    throw error;
  }
}

function readAnpkChunks(file: RwFile): RwIfp {
  requireBytes(file, 8, file.getSize(), "header");
  file.skip(4); // ANPK signature
  const rootEnd = chunkEnd(file, file.readUint32(), file.getSize(), "root");
  requireBytes(file, 12, rootEnd, "INFO header");
  file.skip(4); // INFO
  const infoLen = file.readUint32();
  const infoEnd = chunkEnd(file, infoLen, rootEnd, "INFO");
  if (infoLen < 4) throw new RwParseError("ANPK INFO chunk is too small");
  const animationsCount = file.readUint32();
  const name = file.readString(infoLen - 4);
  file.setPosition(infoEnd);
  requireBytes(file, pad4(infoLen), rootEnd, "INFO padding");
  file.skip(pad4(infoLen));
  requireItems(file, animationsCount, MIN_ANIMATION_SIZE, rootEnd, "animation");

  const animations: RwIfpAnimation[] = [];
  for (let i = 0; i < animationsCount; i++) {
    animations.push(readAnimation(file, rootEnd));
  }
  file.setPosition(rootEnd);

  return { version: IfpVersion.ANPK, name, animations };
}

function readAnimation(file: RwFile, parentEnd: number): RwIfpAnimation {
  requireBytes(file, CHUNK_HEADER_SIZE, parentEnd, "NAME header");
  file.skip(4); // NAME
  const nameLen = file.readUint32();
  const nameEnd = chunkEnd(file, nameLen, parentEnd, "NAME");
  const name = file.readString(nameLen);
  file.setPosition(nameEnd);
  requireBytes(file, pad4(nameLen), parentEnd, "NAME padding");
  file.skip(pad4(nameLen));
  requireBytes(file, CHUNK_HEADER_SIZE, parentEnd, "DGAN header");
  file.skip(4); // DGAN
  const animationEnd = chunkEnd(file, file.readUint32(), parentEnd, "DGAN");
  requireBytes(file, CHUNK_HEADER_SIZE, animationEnd, "animation INFO header");
  file.skip(4); // INFO
  const infoLen = file.readUint32();
  const infoEnd = chunkEnd(file, infoLen, animationEnd, "animation INFO");
  requireBytes(file, 8, infoEnd, "animation INFO body");
  const bonesCount = file.readUint32();
  file.skip(4); // unk
  file.setPosition(infoEnd);
  requireBytes(file, pad4(infoLen), animationEnd, "animation INFO padding");
  file.skip(pad4(infoLen));

  requireItems(file, bonesCount, CHUNK_HEADER_SIZE, animationEnd, "bone");
  const bones: RwIfpBone[] = [];
  for (let i = 0; i < bonesCount; i++) {
    bones.push(readBone(file, animationEnd));
  }
  file.setPosition(animationEnd);

  return { name, bones };
}

function readBone(file: RwFile, parentEnd: number): RwIfpBone {
  requireBytes(file, CHUNK_HEADER_SIZE, parentEnd, "CPAN header");
  file.skip(4); // CPAN
  const boneEnd = chunkEnd(file, file.readUint32(), parentEnd, "CPAN");
  requireBytes(file, CHUNK_HEADER_SIZE, boneEnd, "ANIM header");
  file.skip(4); // ANIM
  const animLen = file.readUint32();
  const animEnd = chunkEnd(file, animLen, boneEnd, "ANIM");
  requireBytes(file, BONE_NAME_SIZE + 4 + 8 + 4, animEnd, "ANIM body");
  const name = file.readString(BONE_NAME_SIZE);
  const keyframesCount = file.readUint32();
  file.skip(8); // unk

  const useBoneId = animLen === 44;
  let boneId = 0;
  if (useBoneId) {
    boneId = file.readInt32();
  } else {
    requireBytes(file, 8, animEnd, "ANIM sibling data");
    file.skip(8); // sibling_x, sibling_y
  }
  file.setPosition(animEnd);

  let keyframeType = "K000";
  const keyframes: RwIfpKeyframe[] = [];

  if (keyframesCount > 0) {
    requireBytes(file, CHUNK_HEADER_SIZE, boneEnd, "keyframe header");
    keyframeType = file.readString(4);
    const keyframesEnd = chunkEnd(file, file.readUint32(), boneEnd, "keyframe");

    const hasTranslation = keyframeType[2] === "T";
    const hasScale = keyframeType[3] === "S";
    const keyframeSize = 20 + (hasTranslation ? 12 : 0) + (hasScale ? 12 : 0);
    requireItems(file, keyframesCount, keyframeSize, keyframesEnd, "keyframe");

    for (let i = 0; i < keyframesCount; i++) {
      const qx = file.readFloat();
      const qy = file.readFloat();
      const qz = file.readFloat();
      const qw = file.readFloat();

      let px = 0,
        py = 0,
        pz = 0;
      if (hasTranslation) {
        px = file.readFloat();
        py = file.readFloat();
        pz = file.readFloat();
      }

      let sx = 1,
        sy = 1,
        sz = 1;
      if (hasScale) {
        sx = file.readFloat();
        sy = file.readFloat();
        sz = file.readFloat();
      }

      const time = file.readFloat();

      keyframes.push({
        time,
        position: { x: px, y: py, z: pz },
        rotation: { w: qw, x: qx, y: qy, z: qz },
        scale: { x: sx, y: sy, z: sz },
      });
    }
    file.setPosition(keyframesEnd);
  }
  file.setPosition(boneEnd);

  return { name, keyframeType, useBoneId, boneId, keyframes };
}
