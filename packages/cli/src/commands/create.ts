import { resolve } from "node:path";
import { Project, canonicalSerialize } from "@tenon/core";
import { NodeFsAdapter } from "@tenon/adapters";

function parseValue(raw: string): unknown {
  if (raw === "null") return null;
  if (raw === "true") return true;
  if (raw === "false") return false;
  const num = Number(raw);
  if (!isNaN(num) && raw.trim() !== "") return num;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // not JSON, treat as string
  }
  return raw;
}

export async function createCommand(
  positionals: string[],
  flags: Record<string, string | string[]>,
): Promise<void> {
  const typeId = positionals[0];
  if (!typeId) {
    console.error("Usage: tenon create <typeId> [--set key=value ...]");
    process.exit(1);
  }

  const projectDir = resolve(
    typeof flags["project"] === "string" ? flags["project"] : ".",
  );
  const adapter = new NodeFsAdapter();
  const project = await Project.load(adapter, projectDir);
  const schema = await project.getSchema(typeId);

  const data: Record<string, unknown> = {};
  const setFlags = flags["set"];
  if (setFlags) {
    const entries = Array.isArray(setFlags) ? setFlags : [setFlags];
    for (const entry of entries) {
      const eqIndex = entry.indexOf("=");
      if (eqIndex === -1) {
        console.error(`Invalid --set format: ${entry} (expected key=value)`);
        process.exit(1);
      }
      const key = entry.slice(0, eqIndex);
      const rawValue = entry.slice(eqIndex + 1);
      data[key] = parseValue(rawValue);
    }
  }

  const record = await project.createRecord(typeId, data);
  const output = canonicalSerialize(
    record as Record<string, unknown>,
    "record",
    schema,
  );
  process.stdout.write(output);
}
