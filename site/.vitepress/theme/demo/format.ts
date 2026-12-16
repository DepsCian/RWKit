import type { RwTextureNativeStructure } from "rwkit";
import type { TextureEntry, TextureSummary } from "./types";

const PLATFORM_D3D8 = 0x8;
const PLATFORM_D3D9 = 0x9;
const PIXEL_FORMAT_MASK = 0x0f00;

const RASTER_NAMES: Readonly<Record<number, string>> = {
  0x0100: "RASTER_1555",
  0x0200: "RASTER_565",
  0x0300: "RASTER_4444",
  0x0400: "RASTER_LUM",
  0x0500: "RASTER_8888",
  0x0600: "RASTER_888",
  0x0a00: "RASTER_555",
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

export function describeFormat(texture: RwTextureNativeStructure): string {
  if (texture.platformId === PLATFORM_D3D8 && texture.compressionFlags !== 0 && !texture.palette.length) {
    return `DXT${texture.compressionFlags}`;
  }
  if (texture.platformId === PLATFORM_D3D9 && texture.compressed && !texture.palette.length) {
    return texture.d3dFormat.trim() || "compressed";
  }
  if (texture.platformId === PLATFORM_D3D9 && texture.d3dFormat === "3") return "D3DFMT_A8L8";
  const pixelFormat = texture.rasterFormat & PIXEL_FORMAT_MASK;
  return RASTER_NAMES[pixelFormat] ?? `0x${pixelFormat.toString(16).padStart(4, "0")}`;
}

function describePlatform(platformId: number): string {
  if (platformId === PLATFORM_D3D8) return "D3D8";
  if (platformId === PLATFORM_D3D9) return "D3D9";
  return `Platform ${platformId}`;
}

function sumEncodedBytes(texture: RwTextureNativeStructure): number {
  return texture.mipmaps.reduce((total, mip) => total + mip.data.length, texture.palette.length);
}

export function summarizeTexture(texture: RwTextureNativeStructure): TextureSummary {
  return {
    name: texture.textureName,
    maskName: texture.maskName,
    width: texture.width,
    height: texture.height,
    format: describeFormat(texture),
    platform: describePlatform(texture.platformId),
    depth: texture.depth,
    mipCount: texture.mipmaps.length,
    hasPalette: texture.palette.length > 0,
    encodedBytes: sumEncodedBytes(texture),
  };
}

export function toEntries(textures: readonly RwTextureNativeStructure[]): TextureEntry[] {
  return textures.map((texture, id) => ({ id, texture, summary: summarizeTexture(texture) }));
}
