# TXD parsing

`TxdParser.parse()` and the public texture readers retain eager first-mipmap decoding and `number[][]` output. Pixel bytes are RGBA. Format selection is shared with explicit decoding.

Every child section header (dictionary struct and extension, native, native struct and extension) is checked against its parent's declared end before it is read; failures throw RwParseError and restore the stream position. A dictionary of size zero is rejected because its required struct is missing.

`parseStructure({ copyData?: boolean })` returns `RwTxdStructure`. Each texture retains metadata, exact `compressionFlags`, palette bytes, and all encoded mipmaps. A mipmap contains `width`, `height`, and `data: Uint8Array`. Dimensions halve with floor rounding, clamped to one. No pixels are decoded during structure parsing.

By default palette and mip data share the input buffer. Treat that buffer as immutable while using results; retaining a view may retain the whole allocation. Views survive parser disposal. Set `copyData: true` for independent byte storage.

The root-exported bitmap helpers (`decodePaletteBitmap`, `decodeDxtBitmap`, `decodeRasterBitmap`) are the sole validation boundary for pixel decoding, and `decodeTextureMipmap` delegates to them. They require positive safe-integer dimensions and an input covering the encoded size (including palette coverage for indexed data), and throw RwParseError for violations and for unsupported DXT/D3D or raster formats. Palette selectors are not validated: depth 4 without the 8-bit palette selector decodes as packed 4-bit indices, everything else as 8-bit indices.

`decodeTextureMipmap(texture, level = 0)` returns a fresh RGBA Uint8Array and does not cache results or mutate the structure. Invalid indices throw RangeError. Unsupported formats, invalid dimensions, and truncated encoded payloads throw RwParseError. Structure parsing retains unknown formats for metadata inspection but rejects truncated structures and payloads crossing native section boundaries.

Compressed blocks include padding to 4x4 boundaries; decoded output is clipped to the actual mip dimensions. Uncompressed formats retain existing codec layout, including four-byte storage for RASTER_888. Workers and asynchronous decoding are not provided.

D3D9 textures whose D3D format is A8L8 decode to RGBA (luminance replicated into RGB, alpha kept) whether or not the compressed flag is set.
