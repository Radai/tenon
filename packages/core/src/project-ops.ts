import type { StorageAdapter } from "./storage-adapter";
import type { ProjectManifest } from "./types";
import { canonicalParse, canonicalSerialize } from "./canonical";
import { ProjectError } from "./errors";
import { ulid } from "./ulid";

const FORMAT_VERSION = 1;

export async function initProject(
  adapter: StorageAdapter,
  root: string,
  name: string,
): Promise<ProjectManifest> {
  const exists = await adapter.fileExists(adapter.joinPath(root, "project.json"));
  if (exists) {
    throw new ProjectError(`Project already exists at ${root}`);
  }

  const now = new Date().toISOString();
  const manifest: ProjectManifest = {
    name,
    formatVersion: FORMAT_VERSION,
    id: ulid(),
    createdAt: now,
    updatedAt: now,
  };

  const content = canonicalSerialize(
    manifest as unknown as Record<string, unknown>,
    "project",
  );
  await adapter.writeFile(adapter.joinPath(root, "project.json"), content);

  await adapter.ensureDir(adapter.joinPath(root, "schemas"));
  await adapter.ensureDir(adapter.joinPath(root, "objects"));
  await adapter.ensureDir(adapter.joinPath(root, "edges"));
  await adapter.ensureDir(adapter.joinPath(root, "views"));
  await adapter.ensureDir(adapter.joinPath(root, "assets"));

  return manifest;
}

export async function loadProject(
  adapter: StorageAdapter,
  root: string,
): Promise<ProjectManifest> {
  const path = adapter.joinPath(root, "project.json");
  const content = await adapter.readFile(path);
  const data = canonicalParse(content);

  if (data["formatVersion"] !== FORMAT_VERSION) {
    throw new ProjectError(
      `Unsupported format version: ${data["formatVersion"]} (expected ${FORMAT_VERSION})`,
    );
  }

  return data as unknown as ProjectManifest;
}
