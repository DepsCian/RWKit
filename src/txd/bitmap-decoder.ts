import { bgra555, bgra565, bgra888, bgra1555, bgra4444, bgra8888 } from "../codecs/bitmap";
import { bc1, bc2, bc3 } from "../codecs/dxt";
import { D3DFormat, PaletteType, RasterFormat } from "../codecs/formats";
import { lum8, lum8a8, pal4, pal4NoAlpha, pal8, pal8NoAlpha } from "../codecs/palette";
import { RwParseError } from "../core/errors";

export function decodePaletteBitmap(
  paletteType: number,
  depth: number,
  hasAlpha: boolean,
  raster: Uint8Array,
  palette: Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  requireDimensions(width, height);
  const packed = paletteType !== PaletteType.PALETTE_8 && depth === 4;
  const indexBytes = Math.ceil((width * height) / (packed ? 2 : 1));
  requireBytes(raster, indexBytes);
  let largestIndex = 0;
  for (let index = 0; index < indexBytes; index++) {
    largestIndex = Math.max(largestIndex, packed ? raster[index] >> 4 : raster[index]);
    if (packed && index * 2 + 1 < width * height)
      largestIndex = Math.max(largestIndex, raster[index] & 15);
  }
  requireBytes(palette, (largestIndex + 1) * 4);
  if (paletteType !== PaletteType.PALETTE_8 && depth === 4) {
    return hasAlpha
      ? pal4(raster, palette, width, height)
      : pal4NoAlpha(raster, palette, width, height);
  }
  return hasAlpha
    ? pal8(raster, palette, width, height)
    : pal8NoAlpha(raster, palette, width, height);
}

export function decodeDxtBitmap(
  dxtType: string,
  raster: Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  requireDimensions(width, height);
  requireBytes(raster, dxtBytes(dxtType, width, height));
  switch (dxtType) {
    case D3DFormat.D3D_DXT1:
      return bc1(raster, width, height);
    case D3DFormat.D3D_DXT2:
      return bc2(raster, width, height, true);
    case D3DFormat.D3D_DXT3:
      return bc2(raster, width, height, false);
    case D3DFormat.D3D_DXT4:
      return bc3(raster, width, height, true);
    case D3DFormat.D3D_DXT5:
      return bc3(raster, width, height, false);
    case D3DFormat.D3DFMT_A8L8:
      return lum8a8(raster, width, height);
    default:
      throw new RwParseError(`Unsupported texture compression format: ${dxtType}`);
  }
}

export function decodeRasterBitmap(
  rasterFormat: number,
  raster: Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  requireDimensions(width, height);
  requireBytes(raster, width * height * rasterBytes(rasterFormat));
  switch (rasterFormat) {
    case RasterFormat.RASTER_1555:
      return bgra1555(raster, width, height);
    case RasterFormat.RASTER_565:
      return bgra565(raster, width, height);
    case RasterFormat.RASTER_4444:
      return bgra4444(raster, width, height);
    case RasterFormat.RASTER_LUM:
      return lum8(raster, width, height);
    case RasterFormat.RASTER_8888:
      return bgra8888(raster, width, height);
    case RasterFormat.RASTER_888:
      return bgra888(raster, width, height);
    case RasterFormat.RASTER_555:
      return bgra555(raster, width, height);
    default:
      throw new RwParseError(`Unsupported texture raster format: 0x${rasterFormat.toString(16)}`);
  }
}

function requireDimensions(width: number, height: number): void {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isSafeInteger(width * height * 4) ||
    width * height * 4 > 0xffffffff
  ) {
    throw new RwParseError("Invalid mipmap dimensions");
  }
}

function requireBytes(data: Uint8Array, size: number): void {
  if (data.length < size)
    throw new RwParseError(`Truncated texture data: need ${size} bytes, got ${data.length}`);
}

function dxtBytes(dxtType: string, width: number, height: number): number {
  const blocks = Math.ceil(width / 4) * Math.ceil(height / 4);
  switch (dxtType) {
    case D3DFormat.D3D_DXT1:
      return blocks * 8;
    case D3DFormat.D3D_DXT2:
    case D3DFormat.D3D_DXT3:
    case D3DFormat.D3D_DXT4:
    case D3DFormat.D3D_DXT5:
      return blocks * 16;
    case D3DFormat.D3DFMT_A8L8:
      return width * height * 2;
    default:
      throw new RwParseError(`Unsupported texture compression format: ${dxtType}`);
  }
}

function rasterBytes(format: number): number {
  switch (format) {
    case RasterFormat.RASTER_LUM:
      return 1;
    case RasterFormat.RASTER_1555:
    case RasterFormat.RASTER_565:
    case RasterFormat.RASTER_4444:
    case RasterFormat.RASTER_555:
      return 2;
    case RasterFormat.RASTER_888:
    case RasterFormat.RASTER_8888:
      return 4;
    default:
      throw new RwParseError(`Unsupported texture raster format: 0x${format.toString(16)}`);
  }
}
