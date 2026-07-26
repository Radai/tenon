import type { StorageAdapter } from "./storage-adapter";
import type { SchemaDefinition, TenonRecord, RecordData } from "./types";
import { canonicalParse, canonicalSerialize } from "./canonical";
import { RecordValidationError, NotFoundError } from "./errors";
import { validateRecord } from "./validate-record";
import { ulid } from "./ulid";

function fillDefaults(data: RecordData, schema: SchemaDefinition): RecordData {
  const filled: RecordData = {};
  for (const field of schema.fields) {
    const value = data[field.id];
    if (value === undefined || value === null) {
      filled[field.id] = field.type === "tags" ? [] : null;
    } else {
      filled[field.id] = value;
    }
  }
  return filled;
}

export async function createRecord(
  adapter: StorageAdapter,
  root: string,
  schema: SchemaDefinition,
  data: RecordData,
  spaceId?: string | null,
  explicitId?: string,
): Promise<TenonRecord> {
  const filled = fillDefaults(data, schema);

  const issues = validateRecord(filled, schema);
  if (issues.length > 0) {
    const msgs = issues.map((i) => `${i.path}: ${i.message}`).join("; ");
    throw new RecordValidationError(`Invalid record data: ${msgs}`);
  }

  const now = new Date().toISOString();
  const record: TenonRecord = {
    $id: explicitId ?? ulid(),
    $type: schema.id,
    ...(spaceId ? { $space: spaceId } : {}),
    $createdAt: now,
    $updatedAt: now,
    ...filled,
  };

  const content = canonicalSerialize(
    record as Record<string, unknown>,
    "record",
    schema,
  );
  const dir = adapter.joinPath(root, "objects", schema.id);
  await adapter.ensureDir(dir);
  await adapter.writeFile(adapter.joinPath(dir, `${record.$id}.json`), content);

  return record;
}

export async function getRecord(
  adapter: StorageAdapter,
  root: string,
  typeId: string,
  id: string,
): Promise<TenonRecord> {
  const path = adapter.joinPath(root, "objects", typeId, `${id}.json`);
  let content: string;
  try {
    content = await adapter.readFile(path);
  } catch (e) {
    if (e instanceof NotFoundError) {
      throw new NotFoundError(`Record not found: ${typeId}/${id}`);
    }
    throw e;
  }
  return canonicalParse(content) as TenonRecord;
}

export async function updateRecord(
  adapter: StorageAdapter,
  root: string,
  schema: SchemaDefinition,
  id: string,
  data: Partial<RecordData>,
): Promise<TenonRecord> {
  const existing = await getRecord(adapter, root, schema.id, id);

  const merged: RecordData = {};
  for (const field of schema.fields) {
    if (field.id in data) {
      merged[field.id] = data[field.id] === undefined
        ? (field.type === "tags" ? [] : null)
        : data[field.id];
    } else {
      merged[field.id] = existing[field.id];
    }
  }

  const issues = validateRecord(merged, schema);
  if (issues.length > 0) {
    const msgs = issues.map((i) => `${i.path}: ${i.message}`).join("; ");
    throw new RecordValidationError(`Invalid record data: ${msgs}`);
  }

  const updated: TenonRecord = {
    $id: existing.$id,
    $type: existing.$type,
    ...(existing.$template ? { $template: true } : {}),
    ...(existing.$space ? { $space: existing.$space } : {}),
    $createdAt: existing.$createdAt,
    $updatedAt: new Date().toISOString(),
    ...merged,
  };

  const content = canonicalSerialize(
    updated as Record<string, unknown>,
    "record",
    schema,
  );
  const path = adapter.joinPath(root, "objects", schema.id, `${id}.json`);
  await adapter.writeFile(path, content);

  return updated;
}

export async function deleteRecord(
  adapter: StorageAdapter,
  root: string,
  typeId: string,
  id: string,
): Promise<void> {
  const recordPath = adapter.joinPath(root, "objects", typeId, `${id}.json`);
  await adapter.deleteFile(recordPath);

  const edgePath = adapter.joinPath(root, "edges", `${id}.json`);
  if (await adapter.fileExists(edgePath)) {
    await adapter.deleteFile(edgePath);
  }
}

export async function convertRecord(
  adapter: StorageAdapter,
  root: string,
  sourceSchema: SchemaDefinition,
  targetSchema: SchemaDefinition,
  id: string,
): Promise<TenonRecord> {
  const existing = await getRecord(adapter, root, sourceSchema.id, id);

  const newData: RecordData = {};
  for (const field of targetSchema.fields) {
    if (field.id in existing && existing[field.id] !== undefined) {
      newData[field.id] = existing[field.id];
    } else {
      newData[field.id] = field.type === "tags" ? [] : null;
    }
  }

  const converted: TenonRecord = {
    $id: existing.$id,
    $type: targetSchema.id,
    ...(existing.$template ? { $template: true } : {}),
    ...(existing.$space ? { $space: existing.$space } : {}),
    $createdAt: existing.$createdAt,
    $updatedAt: new Date().toISOString(),
    ...newData,
  };

  const targetDir = adapter.joinPath(root, "objects", targetSchema.id);
  await adapter.ensureDir(targetDir);
  const content = canonicalSerialize(
    converted as Record<string, unknown>,
    "record",
    targetSchema,
  );
  await adapter.writeFile(adapter.joinPath(targetDir, `${id}.json`), content);

  const oldPath = adapter.joinPath(root, "objects", sourceSchema.id, `${id}.json`);
  await adapter.deleteFile(oldPath);

  return converted;
}

export async function listRecords(
  adapter: StorageAdapter,
  root: string,
  typeId: string,
): Promise<TenonRecord[]> {
  const dir = adapter.joinPath(root, "objects", typeId);
  let files: string[];
  try {
    files = await adapter.listFiles(dir);
  } catch {
    return [];
  }
  const records: TenonRecord[] = [];
  for (const file of files) {
    if (file.endsWith(".json")) {
      const id = file.slice(0, -5);
      records.push(await getRecord(adapter, root, typeId, id));
    }
  }
  return records.sort((a, b) => (a.$id < b.$id ? -1 : a.$id > b.$id ? 1 : 0));
}
