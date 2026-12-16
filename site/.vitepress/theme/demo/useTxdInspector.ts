import { computed, ref, shallowRef } from "vue";
import { describeError } from "./errors";
import { toEntries } from "./format";
import { loadTxdRuntime } from "./rwkit-runtime";
import type { InspectorStatus, TextureEntry, TxdRuntime } from "./types";
import { validateTxdFile, validateTxdHeader } from "./validate";

export function useTxdInspector() {
  const status = ref<InspectorStatus>("idle");
  const errorMessage = ref("");
  const fileName = ref("");
  const entries = shallowRef<TextureEntry[]>([]);
  const selectedId = ref<number | null>(null);
  const runtime = shallowRef<TxdRuntime | null>(null);
  const loadSerial = ref(0);
  let generation = 0;

  const selectedEntry = computed(
    () => entries.value.find((entry) => entry.id === selectedId.value) ?? null,
  );

  function fail(message: string, keepResults: boolean): void {
    if (!keepResults) {
      entries.value = [];
      selectedId.value = null;
      fileName.value = "";
    }
    errorMessage.value = message;
    status.value = keepResults && entries.value.length > 0 ? "ready" : "error";
  }

  async function loadFiles(files: readonly File[]): Promise<void> {
    const file = files[0];
    if (!file) return;
    const current = ++generation;
    const invalid = files.length > 1 ? "Drop or choose one .txd file at a time." : validateTxdFile(file);
    if (invalid) return fail(invalid, true);

    errorMessage.value = "";
    status.value = "loading";
    try {
      const loaded = await loadTxdRuntime();
      if (current !== generation) return;
      runtime.value = loaded;
      const bytes = await file.arrayBuffer();
      if (current !== generation) return;
      const wrongHeader = validateTxdHeader(bytes, loaded.textureDictionaryId);
      if (wrongHeader) return fail(`Could not open "${file.name}". ${wrongHeader}`, false);
      const structure = loaded.parse(bytes);
      entries.value = toEntries(structure.textureDictionary.textureNatives);
      selectedId.value = entries.value[0]?.id ?? null;
      fileName.value = file.name;
      loadSerial.value = current;
      status.value = "ready";
      if (entries.value.length === 0) errorMessage.value = `"${file.name}" contains no textures.`;
    } catch (error) {
      if (current !== generation) return;
      fail(`Could not open "${file.name}". ${describeError(error, runtime.value)}`, false);
    }
  }

  function select(id: number): void {
    selectedId.value = id;
  }

  return { status, errorMessage, fileName, entries, selectedEntry, selectedId, runtime, loadSerial, loadFiles, select };
}
