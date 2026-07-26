import { resolve } from "node:path";
import { Project } from "@tenon/core";
import { NodeFsAdapter } from "@tenon/adapters";

export async function validateCommand(
  _positionals: string[],
  flags: Record<string, string | string[]>,
): Promise<void> {
  const projectDir = resolve(
    typeof flags["project"] === "string" ? flags["project"] : ".",
  );
  const adapter = new NodeFsAdapter();
  const project = await Project.load(adapter, projectDir);

  const schemas = await project.listSchemas();
  let recordCount = 0;
  for (const schema of schemas) {
    const records = await project.listRecords(schema.id);
    recordCount += records.length;
  }

  const issues = await project.validate();

  if (issues.length === 0) {
    console.log(
      `Project valid. ${schemas.length} schemas, ${recordCount} records.`,
    );
  } else {
    for (const issue of issues) {
      console.log(`[${issue.severity}] ${issue.path}: ${issue.message}`);
    }
    process.exit(1);
  }
}
