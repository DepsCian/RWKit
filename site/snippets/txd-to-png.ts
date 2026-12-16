/**
 * Convert every texture of a GTA TXD file to a PNG file.
 *
 * Usage: bun txd-to-png.ts [file.txd] [outputDir]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { decodeTextureMipmap, RwParseError, TxdParser } from "rwkit";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const RGBA_COLOR_TYPE = 6;

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let value = n;
  for (let bit = 0; bit < 8; bit++) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = RGBA_COLOR_TYPE;

  const stride = width * 4;
  const scanlines = Buffer.alloc((stride + 1) * height);
  for (let row = 0; row < height; row++) {
    const target = row * (stride + 1);
    scanlines[target] = 0;
    scanlines.set(rgba.subarray(row * stride, (row + 1) * stride), target + 1);
  }

  return Buffer.concat([
    PNG_SIGNATURE,
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(scanlines)),
    chunk("IEND", new Uint8Array(0)),
  ]);
}

function fileSafeName(textureName: string, used: Set<string>): string {
  const base = textureName.replace(/[^A-Za-z0-9_.-]/g, "_") || "texture";
  let candidate = base;
  for (let copy = 2; used.has(candidate.toLowerCase()); copy++) {
    candidate = `${base}_${copy}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const defaultTxd = fileURLToPath(new URL("../../tests/assets/infernus.txd", import.meta.url));
const txdPath = process.argv[2] ?? defaultTxd;
const outputDir = process.argv[3] ?? "./out";

let fileBytes: Buffer;
try {
  fileBytes = readFileSync(txdPath);
} catch (error) {
  fail(`Cannot read ${txdPath}: ${error instanceof Error ? error.message : error}`);
}

let textures: ReturnType<TxdParser["parseStructure"]>["textureDictionary"]["textureNatives"];
try {
  textures = new TxdParser(fileBytes).parseStructure().textureDictionary.textureNatives;
} catch (error) {
  fail(`Cannot parse ${basename(txdPath)}: ${error instanceof Error ? error.message : error}`);
}

mkdirSync(outputDir, { recursive: true });
const usedNames = new Set<string>();
let failures = 0;

for (const texture of textures) {
  const { width, height } = texture.mipmaps[0] ?? texture;
  try {
    const rgba = decodeTextureMipmap(texture, 0);
    const png = encodePng(width, height, rgba);
    const fileName = `${fileSafeName(texture.textureName, usedNames)}.png`;
    writeFileSync(join(outputDir, fileName), png);
    console.log(`${fileName.padEnd(28)} ${`${width}x${height}`.padEnd(9)} ${png.length} bytes`);
  } catch (error) {
    failures++;
    const reason = error instanceof RwParseError ? error.message : String(error);
    console.error(`${texture.textureName}: skipped (${reason})`);
  }
}

console.log(`${textures.length - failures}/${textures.length} textures written to ${outputDir}`);
process.exit(failures > 0 ? 1 : 0);
