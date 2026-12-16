# TXD inspector demo

Client-only Vue UI behind the global `TxdInspector` component (`../TxdInspector.vue`).

- `rwkit-runtime.ts`: the only place that imports `buffer` and `rwkit`, both via dynamic `import()` on first file load, so they live in lazy chunks never fetched by other pages. Sets `globalThis.Buffer`, exposes `parse`, `decode`, `isParseError` as `TxdRuntime`.
- `useTxdInspector.ts`: state (status, error, entries, selection) and `loadFiles`; a generation counter drops stale loads; validation errors keep the previous results, parse errors clear them.
- `validate.ts`, `errors.ts`, `format.ts`: extension and 64 MiB cap, readable messages, texture summaries (format label derived from platform and compression flags).
- `DropZone.vue`, `TextureTable.vue`, `TexturePreview.vue`: file input plus drop target, texture list, canvas preview (mip level, zoom, PNG download). The preview is re-created per load and texture (`:key`), and decode errors stay inside it.

Data flow: File -> `arrayBuffer()` -> `Buffer.from` -> `TxdParser.parseStructure()` -> entries -> `decodeTextureMipmap` -> `ImageData` -> canvas -> `toBlob` PNG. No network, no storage.
