<script setup lang="ts">
import { ref } from "vue";

defineProps<{ busy: boolean }>();
const emit = defineEmits<{ files: [files: File[]] }>();

const inputId = "txd-inspector-file";
const dragging = ref(false);

function onChange(event: Event): void {
  const target = event.target as HTMLInputElement;
  emit("files", Array.from(target.files ?? []));
  target.value = "";
}

function onDrop(event: DragEvent): void {
  dragging.value = false;
  emit("files", Array.from(event.dataTransfer?.files ?? []));
}

function onDragLeave(event: DragEvent): void {
  const zone = event.currentTarget as HTMLElement;
  if (!(event.relatedTarget instanceof Node) || !zone.contains(event.relatedTarget)) {
    dragging.value = false;
  }
}
</script>

<template>
  <div class="txd-drop">
    <input
      :id="inputId"
      class="txd-drop__input"
      type="file"
      accept=".txd"
      :disabled="busy"
      aria-describedby="txd-inspector-privacy"
      @change="onChange"
    />
    <label
      class="txd-drop__zone"
      :class="{ 'is-dragging': dragging }"
      :for="inputId"
      @dragenter.prevent="dragging = true"
      @dragover.prevent="dragging = true"
      @dragleave="onDragLeave"
      @drop.prevent="onDrop"
    >
      <span class="txd-drop__title">Choose a .txd file</span>
      <span class="txd-drop__hint">or drop it here</span>
    </label>
    <p id="txd-inspector-privacy" class="txd-drop__privacy">Files never leave your browser.</p>
  </div>
</template>

<style scoped>
.txd-drop__input {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

.txd-drop__zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 32px 16px;
  border: 2px dashed var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  text-align: center;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}

.txd-drop__zone > * {
  pointer-events: none;
}

.txd-drop__zone:hover,
.txd-drop__zone.is-dragging {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.txd-drop__input:focus-visible + .txd-drop__zone {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
  border-color: var(--vp-c-brand-1);
}

.txd-drop__input:disabled + .txd-drop__zone {
  cursor: progress;
  opacity: 0.6;
}

.txd-drop__title {
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.txd-drop__hint {
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.txd-drop__privacy {
  margin: 8px 0 0;
  font-size: 0.85rem;
  color: var(--vp-c-text-2);
}
</style>
