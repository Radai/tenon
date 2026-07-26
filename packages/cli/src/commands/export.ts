import { resolve } from "node:path";
import { writeFileSync } from "node:fs";
import { Project, recordsToJson, recordsToCsv } from "@tenon/core";
import { NodeFsAdapter } from "@tenon/adapters";

export async function exportCommand(
  positionals: string[],
  flags: Record<string, string | string[]>,
): Promise<void> {
  const projectDir = resolve(
    typeof flags["project"] === "string" ? flags["project"] : ".",
  );
  const format = typeof flags["format"] === "string" ? flags["format"] : "json";
  const outputPath = typeof flags["output"] === "string" ? flags["output"] : null;

  if (format !== "json" && format !== "csv") {
    console.error(`Unknown format: ${format}. Use "json" or "csv".`);
    process.exit(1);
  }

  const adapter = new NodeFsAdapter();
  const project = await Project.load(adapter, projectDir);

  const schemas = await project.listSchemas();
  const typeFilter = positionals[0];
  const targetSchemas = typeFilter
    ? schemas.filter((s) => s.id === typeFilter)
    : schemas.filter((s) => s.exportable);

  if (typeFilter && targetSchemas.length === 0) {
    console.error(`Unknown type: ${typeFilter}`);
    process.exit(1);
  }

  if (targetSchemas.length === 0) {
    console.error("No exportable types found.");
    process.exit(1);
  }

  let output: string;

  if (format === "csv") {
    const parts: string[] = [];
    for (const schema of targetSchemas) {
      const records = await project.listRecords(schema.id);
      parts.push(recordsToCsv(records, schema));
    }
    output = parts.join("");
  } else {
    if (targetSchemas.length === 1) {
      const records = await project.listRecords(targetSchemas[0]!.id);
      output = recordsToJson(records, targetSchemas[0]!);
    } else {
      const result: Record<string, unknown> = {};
      for (const schema of targetSchemas) {
        const records = await project.listRecords(schema.id);
        result[schema.id] = JSON.parse(recordsToJson(records, schema));
      }
      output = JSON.stringify(result, null, 2);
    }
  }

  if (outputPath) {
    writeFileSync(resolve(outputPath), output, "utf-8");
    console.log(`Exported to ${outputPath}`);
  } else {
    process.stdout.write(output);
  }
}
