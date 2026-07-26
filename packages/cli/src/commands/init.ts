import { resolve, basename } from "node:path";
import { Project } from "@tenon/core";
import { NodeFsAdapter } from "@tenon/adapters";

export async function initCommand(
  positionals: string[],
  flags: Record<string, string | string[]>,
): Promise<void> {
  const dir = resolve(positionals[0] ?? ".");
  const name = typeof flags["name"] === "string" ? flags["name"] : basename(dir);

  const adapter = new NodeFsAdapter();
  const project = await Project.init(adapter, dir, name);
  console.log(`Created project "${project.manifest.name}" at ${dir}`);
}
