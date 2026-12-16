# RWKit

[![npm](https://img.shields.io/npm/v/rwkit.svg)](https://www.npmjs.com/package/rwkit)
[![CI](https://github.com/DepsCian/RWKit/actions/workflows/test.yml/badge.svg)](https://github.com/DepsCian/RWKit/actions/workflows/test.yml)
[![License: GPL-3.0](https://img.shields.io/npm/l/rwkit.svg)](https://github.com/DepsCian/RWKit/blob/master/LICENSE)

A TypeScript library for parsing RenderWare binary stream files used in GTA III, Vice City, and San Andreas.

## Installation

```sh
bun add rwkit
```

```sh
npm install rwkit
```

## Quickstart

```typescript
import { DffParser } from 'rwkit';
import { readFileSync } from 'node:fs';

const buffer = readFileSync('model.dff');
const parser = new DffParser(buffer);
const dff = parser.parse();

// Access parsed data
console.log(dff.version);                          // "RenderWare 3.6.0.3 (SA)"
console.log(dff.modelType);                        // DffModelType.SKIN | VEHICLE | GENERIC
console.log(dff.geometryList?.geometries.length);  // Number of geometries (geometryList is null if absent)
console.log(dff.frameList?.frames.length);         // Number of frames (frameList is null if absent)
console.log(dff.dummies);                          // Node names
console.log(dff.animNodes);                        // Animation hierarchy
```

Documentation, guides, and a live TXD viewer: [depscian.github.io/RWKit](https://depscian.github.io/RWKit/). Previously published as [rw-parser-ng](MIGRATION.md). RWKit is maintained by DepsCian; see [credits](CREDITS.md) for project origins.

## Supported Formats

| Format | Extension | Description |
|--------|-----------|-------------|
| DFF | `.dff` | 3D model geometry, materials, frames, skinning data |
| TXD | `.txd` | Texture dictionaries with compressed/paletted textures |
| IFP | `.ifp` | Skeletal animations (ANP3, ANPK formats) |
| FXP | `.fxp` | Particle effect systems (GTA SA) |

## Parse GTA DFF models in JavaScript

```typescript
import { DffParser } from 'rwkit';
import { readFileSync } from 'node:fs';

const buffer = readFileSync('model.dff');
const parser = new DffParser(buffer);
const dff = parser.parse();

// Access parsed data
console.log(dff.version);                          // "RenderWare 3.6.0.3 (SA)"
console.log(dff.modelType);                        // DffModelType.SKIN | VEHICLE | GENERIC
console.log(dff.geometryList?.geometries.length);  // Number of geometries (geometryList is null if absent)
console.log(dff.frameList?.frames.length);         // Number of frames (frameList is null if absent)
console.log(dff.dummies);                          // Node names
console.log(dff.animNodes);                        // Animation hierarchy
```

## Extract textures from GTA TXD files

```typescript
import { TxdParser } from 'rwkit';
import { readFileSync } from 'node:fs';

const buffer = readFileSync('textures.txd');
const parser = new TxdParser(buffer);
const txd = parser.parse();

for (const texture of txd.textureDictionary.textureNatives) {
    console.log(texture.textureName);    // Texture name
    console.log(texture.width, texture.height);
    console.log(texture.d3dFormat);      // DXT1, DXT3, DXT5, etc.
    console.log(texture.mipmaps[0]);     // Decoded RGBA pixel data
}
```

For metadata and encoded mipmaps without pixel decoding:

```typescript
import { TxdParser, decodeTextureMipmap } from 'rwkit';

const structure = new TxdParser(buffer).parseStructure();
const texture = structure.textureDictionary.textureNatives[0];
const pixels = decodeTextureMipmap(texture, 0);
```

Each encoded mipmap has `width`, `height`, and `data: Uint8Array`. Decoded pixels are RGBA bytes. Structure data shares the input buffer by default; use `parseStructure({ copyData: true })` for independent storage. See [TXD parsing](src/txd/README.md) for ownership and error behavior.

## Read GTA IFP animations

```typescript
import { IfpParser } from 'rwkit';
import { readFileSync } from 'node:fs';

const buffer = readFileSync('animation.ifp');
const parser = new IfpParser(buffer);
const ifp = parser.parse();

console.log(ifp.name);                   // Animation pack name
console.log(ifp.version);                // IfpVersion.ANP3 | ANPK

for (const anim of ifp.animations) {
    console.log(anim.name);              // Animation name
    for (const bone of anim.bones) {
        console.log(bone.name, bone.keyframes.length);
    }
}
```

## Parse San Andreas FXP particle effects

```typescript
import { parseFxpFile, parseFxpContent } from 'rwkit';
import { readFileSync } from 'node:fs';

// From file path
const project = parseFxpFile('effects.fxp');

// From string content
const content = readFileSync('effects.fxp', 'utf-8');
const sameProject = parseFxpContent(content);

for (const [name, system] of project.systems) {
    console.log(name, system.length);    // System name and duration
    console.log(system.boundingSphere ?? 'no bounding sphere');
    for (const emitter of system.prims) {
        const textures = emitter.textures.filter((texture): texture is string => texture !== null);
        console.log(emitter.name, textures);
    }
}
```

## Browser usage

The binary parsers expect Node.js `Buffer` input. A global `Buffer` is also needed for DFF parsing and `dispose()`, because the library calls `Buffer.from` and `Buffer.alloc` internally. TXD and IFP parsing work without the global. Bundlers such as Vite provide neither, so install the `buffer` package and register it once:

```typescript
import { Buffer } from 'buffer';
import { DffParser } from 'rwkit';

(globalThis as { Buffer?: typeof Buffer }).Buffer = Buffer;

const response = await fetch('model.dff');
const arrayBuffer = await response.arrayBuffer();

const parser = new DffParser(Buffer.from(arrayBuffer));
const dff = parser.parse();
```

A plain `Uint8Array` or `ArrayBuffer` lacks the Buffer methods the parsers call and fails with misleading parse errors. This setup was verified with a Vite production build running in Chromium; other bundlers have not been tested. `parseFxpFile` reads from the filesystem and is Node.js only; use `parseFxpContent` with a string in browsers.

The [live TXD viewer](https://depscian.github.io/RWKit/demo) is a working reference implementation, and the [browser guide](https://depscian.github.io/RWKit/guide/browser) explains the setup.

## Supported RenderWare Versions

`DffParser` recognizes these RenderWare version IDs (the value of `RwDff.versionNumber`); other versions make it throw. The game labels are the descriptions in the version strings it returns, not a platform support guarantee.

| Version | Version ID | Game |
|---------|------------|------|
| 3.1.0.0 | 200704 | GTA III (PS2) |
| 3.2.0.0 | 204800 | GTA III (PC) |
| 3.3.0.2 | 208898 | GTA III (PC), Vice City (PS2) |
| 3.4.0.3 | 212995 | Vice City (PC) |
| 3.4.0.5 | 212997 | GTA III (PS2), Vice City (Android/PC) |
| 3.5.0.0 | 217088 | GTA III/VC (Xbox) |
| 3.6.0.3 | 221187 | San Andreas |

## API Reference

### DFF Parser

The `DffParser` class parses RenderWare Clump structures:

```typescript
interface RwDff {
    modelType: DffModelType;           // GENERIC, SKIN, or VEHICLE
    version: string;                   // Human-readable version
    versionNumber: number;             // Numeric version
    geometryList: RwGeometryList | null; // Meshes with vertices, normals, UVs (null if absent)
    frameList: RwFrameList | null;     // Bone/node hierarchy (null if absent)
    atomics: number[];                 // Geometry-to-frame mapping
    dummies: string[];                 // Node names
    animNodes: RwAnimNode[];           // Animation node data
}
```

Geometry data includes:
- Vertex positions and normals
- Texture coordinates (multiple UV sets)
- Vertex colors
- Triangle indices
- Materials with textures
- BinMesh data for rendering
- Skin weights and bone matrices

### TXD Parser

The `TxdParser` class parses texture dictionaries:

```typescript
interface RwTextureNative {
    platformId: number;                // D3D8 (0x8) or D3D9 (0x9)
    textureName: string;
    maskName: string;
    width: number;
    height: number;
    depth: number;                     // Bits per pixel
    d3dFormat: string;                 // DXT1, DXT3, DXT5, etc.
    mipmaps: number[][];               // Decoded RGBA data
    alpha: boolean;
    compressed: boolean;
}
```

Supported texture formats:
- DXT1, DXT2, DXT3, DXT4, DXT5 (S3TC compression)
- Paletted 4-bit and 8-bit
- BGRA 8888, 888, 565, 555, 1555, 4444
- Luminance 8-bit, A8L8

### IFP Parser

The `IfpParser` class parses animation files:

```typescript
interface RwIfp {
    version: IfpVersion;               // ANP3 or ANPK
    name: string;
    animations: RwIfpAnimation[];
}

interface RwIfpKeyframe {
    time: number;
    position: RwVector3;
    rotation: RwQuaternion;
    scale: RwVector3;
}
```

### FXP Parser

The FXP parser handles GTA San Andreas particle effect definitions:

```typescript
interface FxProject {
    systems: Map<string, FxSystemBP>;
}

interface FxSystemBP {
    name: string;
    length: number;
    playMode: number;
    cullDist: number;
    boundingSphere: FxBoundingSphere | null;
    prims: FxEmitterBP[];
}
```

Supported effect info types: emrate, emsize, emspeed, emdir, emangle, emlife, empos, emweather, emrotation, noise, force, friction, attractpt, attractline, groundcollide, wind, jitter, rotspeed, float, underwater, colour, size, spriterect, heathaze, trail, flat, dir, animtex, colourrange, selflit, colourbright, smoke.


## FAQ

### Which games and RenderWare versions are supported?

RWKit targets GTA III, Vice City, and San Andreas. See the Supported Formats table for file types and the Supported RenderWare Versions table for the version IDs `DffParser` recognizes.

### Can I use RWKit in the browser?

Yes, with Buffer-API input and, for DFF parsing and `dispose()`, a global `Buffer`; bundlers like Vite provide neither. Install the `buffer` package and follow the setup in Browser usage. `parseFxpFile` is Node.js only, so use `parseFxpContent` with a string instead.

### Does RWKit have runtime dependencies?

No. The package declares no runtime dependencies.

### How do I decode only one texture mip level?

Call `parseStructure()` on `TxdParser` to get encoded mipmaps, then pass a texture and mip index to `decodeTextureMipmap`, for example `decodeTextureMipmap(texture, 0)`.

### I used rw-parser-ng. How do I migrate?

Replace imports from `rw-parser-ng` with imports from `rwkit`. See [MIGRATION.md](MIGRATION.md) for details.

## Migration from rw-parser-ng

RWKit is the continuation of rw-parser-ng. Parser classes, functions, types, and exports retain their names.

```sh
npm uninstall rw-parser-ng
npm install rwkit
```

For Bun, use `bun remove rw-parser-ng` followed by `bun add rwkit`. See [MIGRATION.md](MIGRATION.md) for full details.

## Project Structure

```
src/
├── core/           # Base classes: ByteStream, RwFile, section definitions
├── common/         # Shared types: vectors, matrices, colors, quaternions
├── codecs/         # Texture decoders: DXT, palette, raster formats
├── dff/            # DFF parser and geometry readers
├── txd/            # TXD parser and bitmap decoder
├── ifp/            # IFP parser (ANP3, ANPK readers)
└── fxp/            # FXP parser and info type handlers
```

## Development

Requirements: [Bun](https://bun.sh/) runtime

```sh
# Install dependencies
bun install

# Build
bun run build

# Watch mode
bun run dev

# Run tests
bun test

# Lint
bun run lint

# Format
bun run format
```

The documentation site lives in `site/` as a separate VitePress package; see the [site folder](https://github.com/DepsCian/RWKit/tree/master/site).

## Project resources

- [Documentation](https://depscian.github.io/RWKit/)
- [API reference](https://depscian.github.io/RWKit/api/)
- [Live TXD viewer](https://depscian.github.io/RWKit/demo)
- [Contributing](CONTRIBUTING.md)
- [Release process](docs/releases.md)
- [Migration](MIGRATION.md)
- [Security reporting](SECURITY.md)
- [Support](SUPPORT.md)
- [Code of conduct](CODE_OF_CONDUCT.md)
- [Credits](CREDITS.md)

## License

GPL-3.0 - See [LICENSE](LICENSE) for details.
