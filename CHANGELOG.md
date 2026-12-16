# Changelog

## [1.1.1](https://github.com/DepsCian/RWKit/compare/rwkit-v1.1.0...rwkit-v1.1.1) (2026-12-16)


### Bug Fixes

* **codecs:** always interpolate four colors in BC2 and BC3 ([#34](https://github.com/DepsCian/RWKit/issues/34)) ([7c6681b](https://github.com/DepsCian/RWKit/commit/7c6681b8e5f13b1931f513874dc92b4affa3dddc))
* **dff:** bound plugin and 2D effect records by their declared size ([#45](https://github.com/DepsCian/RWKit/issues/45)) ([25b35ae](https://github.com/DepsCian/RWKit/commit/25b35ae1ff284895e59d67602c5770bb114354e4))
* **dff:** read the extra vertex color plugin flag separately ([#40](https://github.com/DepsCian/RWKit/issues/40)) ([9bceee1](https://github.com/DepsCian/RWKit/commit/9bceee10cd30b0bfc2e130190893222449600216))
* **dff:** reject invalid material back-references ([#41](https://github.com/DepsCian/RWKit/issues/41)) ([c359d7b](https://github.com/DepsCian/RWKit/commit/c359d7be1b58e16a487b860eb0b051481006712b))
* **fxp:** validate counted info entries and keys before parsing ([#36](https://github.com/DepsCian/RWKit/issues/36)) ([8f99db1](https://github.com/DepsCian/RWKit/commit/8f99db108a6846272bd6c905a8ad26c8e4cd8553))
* **ifp:** enforce declared chunk lengths in ANPK reader ([#37](https://github.com/DepsCian/RWKit/issues/37)) ([6d289a1](https://github.com/DepsCian/RWKit/commit/6d289a1edbb2668d9e969ff4f2bd7865cf48aceb))
* **txd:** decode uncompressed D3D9 A8L8 textures ([#39](https://github.com/DepsCian/RWKit/issues/39)) ([fef67ff](https://github.com/DepsCian/RWKit/commit/fef67fff250faa76952aff38787df438f3b696c3))
* **txd:** validate dictionary and native headers against parent size ([#38](https://github.com/DepsCian/RWKit/issues/38)) ([a7445e9](https://github.com/DepsCian/RWKit/commit/a7445e90b793bb34fdc649765b32d19dff58ec47))
* **txd:** validate dimensions and lengths in bitmap helpers ([#44](https://github.com/DepsCian/RWKit/issues/44)) ([1517b8f](https://github.com/DepsCian/RWKit/commit/1517b8fdf4a6167d3e0e435f073efd8c8cb07225))

## [1.1.0](https://github.com/DepsCian/RWKit/compare/rwkit-v1.0.0...rwkit-v1.1.0) (2026-11-15)


### Features

* **core:** expose zero-copy byte views ([5dfbc38](https://github.com/DepsCian/RWKit/commit/5dfbc387af9d4ee7a737eca221f7012828e44adc))
* **txd:** separate texture structure from pixel decoding ([ec57957](https://github.com/DepsCian/RWKit/commit/ec5795784791795973f4d510cadb884452d4195f))


### Bug Fixes

* **codecs:** clip partial DXT blocks to texture bounds ([40a5da8](https://github.com/DepsCian/RWKit/commit/40a5da898eb052b41a12cc84cf90baa948048a4b))

## 1.0.0 (2026-11-15)


### Features

* launch RWKit with automated release management ([8dd4a25](https://github.com/DepsCian/RWKit/commit/8dd4a257220811d3291621ffdba5d768e29b9293))


### Bug Fixes

* **core:** reject invalid binary reads without moving the cursor ([#8](https://github.com/DepsCian/RWKit/issues/8)) ([88f69df](https://github.com/DepsCian/RWKit/commit/88f69dfa4fd4d0c85256f19cafeb0829b30d614a))
* **fxp:** reject missing emitter blocks before parsing can hang ([#7](https://github.com/DepsCian/RWKit/issues/7)) ([88466db](https://github.com/DepsCian/RWKit/commit/88466db61edbcdd28ff5023a602a91fa6ef90923))
* **txd:** report unsupported texture formats as parse errors ([#9](https://github.com/DepsCian/RWKit/issues/9)) ([9403162](https://github.com/DepsCian/RWKit/commit/9403162a359ba1edaa6ce82e06aa4d17027b32b7))

## Changelog

Release Please maintains this file for the RWKit release series, beginning at 1.0.0. Earlier development remains available in Git history and the legacy tags. See CREDITS.md for origins and MIGRATION.md for the package transition.
