import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Project, canonicalSerialize } from "@tenon/core";
import { NodeFsAdapter } from "@tenon/adapters";
import { parseArgs } from "../parse-args";

describe("parseArgs", () => {
  it("parses command and positionals", () => {
    const result = parseArgs(["node", "cli", "init", "mydir"]);
    expect(result.command).toBe("init");
    expect(result.positionals).toEqual(["mydir"]);
  });

  it("parses --flag value", () => {
    const result = parseArgs(["node", "cli", "init", "--name", "My Project"]);
    expect(result.flags["name"]).toBe("My Project");
  });

  it("parses --flag=value", () => {
    const result = parseArgs(["node", "cli", "init", "--name=My Project"]);
    expect(result.flags["name"]).toBe("My Project");
  });

  it("collects repeated flags into array", () => {
    const result = parseArgs([
      "node",
      "cli",
      "create",
      "enemy",
      "--set",
      "name=Goblin",
      "--set",
      "hp=50",
    ]);
    expect(result.flags["set"]).toEqual(["name=Goblin", "hp=50"]);
  });

  it("returns empty command when none given", () => {
    const result = parseArgs(["node", "cli"]);
    expect(result.command).toBe("");
  });
});

describe("CLI integration via direct imports", () => {
  let tmpDir: string;
  let adapter: NodeFsAdapter;

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), "tenon-cli-test-"));
    adapter = new NodeFsAdapter();
  });

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true });
  });

  it("init creates project on disk", async () => {
    const dir = join(tmpDir, "myproject");
    const project = await Project.init(adapter, dir, "Test RPG");

    expect(project.manifest.name).toBe("Test RPG");
    expect(project.manifest.formatVersion).toBe(1);

    const loaded = await Project.load(adapter, dir);
    expect(loaded.manifest.name).toBe("Test RPG");
  });

  it("full lifecycle: init → add-schema → create → get → list → validate", async () => {
    const dir = join(tmpDir, "lifecycle");
    const project = await Project.init(adapter, dir, "Lifecycle Test");

    // add-schema
    const schemaData = {
      id: "enemy",
      label: "Enemy",
      pluralLabel: "Enemies",
      color: "#c0392b",
      icon: "skull",
      exportable: true,
      fields: [
        { id: "name", type: "string" as const, label: "Name", required: true },
        {
          id: "hp",
          type: "number" as const,
          label: "HP",
          required: true,
          integer: true,
          min: 0,
        },
        { id: "tags", type: "tags" as const, label: "Tags" },
      ],
    };
    await project.addSchema(schemaData);

    // create
    const record = await project.createRecord("enemy", {
      name: "Goblin",
      hp: 50,
      tags: ["melee", "weak"],
    });
    expect(record.name).toBe("Goblin");
    expect(record.hp).toBe(50);
    expect(record.tags).toEqual(["melee", "weak"]);

    // get
    const fetched = await project.getRecord("enemy", record.$id);
    expect(fetched.$id).toBe(record.$id);
    expect(fetched.name).toBe("Goblin");

    // canonical output
    const schema = await project.getSchema("enemy");
    const output = canonicalSerialize(
      fetched as Record<string, unknown>,
      "record",
      schema,
    );
    expect(output).toContain('"name": "Goblin"');
    expect(output).toContain('"hp": 50');
    expect(output.endsWith("\n")).toBe(true);

    // list
    const records = await project.listRecords("enemy");
    expect(records).toHaveLength(1);

    // validate
    const issues = await project.validate();
    expect(issues).toEqual([]);

    // reload from disk
    const reloaded = await Project.load(adapter, dir);
    const reloadedRecords = await reloaded.listRecords("enemy");
    expect(reloadedRecords).toHaveLength(1);
    expect(reloadedRecords[0]!.name).toBe("Goblin");
  });

  it("validate detects corrupted record on disk", async () => {
    const dir = join(tmpDir, "corrupt");
    const project = await Project.init(adapter, dir, "Corrupt Test");

    await project.addSchema({
      id: "enemy",
      label: "Enemy",
      pluralLabel: "Enemies",
      color: "#c0392b",
      icon: "skull",
      exportable: true,
      fields: [
        { id: "name", type: "string", label: "Name", required: true },
        { id: "hp", type: "number", label: "HP", required: true, integer: true, min: 0 },
      ],
    });

    const record = await project.createRecord("enemy", {
      name: "Orc",
      hp: 100,
    });

    // Corrupt the record: set hp to negative (violates min: 0)
    const corruptPath = join(dir, "objects", "enemy", `${record.$id}.json`);
    const corrupt = JSON.parse(await adapter.readFile(corruptPath));
    corrupt.hp = -5;
    await writeFile(corruptPath, JSON.stringify(corrupt, null, 2) + "\n");

    const reloaded = await Project.load(adapter, dir);
    const issues = await reloaded.validate();
    expect(issues.some((i) => i.code === "NUMBER_BELOW_MIN")).toBe(true);
  });
});
