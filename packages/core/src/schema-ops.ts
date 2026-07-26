import type { StorageAdapter } from "./storage-adapter";
import type { SchemaDefinition } from "./types";
import { canonicalParse, canonicalSerialize } from "./canonical";
import { assertSchemaValid } from "./validate-schema";
import { NotFoundError } from "./errors";

export async function addSchema(
  adapter: StorageAdapter,
  root: string,
  schema: SchemaDefinition,
): Promise<void> {
  assertSchemaValid(schema);
  const content = canonicalSerialize(
    schema as unknown as Record<string, unknown>,
    "schema",
  );
  const path = adapter.joinPath(root, "schemas", `${schema.id}.json`);
  await adapter.writeFile(path, content);
}

export async function getSchema(
  adapter: StorageAdapter,
  root: string,
  id: string,
): Promise<SchemaDefinition> {
  const path = adapter.joinPath(root, "schemas", `${id}.json`);
  let content: string;
  try {
    content = await adapter.readFile(path);
  } catch (e) {
    if (e instanceof NotFoundError) {
      throw new NotFoundError(`Schema not found: ${id}`);
    }
    throw e;
  }
  const schema = canonicalParse(content);
  assertSchemaValid(schema, path);
  return schema as unknown as SchemaDefinition;
}

export async function updateSchema(
  adapter: StorageAdapter,
  root: string,
  schema: SchemaDefinition,
): Promise<void> {
  assertSchemaValid(schema);
  const path = adapter.joinPath(root, "schemas", `${schema.id}.json`);
  const exists = await adapter.fileExists(path);
  if (!exists) {
    throw new NotFoundError(`Schema not found: ${schema.id}`);
  }
  const content = canonicalSerialize(
    schema as unknown as Record<string, unknown>,
    "schema",
  );
  await adapter.writeFile(path, content);
}

export async function deleteSchema(
  adapter: StorageAdapter,
  root: string,
  id: string,
): Promise<void> {
  const schemaPath = adapter.joinPath(root, "schemas", `${id}.json`);
  const exists = await adapter.fileExists(schemaPath);
  if (!exists) {
    throw new NotFoundError(`Schema not found: ${id}`);
  }
  await adapter.deleteFile(schemaPath);

  const objectsDir = adapter.joinPath(root, "objects", id);
  const files = await adapter.listFiles(objectsDir);
  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    const recordId = file.slice(0, -5);
    await adapter.deleteFile(adapter.joinPath(objectsDir, file));
    const edgePath = adapter.joinPath(root, "edges", `${recordId}.json`);
    if (await adapter.fileExists(edgePath)) {
      await adapter.deleteFile(edgePath);
    }
  }
}

export async function listSchemas(
  adapter: StorageAdapter,
  root: string,
): Promise<SchemaDefinition[]> {
  const dir = adapter.joinPath(root, "schemas");
  const files = await adapter.listFiles(dir);
  const schemas: SchemaDefinition[] = [];
  for (const file of files) {
    if (file.endsWith(".json")) {
      const id = file.slice(0, -5);
      schemas.push(await getSchema(adapter, root, id));
    }
  }
  return schemas;
}
