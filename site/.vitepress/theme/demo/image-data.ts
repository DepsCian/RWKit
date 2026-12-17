/** Wraps decoded RGBA in an ImageData, reusing the decoder's buffer when it is a plain ArrayBuffer. */
export function toImageData(rgba: Uint8Array, width: number, height: number): ImageData {
  const { buffer } = rgba;
  const pixels =
    buffer instanceof ArrayBuffer
      ? new Uint8ClampedArray(buffer, rgba.byteOffset, rgba.length)
      : new Uint8ClampedArray(rgba);
  return new ImageData(pixels, width, height);
}
