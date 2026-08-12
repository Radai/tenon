import JSZip from "jszip";
import type { StorageAdapter } from "@tenon/core";

export async function exportToZip(
  adapter: StorageAdapter,
  root: string,
): Promise<Uint8Array> {
  const zip = new JSZip();
  const j = (...segs: string[]) => adapter.joinPath(root, ...segs);

  await addTextFile(zip, adapter, j("project.json"), "project.json");

  if (await adapter.fileExists(j("settings.json"))) {
    await addTextFile(zip, adapter, j("settings.json"), "settings.json");
  }

  await addDirTextFiles(zip, adapter, j("schemas"), "schemas");
  await addDirTextFiles(zip, adapter, j("edges"), "edges");
  await addDirTextFiles(zip, adapter, j("views"), "views");

  const typeDirs = await adapter.listDirs(j("objects"));
  for (const typeDir of typeDirs) {
    await addDirTextFiles(zip, adapter, j("objects", typeDir), `objects/${typeDir}`);
  }

  const assetFiles = await adapter.listFiles(j("assets"));
  for (const file of assetFiles) {
    const data = await adapter.readBinaryFile(j("assets", file));
    zip.file(`assets/${file}`, data);
  }

  return zip.generateAsync({ type: "uint8array" });
}

export async function importFromZip(
  adapter: StorageAdapter,
  root: string,
  zipData: Blob | ArrayBuffer | Uint8Array,
): Promise<void> {
  const zip = await JSZip.loadAsync(zipData);
  const j = (...segs: string[]) => adapter.joinPath(root, ...segs);

  const entries: string[] = [];
  zip.forEach((path) => {
    if (!path.endsWith("/")) entries.push(path);
  });

  for (const entryPath of entries) {
    const zipEntry = zip.file(entryPath)!;
    const fullPath = j(entryPath);
    if (entryPath.startsWith("assets/")) {
      const data = await zipEntry.async("uint8array");
      await adapter.writeBinaryFile(fullPath, data);
    } else {
      const content = await zipEntry.async("string");
      await adapter.writeFile(fullPath, content);
    }
  }
}

async function addTextFile(
  zip: JSZip,
  adapter: StorageAdapter,
  adapterPath: string,
  zipPath: string,
): Promise<void> {
  const content = await adapter.readFile(adapterPath);
  zip.file(zipPath, content);
}

async function addDirTextFiles(
  zip: JSZip,
  adapter: StorageAdapter,
  adapterDir: string,
  zipDir: string,
): Promise<void> {
  const files = await adapter.listFiles(adapterDir);
  for (const file of files) {
    const content = await adapter.readFile(adapter.joinPath(adapterDir, file));
    zip.file(`${zipDir}/${file}`, content);
  }
}
