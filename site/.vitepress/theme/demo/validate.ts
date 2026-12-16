export const MAX_FILE_BYTES = 64 * 1024 * 1024;

const MAX_FILE_LABEL = "64 MiB";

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
