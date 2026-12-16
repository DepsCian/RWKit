import type { FxpLineCursor } from "./line-cursor";
import type { FxInterpData, FxKeyframe } from "./types";

export function isBlockEnd(line: string): boolean {
  return (
    !line ||
    line.startsWith("FX_INFO_") ||
    line.startsWith("LODSTART:") ||
    line.startsWith("LODEND:") ||
    line.startsWith("FX_PRIM_") ||
    line.startsWith("FX_SYSTEM_DATA:") ||
    line.startsWith("OMITTEXTURES:") ||
    line.startsWith("TXDNAME:")
  );
}

export function parseAllInterps(cursor: FxpLineCursor): Record<string, FxInterpData> {
  const result: Record<string, FxInterpData> = {};

  while (!cursor.atEnd) {
    cursor.skipEmpty();
    const line = cursor.current();
    if (isBlockEnd(line)) break;

    if (line.endsWith(":") && !line.startsWith("FX_")) {
      const fieldName = line.slice(0, -1).toUpperCase();
      cursor.advance();
      cursor.skipEmpty();
      if (cursor.current() === "FX_INTERP_DATA:") {
        result[fieldName] = parseInterpolation(cursor, fieldName);
      }
    } else {
      cursor.advance();
    }
  }

  return result;
}

function parseInterpolation(cursor: FxpLineCursor, fieldName: string): FxInterpData {
  cursor.expectLine("FX_INTERP_DATA:");
  const looped = cursor.readField("LOOPED:") === "1";
  const numKeys = cursor.readCount("NUM_KEYS:");

  const keys: FxKeyframe[] = [];
  for (let i = 0; i < numKeys; i++) {
    const context = `for key ${i + 1} of ${numKeys} in ${fieldName}`;
    cursor.requireLine("FX_KEYFLOAT_DATA:", context);
    const time = cursor.requireNumber("TIME:", context);
    const value = cursor.requireNumber("VAL:", context);
    keys.push({ time, value });
  }

  return { looped, keys };
}
