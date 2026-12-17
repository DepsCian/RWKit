<script setup lang="ts">
import DropZone from "./demo/DropZone.vue";
import TexturePreview from "./demo/TexturePreview.vue";
import TextureTable from "./demo/TextureTable.vue";
import { useTxdInspector } from "./demo/useTxdInspector";

const { status, errorMessage, fileName, entries, selectedEntry, selectedId, runtime, loadSerial, loadFiles, select } =
  useTxdInspector();
</script>

<template>
  <section class="txd-inspector" aria-label="TXD texture inspector">
    <DropZone :busy="status === 'loading'" @files="loadFiles" />

    <div class="txd-inspector__status" aria-live="polite">
      <p v-if="status === 'loading'">Reading and parsing the file...</p>
    </div>
    <p v-if="errorMessage" class="txd-inspector__error" role="alert">{{ errorMessage }}</p>

    <template v-if="entries.length > 0">
      <h2 class="txd-inspector__heading">Textures</h2>
      <TextureTable :entries="entries" :selected-id="selectedId" :file-name="fileName" @select="select" />
    </template>

    <template v-if="selectedEntry && runtime">
      <h3 class="txd-inspector__heading">Preview: {{ selectedEntry.summary.name || "unnamed texture" }}</h3>
      <TexturePreview :key="`${loadSerial}-${selectedEntry.id}`" :entry="selectedEntry" :runtime="runtime" />
    </template>
  </section>
</template>

<style scoped>
.txd-inspector {
  margin: 24px 0;
}

.txd-inspector__status p {
  margin: 8px 0 0;
  color: var(--vp-c-text-2);
}

.txd-inspector__error {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--vp-c-danger-soft);
  color: var(--vp-c-danger-1);
}

.txd-inspector__heading {
  margin: 24px 0 8px;
  padding: 0;
  border: 0;
  font-size: 1.15rem;
  letter-spacing: 0;
}
</style>
