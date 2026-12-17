import { formatBytes } from "./format";

export const MAX_FILE_BYTES = 64 * 1024 * 1024;
export const MAX_PREVIEW_SIDE = 16384;
export const MAX_PREVIEW_BYTES = 128 * 1024 * 1024;

const MAX_FILE_LABEL = "64 MiB";
const TXD_DICTIONARY_MESSAGE = "This file does not start with a TXD dictionary section.";

export function validateTxdFile(file: File): string | null {
  if (!file.name.toLowerCase().endsWith(".txd")) {
    return `"${file.name}" is not a .txd file. Choose a RenderWare texture dictionary with the .txd extension.`;
  }
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > MAX_FILE_BYTES) {
    return `"${file.name}" is larger than the ${MAX_FILE_LABEL} limit of this demo.`;
  }
  return null;
}

export function validateTxdHeader(bytes: ArrayBuffer, dictionarySectionId: number): string | null {
  if (bytes.byteLength < 4) return TXD_DICTIONARY_MESSAGE;
  return new DataView(bytes).getUint32(0, true) === dictionarySectionId ? null : TXD_DICTIONARY_MESSAGE;
}

export function validatePreviewSize(width: number, height: number): string | null {
  const rgbaBytes = width * height * 4;
  if (width <= MAX_PREVIEW_SIDE && height <= MAX_PREVIEW_SIDE && rgbaBytes <= MAX_PREVIEW_BYTES) return null;
  return `${width} x ${height} pixels needs ${formatBytes(rgbaBytes)} of decoded RGBA memory. This demo previews levels up to ${formatBytes(MAX_PREVIEW_BYTES)} and ${MAX_PREVIEW_SIDE} pixels per side.`;
}
