#!/usr/bin/env node

import { parseArgs } from "./parse-args";
import { initCommand } from "./commands/init";
import { addSchemaCommand } from "./commands/add-schema";
import { createCommand } from "./commands/create";
import { getCommand } from "./commands/get";
import { listCommand } from "./commands/list";
import { validateCommand } from "./commands/validate";
import { exportCommand } from "./commands/export";

const USAGE = `Usage: tenon <command> [options]

Commands:
  init [dir]                    Create a new Tenon project
  add-schema <file>             Add a schema from a JSON file
  create <type> [--set k=v]     Create a new record
  get <type> <id>               Print a record as JSON
  list [type]                   List records
  validate                      Validate project integrity
  export [type] [--format]      Export records as JSON or CSV

Options:
  --project <dir>    Project directory (default: .)
  --name <name>      Project name (init only)
  --set key=value    Set field values (create only, repeatable)
  --format json|csv  Export format (default: json)
  --output <file>    Write to file instead of stdout
`;

async function main(): Promise<void> {
  const { command, positionals, flags } = parseArgs(process.argv);

  try {
    switch (command) {
      case "init":
        await initCommand(positionals, flags);
        break;
      case "add-schema":
        await addSchemaCommand(positionals, flags);
        break;
      case "create":
        await createCommand(positionals, flags);
        break;
      case "get":
        await getCommand(positionals, flags);
        break;
      case "list":
        await listCommand(positionals, flags);
        break;
      case "validate":
        await validateCommand(positionals, flags);
        break;
      case "export":
        await exportCommand(positionals, flags);
        break;
      default:
        console.error(USAGE);
        process.exit(command ? 1 : 0);
    }
  } catch (error) {
    if (error instanceof Error) {
      console.error(`Error: ${error.message}`);
    } else {
      console.error("Unknown error");
    }
    process.exit(1);
  }
}

main();
