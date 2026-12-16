<script setup lang="ts">
import { formatBytes } from "./format";
import type { TextureEntry } from "./types";

defineProps<{ entries: readonly TextureEntry[]; selectedId: number | null; fileName: string }>();
const emit = defineEmits<{ select: [id: number] }>();
</script>

<template>
  <div class="txd-table" role="region" aria-label="Texture list" tabindex="0">
    <table>
      <caption class="txd-table__caption">
        {{ entries.length }} {{ entries.length === 1 ? "texture" : "textures" }} in {{ fileName }}
      </caption>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Alpha mask</th>
          <th scope="col">Size</th>
          <th scope="col">Format</th>
          <th scope="col">Mips</th>
          <th scope="col">Palette</th>
          <th scope="col">Encoded</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="entry in entries" :key="entry.id" :class="{ 'is-selected': entry.id === selectedId }">
          <th scope="row">
            <button
              type="button"
              class="txd-table__select"
              :aria-pressed="entry.id === selectedId"
              @click="emit('select', entry.id)"
            >
              {{ entry.summary.name || `(unnamed ${entry.id + 1})` }}
            </button>
          </th>
          <td>{{ entry.summary.maskName || "none" }}</td>
          <td>{{ entry.summary.width }} x {{ entry.summary.height }}</td>
          <td>{{ entry.summary.format }}</td>
          <td>{{ entry.summary.mipCount }}</td>
          <td>{{ entry.summary.hasPalette ? "yes" : "no" }}</td>
          <td>{{ formatBytes(entry.summary.encodedBytes) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.txd-table {
  max-height: 360px;
  overflow: auto;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}

.txd-table:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.txd-table table {
  display: table;
  width: 100%;
  margin: 0;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.txd-table__caption {
  padding: 8px 12px;
  text-align: left;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

.txd-table th,
.txd-table td {
  padding: 6px 12px;
  border: 0;
  border-top: 1px solid var(--vp-c-divider);
  text-align: left;
  white-space: nowrap;
  background: transparent;
}

.txd-table thead th {
  position: sticky;
  top: 0;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-weight: 600;
}

.txd-table tbody tr {
  background: var(--vp-c-bg);
}

.txd-table tbody tr.is-selected {
  background: var(--vp-c-brand-soft);
}

.txd-table tbody tr:nth-child(2n) {
  background: var(--vp-c-bg);
}

.txd-table tbody tr.is-selected:nth-child(2n) {
  background: var(--vp-c-brand-soft);
}

.txd-table__select {
  padding: 2px 6px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--vp-c-brand-1);
  font: inherit;
  font-family: var(--vp-font-family-mono);
  cursor: pointer;
}

.txd-table__select:hover {
  text-decoration: underline;
}

.txd-table__select:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 1px;
}

.txd-table__select[aria-pressed="true"] {
  font-weight: 700;
}
</style>
