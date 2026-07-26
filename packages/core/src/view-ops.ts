import type { StorageAdapter } from "./storage-adapter";
import type { ViewFile } from "./types";
import { canonicalParse, canonicalSerialize } from "./canonical";
import { NotFoundError } from "./errors";
import { ulid } from "./ulid";

export async function createView(
  adapter: StorageAdapter,
  root: string,
  name: string,
  viewType: ViewFile["viewType"],
  schemaId?: string | null,
  groupBy?: string | null,
  spaceId?: string | null,
): Promise<ViewFile> {
  const view: ViewFile = {
    $id: ulid(),
    name,
    viewType,
    schemaId: schemaId ?? null,
    spaceId: spaceId ?? null,
    positions: {},
    viewport: { x: 0, y: 0, zoom: 1 },
    filters: [],
    groupBy: groupBy ?? null,
    sortBy: null,
  };

  const content = canonicalSerialize(
    view as unknown as Record<string, unknown>,
    "view",
  );
  const dir = adapter.joinPath(root, "views");
  await adapter.ensureDir(dir);
  await adapter.writeFile(adapter.joinPath(dir, `${view.$id}.json`), content);

  return view;
}

export async function getView(
  adapter: StorageAdapter,
  root: string,
  viewId: string,
): Promise<ViewFile> {
  const path = adapter.joinPath(root, "views", `${viewId}.json`);
  let content: string;
  try {
    content = await adapter.readFile(path);
  } catch (e) {
    if (e instanceof NotFoundError) {
      throw new NotFoundError(`View not found: ${viewId}`);
    }
    throw e;
  }
  return canonicalParse(content) as unknown as ViewFile;
}

export async function updateView(
  adapter: StorageAdapter,
  root: string,
  view: ViewFile,
): Promise<void> {
  const path = adapter.joinPath(root, "views", `${view.$id}.json`);
  const exists = await adapter.fileExists(path);
  if (!exists) {
    throw new NotFoundError(`View not found: ${view.$id}`);
  }
  const content = canonicalSerialize(
    view as unknown as Record<string, unknown>,
    "view",
  );
  await adapter.writeFile(path, content);
}

export async function listViews(
  adapter: StorageAdapter,
  root: string,
): Promise<ViewFile[]> {
  const dir = adapter.joinPath(root, "views");
  let files: string[];
  try {
    files = await adapter.listFiles(dir);
  } catch {
    return [];
  }
  const views: ViewFile[] = [];
  for (const file of files) {
    if (file.endsWith(".json")) {
      const id = file.slice(0, -5);
      views.push(await getView(adapter, root, id));
    }
  }
  return views.sort((a, b) => (a.$id < b.$id ? -1 : a.$id > b.$id ? 1 : 0));
}

export async function deleteView(
  adapter: StorageAdapter,
  root: string,
  viewId: string,
): Promise<void> {
  const path = adapter.joinPath(root, "views", `${viewId}.json`);
  const exists = await adapter.fileExists(path);
  if (!exists) {
    throw new NotFoundError(`View not found: ${viewId}`);
  }
  await adapter.deleteFile(path);
}
