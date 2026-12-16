# DFF parsing

Data flow: `Buffer` -> `new DffParser(buffer).parse()` -> `RwDff`. `DffParser` extends `RwFile` (`src/core`), walks the top-level sections, and delegates to the section decoders in `readers/` (frames, geometry, materials, meshes, skin, 2D effects), which are also exported from `src/dff/index.ts` together with `DffModelType` and the types in `types.ts`.

## Record bounds

Geometry plugins and 2D effect sections and records are decoded through the internal helpers `readRecord(parent, size, parentEnd, label, decode)` and `readBoundedHeader(file, parentEnd, label)` in `readers/record.ts` (not exported from the package). A geometry extension must fit inside its geometry, a plugin inside the extension, and a 2D effect record inside its section; violations throw `RwParseError`. `decode` receives an isolated stream: reads past the record end, including section headers, throw `RwParseError` instead of consuming sibling bytes. The parent cursor stays at the record start while decoding and moves to the declared end only after `decode` returns; any failure leaves it untouched.

## Native geometry

Native-platform geometries (format flag byte bit 0) are only partially supported: the geometry Struct reads are not gated on the native flag, and no native fixture exists. Layout-specific plugins of a native geometry are skipped opaquely and their fields stay undefined: the Skin plugin, and any Bin Mesh that is not header-only (12 bytes plus 8 per mesh, parsed with empty `indices`).

## 2D effects

ENEX effects accept the 40-byte layout; the absent time fields default to on 0, off 24, flags2 0, matching the game loader.
