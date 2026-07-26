import type { StorageAdapter } from "./storage-adapter";
import type { TenonSettings } from "./types";
import { DEFAULT_SETTINGS } from "./types";
import { canonicalSerialize, canonicalParse } from "./canonical";

const SETTINGS_FILE = "settings.json";

function deepMerge(defaults: Record<string, unknown>, loaded: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = { ...defaults };
  for (const key of Object.keys(loaded)) {
    const dv = defaults[key];
    const lv = loaded[key];
    if (dv !== null && lv !== null && typeof dv === "object" && typeof lv === "object" && !Array.isArray(dv) && !Array.isArray(lv)) {
      result[key] = deepMerge(dv as Record<string, unknown>, lv as Record<string, unknown>);
    } else {
      result[key] = lv;
    }
  }
  return result;
}

export async function loadSettings(adapter: StorageAdapter, root: string): Promise<TenonSettings> {
  const path = `${root}/${SETTINGS_FILE}`;
  try {
    const text = await adapter.readFile(path);
    const loaded = canonicalParse(text) as Record<string, unknown>;
    return deepMerge(DEFAULT_SETTINGS as unknown as Record<string, unknown>, loaded) as unknown as TenonSettings;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(adapter: StorageAdapter, root: string, settings: TenonSettings): Promise<void> {
  const path = `${root}/${SETTINGS_FILE}`;
  const text = canonicalSerialize(settings as unknown as Record<string, unknown>, "settings");
  await adapter.writeFile(path, text);
}
