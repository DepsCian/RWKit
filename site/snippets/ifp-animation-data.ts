/**
 * List the animations of a GTA IFP file: bones, keyframe counts and keyframe time span.
 *
 * Usage: bun ifp-animation-data.ts [animations.ifp] [--json]
 */
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { IfpParser, IfpVersion, type RwIfp, type RwIfpAnimation } from "rwkit";

interface AnimationSummary {
  name: string;
  boneCount: number;
  keyframeCount: number;
  lastKeyframeTime: number;
  bones: { name: string; boneId: number; keyframeType: string; keyframes: number }[];
}

function summarize(animation: RwIfpAnimation): AnimationSummary {
  const times = animation.bones.flatMap((bone) => bone.keyframes.map((keyframe) => keyframe.time));
  return {
    name: animation.name,
    boneCount: animation.bones.length,
    keyframeCount: times.length,
    lastKeyframeTime: times.length > 0 ? Math.max(...times) : 0,
    bones: animation.bones.map((bone) => ({
      name: bone.name,
      boneId: bone.boneId,
      keyframeType: bone.keyframeType,
      keyframes: bone.keyframes.length,
    })),
  };
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { json: { type: "boolean", default: false } },
});
const defaultIfp = fileURLToPath(new URL("../../tests/assets/ped.ifp", import.meta.url));
const ifpPath = positionals[0] ?? defaultIfp;

let input: Buffer;
try {
  input = readFileSync(ifpPath);
} catch (error) {
  fail(`Cannot read ${ifpPath}: ${error instanceof Error ? error.message : error}`);
}

let ifp: RwIfp;
try {
  ifp = new IfpParser(input).parse();
} catch (error) {
  fail(`Cannot parse ${basename(ifpPath)}: ${error instanceof Error ? error.message : error}`);
}

const animations = ifp.animations.map(summarize);

if (values.json) {
  console.log(JSON.stringify({ name: ifp.name, version: IfpVersion[ifp.version], animations }));
} else {
  console.log(`${ifp.name} (${IfpVersion[ifp.version]}): ${animations.length} animations`);
  console.log(
    `${"animation".padEnd(20)} ${"bones".padStart(5)} ${"keyframes".padStart(9)} ${"last time".padStart(9)}`,
  );
  for (const animation of animations) {
    console.log(
      `${animation.name.padEnd(20)} ${String(animation.boneCount).padStart(5)} ${String(animation.keyframeCount).padStart(9)} ${String(animation.lastKeyframeTime).padStart(9)}`,
    );
  }
}
