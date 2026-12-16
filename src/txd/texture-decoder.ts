import { D3DFormat, PaletteType, PlatformType, RasterFormat } from "../codecs/formats";
import { RwParseError } from "../core/errors";
import { decodeDxtBitmap, decodePaletteBitmap, decodeRasterBitmap } from "./bitmap-decoder";
import type { RwTextureNativeStructure } from "./types";

export function decodeTextureMipmap(texture: RwTextureNativeStructure, level = 0): Uint8Array {
  if (!Number.isSafeInteger(level) || level < 0 || level >= texture.mipmaps.length) {
    throw new RangeError(`Invalid mipmap level: ${level}`);
  }
  const { data, width, height } = texture.mipmaps[level];
  const paletteType = (texture.rasterFormat >> 13) & 3;
  const pixelFormat = texture.rasterFormat & 0x0f00;
  if (texture.palette.length) {
    const noAlpha = [
      RasterFormat.RASTER_565,
      RasterFormat.RASTER_LUM,
      RasterFormat.RASTER_888,
      RasterFormat.RASTER_555,
    ];
    const hasAlpha =
      (texture.platformId === PlatformType.D3D9 && texture.alpha) ||
      (texture.platformId === PlatformType.D3D8 && !noAlpha.includes(pixelFormat));
    return decodePaletteBitmap(
      paletteType,
      texture.depth,
      hasAlpha,
      data,
      texture.palette,
      width,
      height,
    );
  }
  if (paletteType !== PaletteType.PALETTE_NONE) throw new RwParseError("Missing texture palette");
  if (texture.platformId === PlatformType.D3D9 && texture.d3dFormat === D3DFormat.D3DFMT_A8L8) {
    return decodeDxtBitmap(D3DFormat.D3DFMT_A8L8, data, width, height);
  }
  const compression =
    texture.platformId === PlatformType.D3D8 && texture.compressionFlags !== 0
      ? `DXT${texture.compressionFlags}`
      : texture.platformId === PlatformType.D3D9 && texture.compressed
        ? texture.d3dFormat
        : undefined;
  if (compression !== undefined) {
    return decodeDxtBitmap(compression, data, width, height);
  }
  return decodeRasterBitmap(pixelFormat, data, width, height);
}
