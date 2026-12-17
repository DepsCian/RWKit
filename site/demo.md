---
title: "GTA TXD viewer in your browser"
description: "Open a GTA TXD texture dictionary in your browser: list every texture, preview any mip level and download PNGs. Runs locally with RWKit."
---

<script setup lang="ts">
import TxdInspector from "./.vitepress/theme/TxdInspector.vue";
</script>

# GTA TXD viewer in your browser

Drop a `.txd` file from GTA III, Vice City or San Andreas to list its textures with their metadata, preview any mip level on a checkerboard that reveals transparency, and save the result as a PNG. The viewer is the RWKit parser running as client-side JavaScript, and it is also a working reference for [using RWKit in the browser](/guide/browser).

<noscript><p>This demo needs JavaScript. Nothing is uploaded either way, because parsing always happens in your browser.</p></noscript>

<ClientOnly>
  <TxdInspector />
</ClientOnly>

## How it works

- The file is read with `File.arrayBuffer()` and parsed locally. Nothing is uploaded and nothing is stored; the only requests are the page's own scripts, and the decoder chunk on first use.
- RWKit and a `Buffer` polyfill are loaded in a separate chunk the first time you choose a file, so other pages of this site do not pay for them.
- `TxdParser.parseStructure()` returns every texture with its metadata and encoded mip levels, and `decodeTextureMipmap(texture, level)` turns one level into RGBA pixels.
- The pixels are drawn to a canvas with `putImageData`. The PNG download is `canvas.toBlob`, so the exported image keeps the alpha channel and has no checkerboard.

## Limitations

- Files must have the `.txd` extension, be at most 64 MiB and start with a TXD dictionary section.
- A mip level is previewed only when it is at most 16384 pixels per side and its decoded RGBA pixels fit in 128 MiB (about 5792 x 5792). Larger levels stay listed with their metadata, the preview shows a message and Download PNG is disabled, because decoding runs on the page's main thread.
- `parseStructure()` rejects a structurally damaged dictionary as a whole, so a truncated file shows one error instead of a partial list.
- A texture whose format RWKit cannot decode is still listed with its metadata, and the preview shows the decoder error. Other textures are not affected.
- Mip levels are decoded one at a time and not cached. Very large textures are decoded again each time you switch level.

## Related pages

- [Use RWKit in the browser](/guide/browser)
- [TXD format reference](/formats/txd)
- [Convert a TXD to PNG in Node.js](/examples/txd-to-png)
- <a href="/RWKit/api/" target="_self">API reference</a>
- [Demo source code on GitHub](https://github.com/DepsCian/RWKit/tree/master/site/.vitepress/theme/demo)
