import type { RwTextureNativeStructure, RwTxdStructure } from "rwkit";

export interface TxdRuntime {
  textureDictionaryId: number;
  parse(bytes: ArrayBuffer): RwTxdStructure;
  decode(texture: RwTextureNativeStructure, level: number): Uint8Array;
  isParseError(error: unknown): boolean;
}

export interface TextureSummary {
  name: string;
  maskName: string;
  width: number;
  height: number;
  format: string;
  platform: string;
  depth: number;
  mipCount: number;
  hasPalette: boolean;
  encodedBytes: number;
}

export interface TextureEntry {
  id: number;
  texture: RwTextureNativeStructure;
  summary: TextureSummary;
}

export type InspectorStatus = "idle" | "loading" | "ready" | "error";
