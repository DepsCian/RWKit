---
title: "Convert GTA TXD to PNG in Node.js with RWKit"
description: "Decode every texture in a GTA III, Vice City or San Andreas TXD file and write PNG images from Node.js or Bun, with a dependency-free PNG encoder."
---

# Convert GTA TXD textures to PNG in Node.js

A TXD file is the texture dictionary used by GTA III, Vice City and San Andreas. Its textures are usually DXT compressed, so you cannot open them directly. This example reads a TXD with RWKit, decodes the first mipmap of each texture to RGBA bytes, and writes one PNG per texture with a small encoder built on `node:zlib`.

## Requirements

- Node.js (a version that runs TypeScript files directly) or Bun.
- The library: `npm install rwkit` (or `bun add rwkit`).
- No other dependency. The PNG encoder is part of the snippet.

## The code

<<< @/snippets/txd-to-png.ts

## Run it

```sh
bun site/snippets/txd-to-png.ts
```

This uses the defaults: `tests/assets/infernus.txd` from the RWKit repository and an `./out` directory. For your own file, pass the TXD path and an output directory:

```sh
bun txd-to-png.ts vehicle.txd ./textures
```

## Expected output

This is the real output of the command above, run on the RWKit sample file:

```text
infernus92wheel32.png        32x32     974 bytes
infernus92interior128.png    128x128   14310 bytes
infernus92handle32.png       32x16     297 bytes
3/3 textures written to ./out
```

## How it works

- `new TxdParser(buffer).parseStructure()` returns the metadata and the still-encoded mipmaps of every texture. No pixels are decoded yet.
- `decodeTextureMipmap(texture, 0)` decodes mip level 0 into a fresh RGBA `Uint8Array` (4 bytes per pixel, row by row). Width and height come from `texture.mipmaps[0]`.
- `encodePng` writes the PNG signature, an `IHDR` chunk (8-bit RGBA), one `IDAT` chunk made of `deflateSync`-compressed scanlines with filter type 0, and an `IEND` chunk. Each chunk carries a CRC32 computed with a lookup table.
- File names come from `textureName`. Unsafe characters become `_`, and a repeated name gets a numeric suffix.
- A missing file or an unparsable TXD prints a message and exits with code 1. A texture the library cannot decode throws `RwParseError`; it is reported, the rest are still written, and the exit code is 1.

## Limitations

- Only mip level 0 is written. Pass another level to `decodeTextureMipmap` to export smaller mips.
- The encoder is minimal: no filtering, no palette output, no color profile. Files are larger than what an optimizing tool produces.
- Verified on `infernus.txd` (two DXT1 textures and one DXT3 texture): ImageMagick reports valid PNGs, and the raw RGBA bytes of each PNG are identical to the decoded buffer. Other formats and large dictionaries were not tested here.
- The snippet was run with Bun 1.4.5 against the repository source, and with Node.js 26 against the built `rwkit` package.

## Next steps

- [TXD format reference](/formats/txd) for the texture fields and supported pixel formats.
- [DFF to JSON](/examples/dff-to-json) to see which textures a model uses.
- [Three.js DFF loader](/examples/threejs-dff-loader) and [IFP animation data](/examples/ifp-animation-data).
- <a href="/RWKit/api/" target="_self">API reference</a> for `TxdParser` and `decodeTextureMipmap`.
