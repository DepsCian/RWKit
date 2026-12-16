import type { RwFile } from "../../core/rw-file";
import {
  type Rw2dEffect,
  type Rw2dEffectAttractor,
  type Rw2dEffectCoverPoint,
  type Rw2dEffectEnEx,
  type Rw2dEffectEscalator,
  type Rw2dEffectGeneric,
  type Rw2dEffectLight,
  type Rw2dEffectParticle,
  type Rw2dEffectRoadsign,
  Rw2dEffectType,
} from "../types";
import { readRecord } from "./record";

export function read2dEffects(parent: RwFile, sectionSize: number): Rw2dEffect[] {
  return readRecord(parent, sectionSize, parent.getSize(), "2D effect section", (file) => {
    const effects: Rw2dEffect[] = [];
    const effectCount = file.readUint32();

    for (let i = 0; i < effectCount && file.getPosition() < file.getSize(); i++) {
      const effect = read2dEffect(file);
      if (effect) effects.push(effect);
    }

    return effects;
  });
}

function read2dEffect(section: RwFile): Rw2dEffect | null {
  const position = {
    x: section.readFloat(),
    y: section.readFloat(),
    z: section.readFloat(),
  };
  const type = section.readUint32() as Rw2dEffectType;
  const dataSize = section.readUint32();

  return readRecord(section, dataSize, section.getSize(), "2D effect record", (file) => {
    switch (type) {
      case Rw2dEffectType.LIGHT:
        return readLight(file, position);
      case Rw2dEffectType.PARTICLE:
        return readParticle(file, position);
      case Rw2dEffectType.ATTRACTOR:
        return readAttractor(file, position);
      case Rw2dEffectType.ENEX:
        return readEnEx(file, position);
      case Rw2dEffectType.ROADSIGN:
        return readRoadsign(file, position);
      case Rw2dEffectType.COVER_POINT:
        return readCoverPoint(file, position);
      case Rw2dEffectType.ESCALATOR:
        return readEscalator(file, position);
      default:
        return readGeneric(file, position, type, dataSize);
    }
  });
}

function readLight(file: RwFile, position: { x: number; y: number; z: number }): Rw2dEffectLight {
  const color = {
    r: file.readUint8(),
    g: file.readUint8(),
    b: file.readUint8(),
    a: file.readUint8(),
  };
  const coronaFarClip = file.readFloat();
  const pointlightRange = file.readFloat();
  const coronaSize = file.readFloat();
  const shadowSize = file.readFloat();
  const coronaShowMode = file.readUint8();
  const coronaEnableReflection = file.readUint8() !== 0;
  const coronaFlareType = file.readUint8();
  const shadowColorMultiplier = file.readUint8();
  const flags1 = file.readUint8();
  const coronaTexName = file.readString(24);
  const shadowTexName = file.readString(24);
  const shadowZDistance = file.readUint8();
  const flags2 = file.readUint8();

  return {
    type: Rw2dEffectType.LIGHT,
    position,
    color,
    coronaFarClip,
    pointlightRange,
    coronaSize,
    shadowSize,
    coronaShowMode,
    coronaEnableReflection,
    coronaFlareType,
    shadowColorMultiplier,
    flags1,
    coronaTexName,
    shadowTexName,
    shadowZDistance,
    flags2,
  };
}

function readParticle(
  file: RwFile,
  position: { x: number; y: number; z: number },
): Rw2dEffectParticle {
  const effectName = file.readString(24).replace(/\0+$/, "");
  return { type: Rw2dEffectType.PARTICLE, position, effectName };
}

function readAttractor(
  file: RwFile,
  position: { x: number; y: number; z: number },
): Rw2dEffectAttractor {
  const queueDir = {
    x: file.readFloat(),
    y: file.readFloat(),
    z: file.readFloat(),
  };
  const useDir = {
    x: file.readFloat(),
    y: file.readFloat(),
    z: file.readFloat(),
  };
  const forwardDir = {
    x: file.readFloat(),
    y: file.readFloat(),
    z: file.readFloat(),
  };
  const attractorType = file.readInt8();
  const pedExistingProbability = file.readUint8();
  file.skip(1);
  const flags = file.readUint8();
  const scriptName = file.readString(8).replace(/\0+$/, "");

  return {
    type: Rw2dEffectType.ATTRACTOR,
    position,
    queueDir,
    useDir,
    forwardDir,
    attractorType,
    pedExistingProbability,
    flags,
    scriptName,
  };
}

function readEnEx(file: RwFile, position: { x: number; y: number; z: number }): Rw2dEffectEnEx {
  const enterAngle = file.readFloat();
  const radiusX = file.readFloat();
  const radiusY = file.readFloat();
  const exitPos = {
    x: file.readFloat(),
    y: file.readFloat(),
    z: file.readFloat(),
  };
  const exitAngle = file.readFloat();
  const interiorId = file.readInt16();
  const flags1 = file.readUint8();
  const skyColor = file.readUint8();
  const interiorName = file.readString(8).replace(/\0+$/, "");
  const hasTimes = file.getSize() - file.getPosition() >= 3;
  const timeOn = hasTimes ? file.readUint8() : 0;
  const timeOff = hasTimes ? file.readUint8() : 24;
  const flags2 = hasTimes ? file.readUint8() : 0;

  return {
    type: Rw2dEffectType.ENEX,
    position,
    enterAngle,
    radiusX,
    radiusY,
    exitPos,
    exitAngle,
    interiorId,
    flags1,
    skyColor,
    interiorName,
    timeOn,
    timeOff,
    flags2,
  };
}

function readRoadsign(
  file: RwFile,
  position: { x: number; y: number; z: number },
): Rw2dEffectRoadsign {
  const size = { x: file.readFloat(), y: file.readFloat() };
  const rotation = {
    x: file.readFloat(),
    y: file.readFloat(),
    z: file.readFloat(),
  };
  const flags = file.readUint16();
  file.skip(2);
  file.skip(8);

  return {
    type: Rw2dEffectType.ROADSIGN,
    position,
    size,
    rotation,
    flags,
    text: "",
  };
}

function readCoverPoint(
  file: RwFile,
  position: { x: number; y: number; z: number },
): Rw2dEffectCoverPoint {
  const coverDir = { x: file.readFloat(), y: file.readFloat() };
  const usage = file.readUint32();
  return { type: Rw2dEffectType.COVER_POINT, position, coverDir, usage };
}

function readEscalator(
  file: RwFile,
  position: { x: number; y: number; z: number },
): Rw2dEffectEscalator {
  const bottom = {
    x: file.readFloat(),
    y: file.readFloat(),
    z: file.readFloat(),
  };
  const top = { x: file.readFloat(), y: file.readFloat(), z: file.readFloat() };
  const end = { x: file.readFloat(), y: file.readFloat(), z: file.readFloat() };
  const direction = file.readUint8();

  return {
    type: Rw2dEffectType.ESCALATOR,
    position,
    bottom,
    top,
    end,
    direction,
  };
}

function readGeneric(
  file: RwFile,
  position: { x: number; y: number; z: number },
  type: Rw2dEffectType,
  dataSize: number,
): Rw2dEffectGeneric {
  const data = file.readBytes(dataSize);
  return { type: type as Rw2dEffectGeneric["type"], position, data };
}
