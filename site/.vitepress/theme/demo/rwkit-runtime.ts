import type { TxdRuntime } from "./types";

let runtimePromise: Promise<TxdRuntime> | undefined;

async function createRuntime(): Promise<TxdRuntime> {
  const { Buffer } = await import("buffer");
  (globalThis as { Buffer?: typeof Buffer }).Buffer = Buffer;
  const { TxdParser, decodeTextureMipmap, RwParseError, RwSections } = await import("rwkit");
  return {
    textureDictionaryId: RwSections.RwTextureDictionary,
    parse(bytes) {
      const input = Buffer.from(bytes) as unknown as ConstructorParameters<typeof TxdParser>[0];
      return new TxdParser(input).parseStructure();
    },
    decode: decodeTextureMipmap,
    isParseError: (error) => error instanceof RwParseError,
  };
}

export function loadTxdRuntime(): Promise<TxdRuntime> {
  runtimePromise ??= createRuntime().catch((error: unknown) => {
    runtimePromise = undefined;
    throw error;
  });
  return runtimePromise;
}
