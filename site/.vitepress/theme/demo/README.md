# TXD inspector demo

Client-only Vue UI. `../TxdInspector.vue` is imported locally by `site/demo.md` (`<script setup>`), not registered globally, so no other page loads its code.

- `rwkit-runtime.ts`: the only place that imports `buffer` and `rwkit`, both via dynamic `import()` on first file load, so they live in lazy chunks. Sets `globalThis.Buffer`, exposes `parse`, `decode`, `isParseError` and `textureDictionaryId` (`RwSections.RwTextureDictionary`) as `TxdRuntime`.
- `useTxdInspector.ts`: state (status, error, entries, selection) and `loadFiles`. Every call (valid or not) takes a monotonically increasing token that is checked after each await, so only the latest selection can change state; an invalid drop cancels an older read. Validation errors keep the previous results, parse errors clear them.
- `validate.ts`: extension and 64 MiB file cap, first section id must be the TXD dictionary (the library parser ignores the id), and the preview limit: a mip level is decoded only when both sides are at most 16384 and `width * height * 4` is at most 128 MiB (about 5792 x 5792). Above that the preview shows a message, metadata stays listed and Download PNG is disabled. The check runs before `decodeTextureMipmap` because decoding allocates the full RGBA array on the UI thread.
- `image-data.ts`: wraps the decoder's fresh `Uint8Array` buffer in an `ImageData` without a second full-size copy (falls back to a copy for a non-`ArrayBuffer` buffer).
- `errors.ts`, `format.ts`: readable messages, texture summaries (format label derived from platform and compression flags).
- `DropZone.vue`, `TextureTable.vue`, `TexturePreview.vue`: file input plus drop target, texture list, canvas preview (mip level, zoom, PNG download). The preview is re-created per load and texture (`:key`), and decode errors stay inside it.

Data flow: File -> `arrayBuffer()` -> header check -> `Buffer.from` -> `TxdParser.parseStructure()` -> entries -> size check -> `decodeTextureMipmap` -> `ImageData` -> canvas -> `toBlob` PNG. No network, no storage.
