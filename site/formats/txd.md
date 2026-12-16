---
title: "Parse GTA TXD texture dictionaries in JavaScript"
description: "Read RenderWare TXD texture dictionaries from GTA III, Vice City and San Andreas with RWKit and decode DXT, paletted and raw textures to RGBA bytes."
---

# TXD textures

A TXD file is a RenderWare texture dictionary: the textures used by GTA III, Vice City and San Andreas models, stored as compressed (DXT) or paletted or raw rasters with their mipmaps. DFF materials refer to textures by name, and the matching TXD holds the pixels (see [DFF models](/formats/dff)). `TxdParser` reads a dictionary and can decode pixels to RGBA bytes.

## What does RWKit extract from a TXD?

- Per texture: name, mask name, platform id, size, depth, raster format, D3D format string, filter and addressing modes, and the alpha, cube, auto-mipmap and compressed flags.
- Pixel data as RGBA bytes, or the original encoded mipmaps and palette if you want to decode them yourself.
- Texture dimensions of each mipmap level (halved per level, rounded down, never below 1).

## How do I parse a TXD file?

`parse()` decodes the first mipmap of every texture and returns it as a `number[]` of RGBA bytes.

```ts
import { readFileSync } from "node:fs";
import { TxdParser } from "rwkit";

const txd = new TxdParser(readFileSync("infernus.txd")).parse();
const texture = txd.textureDictionary.textureNatives[0];

console.log(txd.textureDictionary.textureCount, "textures");
console.log(texture.textureName, texture.width, texture.height, texture.depth);
console.log(texture.d3dFormat, "compressed:", texture.compressed, "alpha:", texture.alpha);
console.log("mipmaps stored:", texture.mipmaps.length, "RGBA bytes:", texture.mipmaps[0].length);
```

Real output for `infernus.txd` (a San Andreas vehicle texture file from the repository test assets, captured with Bun):

```text
3 textures
infernus92wheel32 32 32 16
DXT1 compressed: true alpha: false
mipmaps stored: 1 RGBA bytes: 4096
```

`32 * 32 * 4 = 4096`: four RGBA bytes per pixel.

## What is the structure of the result?

`parse()` returns `RwTxd`, which holds `textureDictionary: { textureCount, textureNatives }`.

| Field of `RwTextureNative` | Type | Meaning |
| --- | --- | --- |
| `textureName`, `maskName` | `string` | Texture and mask names |
| `width`, `height`, `depth` | `number` | Size in pixels and bits per pixel |
| `platformId` | `number` | Stored as read: `0x8` (D3D8) and `0x9` (D3D9) are the ones the decoder knows; other values are preserved |
| `rasterFormat` | `number` | Raw raster format flags |
| `d3dFormat` | `string` | For example `DXT1`, `DXT3`, `DXT5` |
| `alpha`, `compressed`, `cubeTexture`, `autoMipMaps` | `boolean` | Flags from the texture header |
| `mipmapCount`, `rasterType` | `number` | Declared mipmap count and raster type |
| `filterMode`, `uAddressing`, `vAddressing` | `number` | Sampler settings |
| `mipmaps` | `number[][]` | Decoded RGBA bytes of the first mipmap only; empty (`[]`) when the texture declares zero mipmaps |

## How do I decode a single mip level?

`parseStructure()` decodes no pixels. It returns each texture with the same metadata plus `compressionFlags`, the `palette` bytes and every encoded mipmap as `{ width, height, data: Uint8Array }`. Pass a texture and a level to `decodeTextureMipmap` to get fresh RGBA pixels for just that level.

```ts
import { readFileSync } from "node:fs";
import { decodeTextureMipmap, TxdParser } from "rwkit";

const buffer = readFileSync("infernus.txd");
const structure = new TxdParser(buffer).parseStructure();
const texture = structure.textureDictionary.textureNatives[0];

console.log(texture.mipmapCount, texture.mipmaps.map((mip) => `${mip.width}x${mip.height}`).join(" "));

const pixels = decodeTextureMipmap(texture, 0);
console.log(pixels.constructor.name, pixels.length, Array.from(pixels.slice(0, 4)).join(","));

try {
  decodeTextureMipmap(texture, 5);
} catch (error) {
  console.log(error instanceof RangeError, (error as Error).message);
}
```

Output (this texture has a single mip level, so level 5 is out of range):

```text
1 32x32
Uint8Array 4096 165,170,181,255
true Invalid mipmap level: 5
```

`decodeTextureMipmap(texture, level = 0)` does not cache results or change the structure, and an invalid level throws `RangeError`. DXT blocks are padded to 4x4, and the decoded output is clipped to the real mip dimensions. Decoding runs on the calling thread; the library provides no worker or async decoding.

## Are mip data shared with the input buffer or copied?

By default `parseStructure()` returns `Uint8Array` views of the input buffer for palettes and mip data, so nothing is copied. Treat the input buffer as unchanged while you use the result, because retaining a view can keep the whole file in memory. Pass `{ copyData: true }` for independent storage.

```ts
import { readFileSync } from "node:fs";
import { TxdParser } from "rwkit";

const buffer = readFileSync("infernus.txd");
const shared = new TxdParser(buffer).parseStructure();
const copied = new TxdParser(buffer).parseStructure({ copyData: true });

const sharedData = shared.textureDictionary.textureNatives[0].mipmaps[0].data;
const copiedData = copied.textureDictionary.textureNatives[0].mipmaps[0].data;

console.log(sharedData.buffer === buffer.buffer, copiedData.buffer === buffer.buffer);
```

Output:

```text
true false
```

The first value is `true` because the default result points into the file buffer; the second is `false` because `copyData: true` made a copy.

## Which texture formats can be decoded?

- DXT1, DXT2, DXT3, DXT4 and DXT5.
- Paletted 4-bit and 8-bit textures.
- Raw BGRA 8888, 888, 565, 555, 1555 and 4444.
- Luminance 8-bit, and A8L8 for D3D9 textures.

Decoded output is always RGBA. The platform ids the library defines are D3D8 (`0x8`) and D3D9 (`0x9`).

## What happens with an unsupported or broken texture?

Unsupported formats throw `RwParseError`; the library never returns an empty bitmap for them. `parse()` decodes eagerly, so it throws for such a texture. `parseStructure()` keeps unknown formats so you can still inspect metadata, and the error appears when you decode.

```ts
import { readFileSync } from "node:fs";
import { decodeTextureMipmap, RwParseError, TxdParser } from "rwkit";

const buffer = Buffer.from(readFileSync("infernus.txd"));
buffer.write("DXT9", buffer.indexOf("DXT1"), "ascii");

const structure = new TxdParser(buffer).parseStructure();
const texture = structure.textureDictionary.textureNatives[0];
console.log("structure ok:", texture.d3dFormat);

try {
  decodeTextureMipmap(texture);
} catch (error) {
  console.log(error instanceof RwParseError, (error as Error).message);
}

try {
  new TxdParser(buffer).parse();
} catch (error) {
  console.log(error instanceof RwParseError, (error as Error).message);
}
```

Output (the snippet overwrites one `DXT1` tag with the invalid `DXT9`):

```text
structure ok: DXT9
true Unsupported texture compression format: DXT9
true Unsupported texture compression format: DXT9
```

Truncated dictionaries, section headers that point past their parent section, native payloads that cross their section, and truncated mip data also throw `RwParseError`. When parsing fails the stream position is restored.

## Which versions and limitations apply?

- TXD parsing does not read or check the RenderWare version, unlike [DFF parsing](/formats/dff#which-renderware-versions-does-dffparser-accept). It does not check the root section id either: only sizes are validated, so a 40-byte file whose three section headers carry unrelated ids and an empty struct parses as a dictionary with `textureCount` 0 (checked by running it). Validate that the input is a TXD yourself.
- An unrecognized `platformId` is kept in the result and does not make parsing fail by itself. Decoding then treats the texture as an uncompressed raster, which throws `RwParseError` for a DXT texture (tested by changing the platform id of `infernus.txd`: `Truncated texture data: need 2048 bytes, got 512`).
- A texture with zero mipmaps parses: `parse()` returns `mipmaps: []`, and `decodeTextureMipmap(texture, 0)` on its structure throws `RangeError` (`Invalid mipmap level: 0`), so there is no decoded level to read.
- The legacy `parse()` and texture readers decode only the first mip and return `number[][]`. Use `parseStructure()` with `decodeTextureMipmap` for any other level or for `Uint8Array` output.
- A dictionary of size zero is rejected because its required struct is missing.
- The repository test assets contain no texture with more than one mip level, so multi-level behavior above is documented from the source and its README, not from a real file.

## Where can I see more?

- [TXD to PNG](/examples/txd-to-png) decodes a level and writes a PNG.
- The [live demo](/demo) page includes a TXD inspector.
- [DFF models](/formats/dff) name the textures that a TXD supplies.
- Every type above is documented in the <a href="/RWKit/api/" target="_self">API reference</a>.
