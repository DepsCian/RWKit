import { RwParseError } from "../../core/errors";
import type { RwFile } from "../../core/rw-file";

/**
 * Computes the declared end of a chunk whose length field was just read.
 * Rejects chunks that extend past their parent.
 */
export function chunkEnd(
  file: RwFile,
  declaredLength: number,
  parentEnd: number,
  label: string,
): number {
  const start = file.getPosition();
  const end = start + declaredLength;
  if (end > parentEnd) {
    throw new RwParseError(
      `ANPK ${label} chunk at offset ${start} declares ${declaredLength} bytes but only ${Math.max(parentEnd - start, 0)} remain in its parent`,
    );
  }
  return end;
}

/** Rejects reads of `byteCount` bytes that would cross `end`. */
export function requireBytes(file: RwFile, byteCount: number, end: number, label: string): void {
  const position = file.getPosition();
  if (byteCount < 0 || position + byteCount > end) {
    throw new RwParseError(
      `ANPK ${label} at offset ${position} needs ${byteCount} bytes but its chunk has ${Math.max(end - position, 0)} left`,
    );
  }
}

/** Rejects counts whose items cannot fit between the cursor and `end`. */
export function requireItems(
  file: RwFile,
  count: number,
  itemSize: number,
  end: number,
  label: string,
): void {
  const available = Math.max(end - file.getPosition(), 0);
  if (count > Math.floor(available / itemSize)) {
    throw new RwParseError(
      `ANPK ${label} count ${count} at offset ${file.getPosition()} needs ${count * itemSize} bytes but its chunk has ${available} left`,
    );
  }
}
