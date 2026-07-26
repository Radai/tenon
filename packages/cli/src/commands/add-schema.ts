import { resolve } from "node:path";
import { Project } from "@tenon/core";
import { NodeFsAdapter } from "@tenon/adapters";
import { readFile } from "node:fs/promises";

export async function addSchemaCommand(
  positionals: string[],
  flags: Record<string, string | string[]>,
): Promise<void> {
  const file = positionals[0];
  if (!file) {
    console.error("Usage: tenon add-schema <file>");
    process.exit(1);
  }

  const projectDir = resolve(
    typeof flags["project"] === "string" ? flags["project"] : ".",
  );
  const adapter = new NodeFsAdapter();
  const project = await Project.load(adapter, projectDir);

  const content = await readFile(resolve(file), "utf-8");
  const schema = JSON.parse(content);
  await project.addSchema(schema);
  console.log(`Added schema "${schema.id}" (${schema.fields.length} fields)`);
}
