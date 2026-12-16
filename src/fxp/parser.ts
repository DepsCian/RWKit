import { RwParseError } from "../core/errors";
import { INFO_TYPE_MAP, parseInfo } from "./info-parser";
import { isBlockEnd, parseAllInterps } from "./interp-parser";
import { FxpLineCursor } from "./line-cursor";
import type {
  FxBoundingSphere,
  FxEmitterBP,
  FxInfo,
  FxMatrix,
  FxProject,
  FxSystemBP,
} from "./types";

class FxpParserImpl {
  private _cursor = new FxpLineCursor("");

  parse(content: string): FxProject {
    this._cursor = new FxpLineCursor(content);

    const systems = new Map<string, FxSystemBP>();
    this._cursor.expectLine("FX_PROJECT_DATA:");

    while (!this._cursor.atEnd) {
      const line = this._cursor.current();
      if (!line) {
        this._cursor.advance();
        continue;
      }

      if (line === "FX_SYSTEM_DATA:") {
        this._cursor.advance();
        this._cursor.skipEmpty();
        const version = parseInt(this._cursor.current(), 10);
        this._cursor.advance();
        const system = this._parseSystem(version);
        systems.set(system.name, system);
      } else {
        this._cursor.advance();
      }
    }

    return { systems };
  }

  private _parseSystem(version: number): FxSystemBP {
    this._cursor.skipEmpty();

    const filename = version > 100 ? this._cursor.readField("FILENAME:") : "";
    const name = this._cursor.readField("NAME:");
    const length = parseFloat(this._cursor.readField("LENGTH:"));

    let loopIntervalMin = 0,
      loopLength = 0;
    if (version >= 106) {
      loopIntervalMin = parseFloat(this._cursor.current());
      this._cursor.advance();
      loopLength = parseFloat(this._cursor.current());
      this._cursor.advance();
    }

    const playMode = parseInt(this._cursor.readField("PLAYMODE:"), 10);
    const cullDist = parseFloat(this._cursor.readField("CULLDIST:"));

    let boundingSphere: FxBoundingSphere | null = null;
    if (version > 103) {
      const parts = this._cursor.readField("BOUNDINGSPHERE:").split(/\s+/).map(parseFloat);
      boundingSphere = {
        x: parts[0],
        y: parts[1],
        z: parts[2],
        radius: parts[3],
      };
    }

    const numPrims = this._cursor.readCount("NUM_PRIMS:");
    const prims: FxEmitterBP[] = [];

    for (let i = 0; i < numPrims; i++) {
      this._cursor.skipEmpty();
      if (this._cursor.current() !== "FX_PRIM_EMITTER_DATA:") {
        throw new RwParseError(
          `Expected emitter ${i + 1} of ${numPrims} for system "${name}" at line ${this._cursor.position + 1}, found ${this._cursor.current() || "end of input"}`,
        );
      }
      this._cursor.advance();
      prims.push(this._parsePrimEmitter(version));
    }

    if (version >= 108) {
      this._cursor.skipEmpty();
      if (this._cursor.current()?.startsWith("OMITTEXTURES:")) this._cursor.advance();
    }
    if (version >= 109) {
      this._cursor.skipEmpty();
      if (this._cursor.current()?.startsWith("TXDNAME:")) this._cursor.advance();
    }

    return {
      filename,
      name,
      length,
      loopIntervalMin,
      loopLength,
      playMode,
      cullDist,
      boundingSphere,
      prims,
    };
  }

  private _parsePrimEmitter(version: number): FxEmitterBP {
    this._cursor.skipEmpty();
    this._cursor.expectLine("FX_PRIM_BASE_DATA:");

    const name = this._cursor.readField("NAME:");
    const matrix = this._parseMatrix();

    const textures: (string | null)[] = [this._readNullableTexture("TEXTURE:")];
    if (version > 101) {
      textures.push(this._readNullableTexture("TEXTURE2:"));
      textures.push(this._readNullableTexture("TEXTURE3:"));
      textures.push(this._readNullableTexture("TEXTURE4:"));
    }

    const alphaOn = this._cursor.readField("ALPHAON:") === "1";
    const srcBlendId = parseInt(this._cursor.readField("SRCBLENDID:"), 10);
    const dstBlendId = parseInt(this._cursor.readField("DSTBLENDID:"), 10);

    const numInfos = this._cursor.readCount("NUM_INFOS:");
    const infos: FxInfo[] = [];

    for (let i = 0; i < numInfos; i++) {
      this._cursor.skipEmpty();
      const infoType = this._cursor.current();
      if (!infoType.startsWith("FX_INFO_")) {
        throw new RwParseError(
          `Expected info entry ${i + 1} of ${numInfos} for emitter "${name}" at line ${this._cursor.position + 1}, found ${infoType || "end of input"}`,
        );
      }
      this._cursor.advance();

      const typeKey = INFO_TYPE_MAP[infoType];
      if (!typeKey) {
        this._skipUnknownInfo();
        continue;
      }

      this._cursor.skipEmpty();
      if (this._cursor.current()?.startsWith("TIMEMODEPRT:")) this._cursor.advance();

      const interps =
        typeKey === "underwater" || typeKey === "selflit" ? {} : parseAllInterps(this._cursor);
      const info = parseInfo(typeKey, interps);
      if (info) infos.push(info);
    }

    let lodStart = 0,
      lodEnd = 0;
    this._cursor.skipEmpty();
    if (this._cursor.current()?.startsWith("LODSTART:"))
      lodStart = parseFloat(this._cursor.readField("LODSTART:"));
    this._cursor.skipEmpty();
    if (this._cursor.current()?.startsWith("LODEND:"))
      lodEnd = parseFloat(this._cursor.readField("LODEND:"));

    return {
      name,
      matrix,
      textures,
      alphaOn,
      srcBlendId,
      dstBlendId,
      lodStart,
      lodEnd,
      infos,
    };
  }

  private _parseMatrix(): FxMatrix {
    this._cursor.skipEmpty();
    const line = this._cursor.current();
    if (!line?.startsWith("MATRIX:")) {
      return {
        right: { x: 1, y: 0, z: 0 },
        up: { x: 0, y: 1, z: 0 },
        at: { x: 0, y: 0, z: 1 },
        pos: { x: 0, y: 0, z: 0 },
      };
    }

    const p = line.slice(7).trim().split(/\s+/).map(parseFloat);
    this._cursor.advance();

    return {
      right: { x: p[0], y: p[1], z: p[2] },
      up: { x: p[3], y: p[4], z: p[5] },
      at: { x: p[6], y: p[7], z: p[8] },
      pos: { x: p[9], y: p[10], z: p[11] },
    };
  }

  private _skipUnknownInfo(): void {
    for (;;) {
      this._cursor.skipEmpty();
      if (this._cursor.atEnd || isBlockEnd(this._cursor.current())) return;
      this._cursor.advance();
    }
  }

  private _readNullableTexture(prefix: string): string | null {
    const val = this._cursor.readField(prefix);
    return val === "NULL" || val === "" ? null : val;
  }
}

export function parseFxpContent(content: string): FxProject {
  return new FxpParserImpl().parse(content);
}

export function parseFxpFile(filePath: string): FxProject {
  const fs = require("node:fs");
  return parseFxpContent(fs.readFileSync(filePath, "utf-8"));
}
