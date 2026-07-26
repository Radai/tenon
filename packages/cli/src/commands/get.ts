import { resolve } from "node:path";
import { Project, canonicalSerialize } from "@tenon/core";
import { NodeFsAdapter } from "@tenon/adapters";

export async function getCommand(
  positionals: string[],
  flags: Record<string, string | string[]>,
): Promise<void> {
  const typeId = positionals[0];
  const id = positionals[1];
  if (!typeId || !id) {
    console.error("Usage: tenon get <typeId> <id>");
    process.exit(1);
  }

  const projectDir = resolve(
    typeof flags["project"] === "string" ? flags["project"] : ".",
  );
  const adapter = new NodeFsAdapter();
  const project = await Project.load(adapter, projectDir);
  const schema = await project.getSchema(typeId);
  const record = await project.getRecord(typeId, id);

  const output = canonicalSerialize(
    record as Record<string, unknown>,
    "record",
    schema,
  );
  process.stdout.write(output);
}
