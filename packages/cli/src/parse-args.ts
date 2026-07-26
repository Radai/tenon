export interface ParsedArgs {
  command: string;
  positionals: string[];
  flags: Record<string, string | string[]>;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const args = argv.slice(2);
  let command = "";
  const positionals: string[] = [];
  const flags: Record<string, string | string[]> = {};

  let i = 0;

  if (args.length > 0 && args[0] && !args[0].startsWith("-")) {
    command = args[0];
    i = 1;
  }

  while (i < args.length) {
    const arg = args[i]!;

    if (arg.startsWith("--")) {
      const eqIndex = arg.indexOf("=");
      let key: string;
      let value: string;

      if (eqIndex !== -1) {
        key = arg.slice(2, eqIndex);
        value = arg.slice(eqIndex + 1);
      } else {
        key = arg.slice(2);
        i++;
        value = i < args.length ? args[i]! : "";
      }

      const existing = flags[key];
      if (existing !== undefined) {
        if (Array.isArray(existing)) {
          existing.push(value);
        } else {
          flags[key] = [existing, value];
        }
      } else {
        flags[key] = value;
      }
    } else {
      positionals.push(arg);
    }

    i++;
  }

  return { command, positionals, flags };
}
