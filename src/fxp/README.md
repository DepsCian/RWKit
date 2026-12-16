# FXP parsing

`parseFxpContent` parses text into systems keyed by name; `parseFxpFile` reads UTF-8 content through Node's filesystem.

- `parser.ts`: system and emitter traversal, info entry dispatch.
- `line-cursor.ts`: `FxpLineCursor`, the trimmed-line cursor with lenient (`readField`) and strict (`readCount`, `requireLine`, `requireNumber`) readers.
- `interp-parser.ts`: interpolation field and keyframe parsing, block-end detection.
- `info-parser.ts`: maps effect markers and builds typed interpolation data.

`NUM_PRIMS`, `NUM_INFOS`, and `NUM_KEYS` must be nonnegative safe integers. Each declared emitter must begin with `FX_PRIM_EMITTER_DATA:`, each declared info entry with an `FX_INFO_` marker, and each declared key with `FX_KEYFLOAT_DATA:` followed by finite `TIME:` and `VAL:` values, all after blank lines. Invalid counts, missing entries, or missing or non-numeric key values throw `RwParseError`; missing entries cannot consume a following block or loop past end of input, and keys never produce `NaN`. Other field parsing retains its existing behavior.
