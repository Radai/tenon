import type { StorageAdapter } from "./storage-adapter";
import type { Edge, EdgeFile } from "./types";
import { canonicalParse, canonicalSerialize } from "./canonical";
import { NotFoundError } from "./errors";

export async function getEdges(
  adapter: StorageAdapter,
  root: string,
  sourceId: string,
): Promise<Edge[]> {
  const path = adapter.joinPath(root, "edges", `${sourceId}.json`);
  try {
    const content = await adapter.readFile(path);
    const data = canonicalParse(content) as unknown as EdgeFile;
    return data.$edges;
  } catch (e) {
    if (e instanceof NotFoundError) {
      return [];
    }
    throw e;
  }
}

export async function addEdge(
  adapter: StorageAdapter,
  root: string,
  sourceId: string,
  edge: Edge,
): Promise<void> {
  const edges = await getEdges(adapter, root, sourceId);
  edges.push(edge);

  const edgeFile: EdgeFile = { $source: sourceId, $edges: edges };
  const content = canonicalSerialize(
    edgeFile as unknown as Record<string, unknown>,
    "edge",
  );
  await adapter.ensureDir(adapter.joinPath(root, "edges"));
  await adapter.writeFile(
    adapter.joinPath(root, "edges", `${sourceId}.json`),
    content,
  );
}

export async function updateEdge(
  adapter: StorageAdapter,
  root: string,
  sourceId: string,
  targetId: string,
  type: string,
  updates: Partial<Pick<Edge, "label" | "routing" | "lineStyle" | "color" | "markerStart" | "markerEnd" | "properties">>,
): Promise<Edge> {
  const edges = await getEdges(adapter, root, sourceId);
  const idx = edges.findIndex(
    (e) => e.target === targetId && e.type === type,
  );
  if (idx === -1) {
    throw new NotFoundError(
      `Edge not found: ${sourceId} -> ${targetId} (${type})`,
    );
  }

  const updated = { ...edges[idx]!, ...updates };
  if (updated.label === "" || updated.label === undefined) {
    delete updated.label;
  }
  if (!updated.routing || updated.routing === "bezier") {
    delete updated.routing;
  }
  if (!updated.lineStyle || updated.lineStyle === "solid") {
    delete updated.lineStyle;
  }
  if (!updated.color) {
    delete updated.color;
  }
  if (!updated.markerStart || updated.markerStart === "none") {
    delete updated.markerStart;
  }
  if (!updated.markerEnd || updated.markerEnd === "arrowclosed") {
    delete updated.markerEnd;
  }
  edges[idx] = updated;

  const edgeFile: EdgeFile = { $source: sourceId, $edges: edges };
  const content = canonicalSerialize(
    edgeFile as unknown as Record<string, unknown>,
    "edge",
  );
  await adapter.ensureDir(adapter.joinPath(root, "edges"));
  await adapter.writeFile(
    adapter.joinPath(root, "edges", `${sourceId}.json`),
    content,
  );
  return updated;
}

export async function removeEdge(
  adapter: StorageAdapter,
  root: string,
  sourceId: string,
  targetId: string,
  type: string,
): Promise<void> {
  const edges = await getEdges(adapter, root, sourceId);
  const filtered = edges.filter(
    (e) => !(e.target === targetId && e.type === type),
  );

  const path = adapter.joinPath(root, "edges", `${sourceId}.json`);

  if (filtered.length === 0) {
    try {
      await adapter.deleteFile(path);
    } catch (e) {
      if (!(e instanceof NotFoundError)) throw e;
    }
    return;
  }

  const edgeFile: EdgeFile = { $source: sourceId, $edges: filtered };
  const content = canonicalSerialize(
    edgeFile as unknown as Record<string, unknown>,
    "edge",
  );
  await adapter.writeFile(path, content);
}

export async function reconnectEdge(
  adapter: StorageAdapter,
  root: string,
  oldSourceId: string,
  oldTargetId: string,
  type: string,
  newSourceId: string,
  newTargetId: string,
): Promise<void> {
  const oldEdges = await getEdges(adapter, root, oldSourceId);
  const found = oldEdges.find(
    (e) => e.target === oldTargetId && e.type === type,
  );
  if (!found) {
    throw new NotFoundError(
      `Edge not found: ${oldSourceId} -> ${oldTargetId} (${type})`,
    );
  }

  await removeEdge(adapter, root, oldSourceId, oldTargetId, type);

  const newEdge: Edge = { ...found, target: newTargetId };
  await addEdge(adapter, root, newSourceId, newEdge);
}
