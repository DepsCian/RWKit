<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { describeError } from "./errors";
import { formatBytes } from "./format";
import { toImageData } from "./image-data";
import type { TextureEntry, TxdRuntime } from "./types";
import { validatePreviewSize } from "./validate";

const FIT_TARGET_PX = 320;
const ZOOM_OPTIONS = [1, 2, 4, 8, 16];

const props = defineProps<{ entry: TextureEntry; runtime: TxdRuntime }>();

const canvas = ref<HTMLCanvasElement | null>(null);
const level = ref(0);
const zoom = ref<"fit" | number>("fit");
const decodeError = ref("");
const downloadError = ref("");

const mips = computed(() => props.entry.texture.mipmaps);
const currentMip = computed(() => mips.value[level.value] ?? null);
const displayName = computed(() => props.entry.summary.name || `texture ${props.entry.id + 1}`);

const scale = computed(() => {
  const mip = currentMip.value;
  if (!mip) return 1;
  if (zoom.value !== "fit") return zoom.value;
  return Math.max(1, Math.floor(FIT_TARGET_PX / Math.max(mip.width, mip.height)));
});

const canvasLabel = computed(() => {
  const mip = currentMip.value;
  return mip
    ? `Decoded preview of ${displayName.value}, mip level ${level.value}, ${mip.width} by ${mip.height} pixels`
    : `Preview of ${displayName.value}`;
});

function draw(): void {
  const target = canvas.value;
  const mip = currentMip.value;
  decodeError.value = "";
  downloadError.value = "";
  if (!target || !mip) {
    if (!mip) decodeError.value = "This texture has no mip levels, so there is nothing to decode.";
    return;
  }
  const tooLarge = validatePreviewSize(mip.width, mip.height);
  if (tooLarge) {
    target.width = 0;
    target.height = 0;
    decodeError.value = `Preview skipped for "${displayName.value}" at level ${level.value}. ${tooLarge}`;
    return;
  }
  try {
    const rgba = props.runtime.decode(props.entry.texture, level.value);
    if (rgba.length !== mip.width * mip.height * 4) {
      throw new Error(`Decoder returned ${rgba.length} bytes, expected ${mip.width * mip.height * 4}.`);
    }
    const context = target.getContext("2d");
    if (!context) throw new Error("Canvas 2D is not available in this browser.");
    target.width = mip.width;
    target.height = mip.height;
    context.putImageData(toImageData(rgba, mip.width, mip.height), 0, 0);
  } catch (error) {
    decodeError.value = `Cannot preview "${displayName.value}" at level ${level.value}. ${describeError(error, props.runtime)}`;
  }
}

watch(level, draw);
watch(canvas, draw, { flush: "post" });

function fileSafeName(): string {
  const base = displayName.value.replace(/[^A-Za-z0-9._-]+/g, "_") || "texture";
  return `${base}_mip${level.value}.png`;
}

function download(): void {
  const target = canvas.value;
  if (!target || decodeError.value) return;
  downloadError.value = "";
  target.toBlob((blob) => {
    if (!blob) {
      downloadError.value = "The browser could not encode this image as PNG.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileSafeName();
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, "image/png");
}
</script>

<template>
  <div class="txd-preview">
    <div class="txd-preview__controls">
      <div class="txd-preview__field">
        <label for="txd-inspector-mip">Mip level</label>
        <select id="txd-inspector-mip" v-model.number="level" :disabled="mips.length <= 1">
          <option v-for="(mip, index) in mips" :key="index" :value="index">
            {{ index }} ({{ mip.width }} x {{ mip.height }})
          </option>
        </select>
      </div>
      <div class="txd-preview__field">
        <label for="txd-inspector-zoom">Zoom</label>
        <select id="txd-inspector-zoom" v-model="zoom">
          <option value="fit">Fit ({{ zoom === "fit" ? scale : "auto" }}x)</option>
          <option v-for="option in ZOOM_OPTIONS" :key="option" :value="option">{{ option }}x</option>
        </select>
      </div>
      <button type="button" class="txd-preview__download" :disabled="!!decodeError || !currentMip" @click="download">
        Download PNG
      </button>
    </div>

    <p v-if="decodeError" class="txd-preview__error" role="alert">{{ decodeError }}</p>
    <p v-if="downloadError" class="txd-preview__error" role="alert">{{ downloadError }}</p>

    <div v-show="!decodeError" class="txd-preview__stage" role="region" aria-label="Texture preview" tabindex="0">
      <canvas
        ref="canvas"
        role="img"
        :aria-label="canvasLabel"
        :style="currentMip ? { width: `${currentMip.width * scale}px`, height: `${currentMip.height * scale}px` } : undefined"
      ></canvas>
    </div>

    <dl class="txd-preview__meta">
      <div>
        <dt>Platform</dt>
        <dd>{{ entry.summary.platform }}</dd>
      </div>
      <div>
        <dt>Depth</dt>
        <dd>{{ entry.summary.depth }} bit</dd>
      </div>
      <div>
        <dt>Level bytes</dt>
        <dd>{{ currentMip ? formatBytes(currentMip.data.length) : "n/a" }}</dd>
      </div>
    </dl>
  </div>
</template>

<style scoped>
.txd-preview__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px 16px;
  margin-bottom: 12px;
}

.txd-preview__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.85rem;
  color: var(--vp-c-text-2);
}

.txd-preview select {
  min-width: 120px;
  padding: 6px 8px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font: inherit;
}

.txd-preview select:focus-visible,
.txd-preview__download:focus-visible,
.txd-preview__stage:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.txd-preview__download {
  padding: 7px 16px;
  border: 1px solid var(--vp-button-brand-border);
  border-radius: 6px;
  background: var(--vp-button-brand-bg);
  color: var(--vp-button-brand-text);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.txd-preview__download:hover:not(:disabled) {
  background: var(--vp-button-brand-hover-bg);
}

.txd-preview__download:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.txd-preview__error {
  margin: 0 0 12px;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--vp-c-danger-soft);
  color: var(--vp-c-danger-1);
}

.txd-preview__stage {
  max-width: 100%;
  overflow: auto;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background-color: var(--vp-c-bg);
  background-image: conic-gradient(
    var(--vp-c-gray-2) 25%,
    transparent 0 50%,
    var(--vp-c-gray-2) 0 75%,
    transparent 0
  );
  background-size: 16px 16px;
}

.txd-preview__stage canvas {
  display: block;
  image-rendering: pixelated;
}

.txd-preview__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  margin: 12px 0 0;
  font-size: 0.85rem;
}

.txd-preview__meta dt {
  color: var(--vp-c-text-2);
}

.txd-preview__meta dd {
  margin: 0;
  color: var(--vp-c-text-1);
}
</style>
