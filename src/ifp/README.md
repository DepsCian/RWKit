# IFP parsing

`IfpParser` (extends `RwFile`) reads the first four bytes as a signature, rewinds to offset 0, and dispatches to `readAnp3` or `readAnpk` in `readers/`. Both return `RwIfp` (`version`, `name`, `animations[]` of `bones[]` of `keyframes[]`, see `types.ts`). Any other signature throws a plain `Error("Unsupported IFP version")`.

## ANP3

`readers/anp3.ts` reads fixed-size records: 24-byte names, animation and bone counts, then packed keyframes. Rotation components are int16 divided by 4096; translation is int16 divided by 1024; `time` is the raw int16. Bone type is `KRT0` when the type field is 4, otherwise `KR00` (no translation). Scale is always 1, and `useBoneId` is always true. ANP3 has no chunk lengths and no bounds checks beyond `ByteStream` reads.

## ANPK

`readers/anpk.ts` reads a chunk tree: root, INFO, then per animation NAME and DGAN (INFO plus CPAN per bone, each holding ANIM and, when the keyframe count is above zero, a keyframe block). Chunks are 4-byte tag plus uint32 length, padded to 4 bytes where the format requires it. Keyframes are float32; the type tag (for example `KRTS`) selects translation (3rd char `T`) and scale (4th char `S`). Missing translation defaults to 0 and missing scale to 1. `useBoneId` is true only when the ANIM chunk length is 44.

Bounds helpers live in `readers/anpk-chunk.ts`:

- `chunkEnd` rejects a declared length that extends past its parent chunk.
- `requireBytes` rejects reads that would cross the current chunk end.
- `requireItems` rejects animation, bone, and keyframe counts whose minimum size cannot fit in the remaining chunk, before any allocation or loop.

After each chunk the cursor jumps to its declared end, so unread trailing bytes are skipped. On any failure `readAnpk` restores the cursor to where it started and rethrows; violations throw `RwParseError`, mostly with the chunk label and offset (the undersized root INFO error carries only a message).

## Integration

Exported from `src/index.ts` via `src/ifp/index.ts`. Depends on `core` (`RwFile`, `RwParseError`) and `common/types` (vectors, quaternions).
