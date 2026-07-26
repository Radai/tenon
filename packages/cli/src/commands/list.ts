import { resolve } from "node:path";
import { Project } from "@tenon/core";
import { NodeFsAdapter } from "@tenon/adapters";

export async function listCommand(
  positionals: string[],
  flags: Record<string, string | string[]>,
): Promise<void> {
  const projectDir = resolve(
    typeof flags["project"] === "string" ? flags["project"] : ".",
  );
  const adapter = new NodeFsAdapter();
  const project = await Project.load(adapter, projectDir);

  const typeFilter = positionals[0];
  const schemas = await project.listSchemas();
  const targetSchemas = typeFilter
    ? schemas.filter((s) => s.id === typeFilter)
    : schemas;

  if (typeFilter && targetSchemas.length === 0) {
    console.error(`Unknown type: ${typeFilter}`);
    process.exit(1);
  }

  let total = 0;
  for (const schema of targetSchemas) {
    const records = await project.listRecords(schema.id);
    for (const record of records) {
      const firstStringField = schema.fields.find(
        (f) => f.type === "string" && record[f.id] !== null,
      );
      const label = firstStringField
        ? String(record[firstStringField.id])
        : "";
      console.log(`${record.$id}  ${record.$type}  ${label}`);
      total++;
    }
  }

  if (total === 0) {
    console.log("No records found.");
  }
}
