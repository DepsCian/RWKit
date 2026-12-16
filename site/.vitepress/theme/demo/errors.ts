import type { TxdRuntime } from "./types";

export function describeError(error: unknown, runtime: TxdRuntime | null): string {
  if (runtime?.isParseError(error) && error instanceof Error) {
    return `RWKit could not read this data: ${error.message || "invalid or unsupported content"}.`;
  }
  if (error instanceof Error) return error.message || error.name;
  return "An unknown error occurred.";
}
