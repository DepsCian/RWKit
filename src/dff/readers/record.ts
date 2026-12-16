import { RwParseError } from "../../core/errors";
import { RwFile, type RwSectionHeader } from "../../core/rw-file";

const SECTION_HEADER_SIZE = 12;

const GUARDED_READS = [
  "readUint8",
  "readUint16",
  "readUint32",
  "readInt8",
  "readInt16",
  "readInt32",
  "readFloat",
  "readString",
  "readBytes",
  "readView",
  "read",
  "skip",
  "setPosition",
] as const;

type GuardedRead = (this: RwFile, ...args: unknown[]) => unknown;

class RecordFile extends RwFile {
  public constructor(
    stream: Buffer,
    public readonly label: string,
  ) {
    super(stream);
  }

  public override readSectionHeader(): RwSectionHeader {
    return readBoundedHeader(this, this.getSize(), this.label);
  }
}

for (const name of GUARDED_READS) {
  const original = RwFile.prototype[name] as unknown as GuardedRead;
  Object.defineProperty(RecordFile.prototype, name, {
    configurable: true,
    writable: true,
    value: function guardedRead(this: RecordFile, ...args: unknown[]): unknown {
      try {
        return original.apply(this, args);
      } catch (error) {
        if (error instanceof RangeError) {
          throw new RwParseError(`${this.label} read past its declared size: ${error.message}`);
        }
        throw error;
      }
    },
  });
}

/**
 * Reads a section header that must fit before `parentEnd`. Rejects with RwParseError
 * and leaves the cursor untouched when it does not.
 */
export function readBoundedHeader(file: RwFile, parentEnd: number, label: string): RwSectionHeader {
  const remaining = Math.min(parentEnd, file.getSize()) - file.getPosition();
  if (remaining < SECTION_HEADER_SIZE) {
    throw new RwParseError(
      `${label} at offset ${file.getPosition().toString(16)} ends inside a section header`,
    );
  }
  return RwFile.prototype.readSectionHeader.call(file);
}

/**
 * Decodes the next `size` bytes of `parent` through an isolated stream whose reads
 * cannot cross the record end. The record must fit before `parentEnd`. `parent` stays at
 * the record start while decoding and moves to the declared end only after `decode`
 * returns; any throw leaves it at the start.
 */
export function readRecord<T>(
  parent: RwFile,
  size: number,
  parentEnd: number,
  label: string,
  decode: (record: RwFile) => T,
): T {
  const start = parent.getPosition();
  if (
    !Number.isSafeInteger(size) ||
    size < 0 ||
    parentEnd > parent.getSize() ||
    size > parentEnd - start
  ) {
    throw new RwParseError(
      `${label} at offset ${start.toString(16)} declares ${size} bytes but its parent ends after ${Math.max(parentEnd - start, 0)}`,
    );
  }

  const view = parent.readView(size);
  parent.setPosition(start);
  const result = decode(
    new RecordFile(Buffer.from(view.buffer, view.byteOffset, view.byteLength), label),
  );
  parent.setPosition(start + size);
  return result;
}
