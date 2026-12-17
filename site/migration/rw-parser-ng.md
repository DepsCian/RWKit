---
title: "Migrate from rw-parser-ng to rwkit"
description: "Move from the deprecated rw-parser-ng npm package to rwkit: uninstall and install commands for npm and Bun, import rename and what changed in 1.0.0."
---

# Migrating from rw-parser-ng

RWKit 1.0.0 starts a new package and version series for the library previously published as `rw-parser-ng`. The version reset does not remove any supported format or parser API. Migrating means swapping the package and renaming imports.

## How do I switch the package?

::: code-group

```sh [npm]
npm uninstall rw-parser-ng
npm install rwkit
```

```sh [bun]
bun remove rw-parser-ng
bun add rwkit
```

:::

## How do I update my imports?

Replace imports from `rw-parser-ng` with imports from `rwkit`. Parser classes, functions, types and exports retain their names, so nothing else in your code has to change.

```diff
- import { DffParser, TxdParser, IfpParser, parseFxpContent } from "rw-parser-ng";
+ import { DffParser, TxdParser, IfpParser, parseFxpContent } from "rwkit";
```

After the change, this code runs against the `rwkit` package:

```ts
import { DffParser, IfpParser, parseFxpContent, TxdParser } from "rwkit";

console.log(typeof DffParser, typeof TxdParser, typeof IfpParser, typeof parseFxpContent);
```

Output:

```text
function function function function
```

Search your project for the old package name, including `require("rw-parser-ng")` calls and type imports, and replace each occurrence.

## What changed in RWKit 1.0.0?

According to the migration notes, RWKit 1.0.0 includes the fixes described in issues #4, #5 and #6:

- Missing FXP emitters throw instead of hanging.
- Invalid binary ranges throw without moving the cursor.
- Unsupported texture formats throw a parse error.

Code that relied on the old behavior for those cases will now see an exception; see [error handling in the FAQ](/faq#how-do-parse-errors-surface). Later releases are listed in the [changelog](https://github.com/DepsCian/RWKit/blob/master/CHANGELOG.md).

## What happens to the old rw-parser-ng versions?

Existing `rw-parser-ng` versions remain downloadable. Their deprecation notices direct users to RWKit. New releases use the `rwkit-vX.Y.Z` tag namespace, and older tags remain as historical records.

## Where is the repository?

The canonical repository is [github.com/DepsCian/RWKit](https://github.com/DepsCian/RWKit). If you cloned the old repository, update your clone remotes to that URL.

## Why was the package renamed?

The notes say RWKit 1.0.0 starts a new package and version series. The credits record that DepsCian maintains RWKit and that the distribution was modified and rebranded as RWKit on November 15, 2026, with changes that include additional format support, parser corrections, modularization and release automation. RWKit also incorporates code from the upstream `rw-parser` by Timic3, which is a separate project; see the [FAQ](/faq#how-is-rwkit-related-to-the-upstream-rw-parser).

## Where do I go next?

- [Getting started](/guide/getting-started) for the current API of each parser.
- The <a href="/RWKit/api/" target="_self">API reference</a> for all exported types.
