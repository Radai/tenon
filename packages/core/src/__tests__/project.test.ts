import { describe, it, expect, beforeEach } from "vitest";
import { MemoryStorageAdapter } from "@tenon/adapters";
import { Project } from "../project";
import { NotFoundError, ProjectError } from "../errors";
import type { SchemaDefinition } from "../types";
import { SKETCH_SCHEMA_ID, SPACE_SCHEMA_ID, PAGE_SCHEMA_ID } from "../types";

const enemySchema: SchemaDefinition = {
  id: "enemy",
  label: "Enemy",
  pluralLabel: "Enemies",
  color: "#c0392b",
  icon: "skull",
  exportable: true,
  fields: [
    { id: "name", type: "string", label: "Name", required: true },
    { id: "hp", type: "number", label: "HP", required: true, integer: true, min: 0 },
    { id: "zone", type: "reference", label: "Zone", target: "zone" },
    { id: "tags", type: "tags", label: "Tags" },
  ],
};

const zoneSchema: SchemaDefinition = {
  id: "zone",
  label: "Zone",
  pluralLabel: "Zones",
  color: "#2980b9",
  icon: "map",
  exportable: true,
  fields: [
    { id: "name", type: "string", label: "Name", required: true },
  ],
};

describe("Project", () => {
  let adapter: MemoryStorageAdapter;

  beforeEach(() => {
    adapter = new MemoryStorageAdapter();
  });

  describe("init + load", () => {
    it("creates project structure and loads it back", async () => {
      const project = await Project.init(adapter, "myproject", "Test RPG");
      expect(project.manifest.name).toBe("Test RPG");
      expect(project.manifest.formatVersion).toBe(1);

      const loaded = await Project.load(adapter, "myproject");
      expect(loaded.manifest.name).toBe("Test RPG");
      expect(loaded.manifest.id).toBe(project.manifest.id);
    });

    it("rejects init on existing project", async () => {
      await Project.init(adapter, "myproject", "Test");
      await expect(Project.init(adapter, "myproject", "Test")).rejects.toBeInstanceOf(
        ProjectError,
      );
    });
  });

  describe("schema operations", () => {
    it("adds and retrieves schema", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await project.addSchema(enemySchema);

      const schema = await project.getSchema("enemy");
      expect(schema.id).toBe("enemy");
      expect(schema.fields).toHaveLength(4);
    });

    it("lists all schemas", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await project.addSchema(enemySchema);
      await project.addSchema(zoneSchema);

      const schemas = await project.listSchemas();
      expect(schemas).toHaveLength(2);
      expect(schemas.map((s) => s.id).sort()).toEqual(["enemy", "zone"]);
    });

    it("throws on missing schema", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await expect(project.getSchema("nope")).rejects.toBeInstanceOf(NotFoundError);
    });

    it("updates existing schema", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await project.addSchema(enemySchema);

      const updated = {
        ...enemySchema,
        label: "Monster",
        pluralLabel: "Monsters",
      };
      await project.updateSchema(updated);

      const schema = await project.getSchema("enemy");
      expect(schema.label).toBe("Monster");
      expect(schema.pluralLabel).toBe("Monsters");
    });

    it("throws when updating nonexistent schema", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await expect(project.updateSchema(enemySchema)).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });

    it("deletes schema and its records", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await project.addSchema(enemySchema);
      await project.createRecord("enemy", { name: "Goblin", hp: 50 });
      await project.createRecord("enemy", { name: "Orc", hp: 100 });

      await project.deleteSchema("enemy");

      await expect(project.getSchema("enemy")).rejects.toBeInstanceOf(
        NotFoundError,
      );
      const schemas = await project.listSchemas();
      expect(schemas).toHaveLength(0);
    });

    it("throws when deleting nonexistent schema", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await expect(project.deleteSchema("nope")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });

  describe("record operations", () => {
    let project: Project;

    beforeEach(async () => {
      project = await Project.init(adapter, "p", "Test");
      await project.addSchema(enemySchema);
      await project.addSchema(zoneSchema);
    });

    it("creates record with ULID and timestamps", async () => {
      const record = await project.createRecord("enemy", {
        name: "Goblin",
        hp: 50,
      });
      expect(record.$id).toHaveLength(26);
      expect(record.$type).toBe("enemy");
      expect(record.$createdAt).toBeTruthy();
      expect(record.name).toBe("Goblin");
      expect(record.hp).toBe(50);
    });

    it("fills missing optional fields with defaults", async () => {
      const record = await project.createRecord("enemy", {
        name: "Skeleton",
        hp: 30,
      });
      expect(record.zone).toBeNull();
      expect(record.tags).toEqual([]);
    });

    it("rejects invalid record data", async () => {
      await expect(
        project.createRecord("enemy", { name: "Bad", hp: -1 }),
      ).rejects.toThrow("Invalid record data");
    });

    it("reads back created record", async () => {
      const created = await project.createRecord("enemy", {
        name: "Orc",
        hp: 100,
      });
      const fetched = await project.getRecord("enemy", created.$id);
      expect(fetched.$id).toBe(created.$id);
      expect(fetched.name).toBe("Orc");
    });

    it("updates record and bumps updatedAt", async () => {
      const created = await project.createRecord("enemy", {
        name: "Orc",
        hp: 100,
      });
      const updated = await project.updateRecord("enemy", created.$id, {
        hp: 200,
      });
      expect(updated.hp).toBe(200);
      expect(updated.name).toBe("Orc");
      expect(updated.$createdAt).toBe(created.$createdAt);
    });

    it("deletes record", async () => {
      const record = await project.createRecord("enemy", {
        name: "Bat",
        hp: 10,
      });
      await project.deleteRecord("enemy", record.$id);
      await expect(
        project.getRecord("enemy", record.$id),
      ).rejects.toBeInstanceOf(NotFoundError);
    });

    it("lists records sorted by ID", async () => {
      await project.createRecord("enemy", { name: "B", hp: 2 });
      await project.createRecord("enemy", { name: "A", hp: 1 });
      const list = await project.listRecords("enemy");
      expect(list).toHaveLength(2);
      expect(list[0]!.$id < list[1]!.$id).toBe(true);
    });
  });

  describe("edge operations", () => {
    let project: Project;

    beforeEach(async () => {
      project = await Project.init(adapter, "p", "Test");
      await project.addSchema(enemySchema);
    });

    it("adds and retrieves edges", async () => {
      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      const r2 = await project.createRecord("enemy", { name: "B", hp: 2 });
      await project.addEdge(r1.$id, { target: r2.$id, type: "attacks" });

      const edges = await project.getEdges(r1.$id);
      expect(edges).toHaveLength(1);
      expect(edges[0]!.target).toBe(r2.$id);
      expect(edges[0]!.type).toBe("attacks");
    });

    it("returns empty edges for record with no edges", async () => {
      const r = await project.createRecord("enemy", { name: "A", hp: 1 });
      expect(await project.getEdges(r.$id)).toEqual([]);
    });

    it("removes edge", async () => {
      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      const r2 = await project.createRecord("enemy", { name: "B", hp: 2 });
      await project.addEdge(r1.$id, { target: r2.$id, type: "attacks" });
      await project.removeEdge(r1.$id, r2.$id, "attacks");

      expect(await project.getEdges(r1.$id)).toEqual([]);
    });

    it("updates edge label", async () => {
      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      const r2 = await project.createRecord("enemy", { name: "B", hp: 2 });
      await project.addEdge(r1.$id, { target: r2.$id, type: "attacks" });

      const updated = await project.updateEdge(r1.$id, r2.$id, "attacks", { label: "flanks" });
      expect(updated.label).toBe("flanks");

      const edges = await project.getEdges(r1.$id);
      expect(edges[0]!.label).toBe("flanks");
    });

    it("clears edge label when set to empty string", async () => {
      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      const r2 = await project.createRecord("enemy", { name: "B", hp: 2 });
      await project.addEdge(r1.$id, { target: r2.$id, type: "attacks", label: "flanks" });

      const updated = await project.updateEdge(r1.$id, r2.$id, "attacks", { label: "" });
      expect(updated.label).toBeUndefined();
    });

    it("updates edge color", async () => {
      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      const r2 = await project.createRecord("enemy", { name: "B", hp: 2 });
      await project.addEdge(r1.$id, { target: r2.$id, type: "attacks" });

      const updated = await project.updateEdge(r1.$id, r2.$id, "attacks", { color: "#ef4444" });
      expect(updated.color).toBe("#ef4444");

      const edges = await project.getEdges(r1.$id);
      expect(edges[0]!.color).toBe("#ef4444");
    });

    it("clears edge color when set to empty string", async () => {
      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      const r2 = await project.createRecord("enemy", { name: "B", hp: 2 });
      await project.addEdge(r1.$id, { target: r2.$id, type: "attacks", color: "#ef4444" });

      const updated = await project.updateEdge(r1.$id, r2.$id, "attacks", { color: "" });
      expect(updated.color).toBeUndefined();
    });

    it("throws when updating nonexistent edge", async () => {
      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      await expect(
        project.updateEdge(r1.$id, "nonexistent", "attacks", { label: "x" }),
      ).rejects.toThrow(NotFoundError);
    });

    it("reconnects edge to new target", async () => {
      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      const r2 = await project.createRecord("enemy", { name: "B", hp: 2 });
      const r3 = await project.createRecord("enemy", { name: "C", hp: 3 });
      await project.addEdge(r1.$id, { target: r2.$id, type: "attacks", label: "flanks" });

      await project.reconnectEdge(r1.$id, r2.$id, "attacks", r1.$id, r3.$id);

      const edges = await project.getEdges(r1.$id);
      expect(edges).toHaveLength(1);
      expect(edges[0]!.target).toBe(r3.$id);
      expect(edges[0]!.label).toBe("flanks");
    });

    it("reconnects edge to new source", async () => {
      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      const r2 = await project.createRecord("enemy", { name: "B", hp: 2 });
      const r3 = await project.createRecord("enemy", { name: "C", hp: 3 });
      await project.addEdge(r1.$id, { target: r2.$id, type: "attacks" });

      await project.reconnectEdge(r1.$id, r2.$id, "attacks", r3.$id, r2.$id);

      expect(await project.getEdges(r1.$id)).toEqual([]);
      const edges = await project.getEdges(r3.$id);
      expect(edges).toHaveLength(1);
      expect(edges[0]!.target).toBe(r2.$id);
    });

    it("deleting record removes its edge file", async () => {
      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      const r2 = await project.createRecord("enemy", { name: "B", hp: 2 });
      await project.addEdge(r1.$id, { target: r2.$id, type: "attacks" });
      await project.deleteRecord("enemy", r1.$id);

      expect(await project.getEdges(r1.$id)).toEqual([]);
    });
  });

  describe("validate", () => {
    it("returns no issues for valid project", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await project.addSchema(enemySchema);
      await project.addSchema(zoneSchema);

      const zone = await project.createRecord("zone", { name: "Forest" });
      await project.createRecord("enemy", {
        name: "Wolf",
        hp: 80,
        zone: zone.$id,
      });

      const issues = await project.validate();
      expect(issues).toEqual([]);
    });

    it("detects dangling reference", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await project.addSchema(enemySchema);
      await project.addSchema(zoneSchema);

      const enemy = await project.createRecord("enemy", { name: "Wolf", hp: 80 });
      // Manually write a record with a fake zone reference
      await project.updateRecord("enemy", enemy.$id, {
        zone: "01JXKA3B2C4D5E6F7G8H9J0KMN",
      });

      const issues = await project.validate();
      expect(issues.some((i) => i.code === "DANGLING_REFERENCE")).toBe(true);
    });

    it("detects dangling edge target", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await project.addSchema(enemySchema);

      const r1 = await project.createRecord("enemy", { name: "A", hp: 1 });
      await project.addEdge(r1.$id, {
        target: "01JXKA3B2C4D5E6F7G8H9J0KMN",
        type: "fake",
      });

      const issues = await project.validate();
      expect(issues.some((i) => i.code === "DANGLING_EDGE_TARGET")).toBe(true);
    });

    it("detects orphaned edge file", async () => {
      const project = await Project.init(adapter, "p", "Test");
      await project.addSchema(enemySchema);

      // Write an edge file for a nonexistent record
      await adapter.writeFile(
        "p/edges/01JXKA3B2C4D5E6F7G8H9J0KMN.json",
        '{"$source":"01JXKA3B2C4D5E6F7G8H9J0KMN","$edges":[]}\n',
      );

      const issues = await project.validate();
      expect(issues.some((i) => i.code === "ORPHANED_EDGE_FILE")).toBe(true);
    });
  });

  describe("full lifecycle round-trip", () => {
    it("init → schema → record → edge → validate → reload", async () => {
      const project = await Project.init(adapter, "p", "My Game");
      await project.addSchema(enemySchema);
      await project.addSchema(zoneSchema);

      const zone = await project.createRecord("zone", { name: "Dungeon" });
      const enemy = await project.createRecord("enemy", {
        name: "Dragon",
        hp: 999,
        zone: zone.$id,
        tags: ["boss", "fire"],
      });

      await project.addEdge(enemy.$id, {
        target: zone.$id,
        type: "spawnsIn",
        label: "Spawns In",
      });

      const issues = await project.validate();
      expect(issues).toEqual([]);

      // Reload from storage
      const reloaded = await Project.load(adapter, "p");
      expect(reloaded.manifest.name).toBe("My Game");

      const schemas = await reloaded.listSchemas();
      expect(schemas).toHaveLength(2);

      const enemies = await reloaded.listRecords("enemy");
      expect(enemies).toHaveLength(1);
      expect(enemies[0]!.name).toBe("Dragon");

      const edges = await reloaded.getEdges(enemy.$id);
      expect(edges).toHaveLength(1);
      expect(edges[0]!.type).toBe("spawnsIn");
    });
  });

  describe("Sketch Nodes", () => {
    let project: Project;
    let adapter: MemoryStorageAdapter;

    beforeEach(async () => {
      adapter = new MemoryStorageAdapter();
      project = await Project.init(adapter, "/test", "Test Project");
    });

    it("sketch schema available on init", async () => {
      const schema = await project.getSchema(SKETCH_SCHEMA_ID);
      expect(schema.id).toBe("__sketch");
      expect(schema.fields).toHaveLength(4);
    });

    it("sketch schema available on load", async () => {
      const loaded = await Project.load(adapter, "/test");
      const schema = await loaded.getSchema(SKETCH_SCHEMA_ID);
      expect(schema.id).toBe("__sketch");
    });

    it("listSchemas excludes sketch", async () => {
      await project.addSchema(enemySchema);
      const schemas = await project.listSchemas();
      expect(schemas.every((s) => s.id !== SKETCH_SCHEMA_ID)).toBe(true);
    });

    it("listAllTypeIds includes sketch", async () => {
      await project.addSchema(enemySchema);
      const ids = project.listAllTypeIds();
      expect(ids).toContain(SKETCH_SCHEMA_ID);
      expect(ids).toContain("enemy");
    });

    it("creates sketch record", async () => {
      const record = await project.createRecord(SKETCH_SCHEMA_ID, {
        name: "My idea",
        color: "#ef4444",
      });
      expect(record.$type).toBe(SKETCH_SCHEMA_ID);
      expect(record.name).toBe("My idea");
      expect(record.color).toBe("#ef4444");
    });

    it("sketch record round-trips", async () => {
      const created = await project.createRecord(SKETCH_SCHEMA_ID, {
        name: "Round trip",
        color: "#3b82f6",
      });
      const loaded = await Project.load(adapter, "/test");
      const fetched = await loaded.getRecord(SKETCH_SCHEMA_ID, created.$id);
      expect(fetched.name).toBe("Round trip");
      expect(fetched.color).toBe("#3b82f6");
    });

    it("updates sketch record", async () => {
      const record = await project.createRecord(SKETCH_SCHEMA_ID, {
        name: "Old name",
        color: "#ef4444",
      });
      const updated = await project.updateRecord(SKETCH_SCHEMA_ID, record.$id, {
        name: "New name",
      });
      expect(updated.name).toBe("New name");
      expect(updated.color).toBe("#ef4444");
    });

    it("deletes sketch record", async () => {
      const record = await project.createRecord(SKETCH_SCHEMA_ID, {
        name: "Doomed",
        color: "#ef4444",
      });
      await project.deleteRecord(SKETCH_SCHEMA_ID, record.$id);
      await expect(
        project.getRecord(SKETCH_SCHEMA_ID, record.$id),
      ).rejects.toThrow(NotFoundError);
    });

    it("sketch defaults name and color to null", async () => {
      const record = await project.createRecord(SKETCH_SCHEMA_ID, {});
      expect(record.name).toBeNull();
      expect(record.color).toBeNull();
    });
  });

  describe("convertRecord", () => {
    let project: Project;
    let adapter: MemoryStorageAdapter;

    beforeEach(async () => {
      adapter = new MemoryStorageAdapter();
      project = await Project.init(adapter, "/test", "Test Project");
      await project.addSchema(enemySchema);
      await project.addSchema(zoneSchema);
    });

    it("converts sketch to typed record", async () => {
      const sketch = await project.createRecord(SKETCH_SCHEMA_ID, {
        name: "Dragon",
        color: "#ef4444",
      });
      const converted = await project.convertRecord(
        SKETCH_SCHEMA_ID, "enemy", sketch.$id,
      );
      expect(converted.$id).toBe(sketch.$id);
      expect(converted.$type).toBe("enemy");
      expect(converted.name).toBe("Dragon");
      expect(converted.hp).toBeNull();
      expect(converted.zone).toBeNull();
      expect(converted.tags).toEqual([]);
    });

    it("old file removed after convert", async () => {
      const sketch = await project.createRecord(SKETCH_SCHEMA_ID, {
        name: "Gone",
        color: "#000",
      });
      await project.convertRecord(SKETCH_SCHEMA_ID, "zone", sketch.$id);
      await expect(
        project.getRecord(SKETCH_SCHEMA_ID, sketch.$id),
      ).rejects.toThrow(NotFoundError);
    });

    it("converted record readable under new type", async () => {
      const sketch = await project.createRecord(SKETCH_SCHEMA_ID, {
        name: "Forest",
        color: "#22c55e",
      });
      await project.convertRecord(SKETCH_SCHEMA_ID, "zone", sketch.$id);
      const fetched = await project.getRecord("zone", sketch.$id);
      expect(fetched.name).toBe("Forest");
      expect(fetched.$type).toBe("zone");
    });

    it("preserves edges after convert", async () => {
      const s1 = await project.createRecord(SKETCH_SCHEMA_ID, { name: "A", color: "#000" });
      const s2 = await project.createRecord(SKETCH_SCHEMA_ID, { name: "B", color: "#000" });
      await project.addEdge(s1.$id, { target: s2.$id, type: "related" });

      await project.convertRecord(SKETCH_SCHEMA_ID, "enemy", s1.$id);
      const edges = await project.getEdges(s1.$id);
      expect(edges).toHaveLength(1);
      expect(edges[0]!.target).toBe(s2.$id);
    });

    it("converts between typed records", async () => {
      const enemy = await project.createRecord("enemy", {
        name: "Goblin", hp: 50,
      });
      const converted = await project.convertRecord("enemy", "zone", enemy.$id);
      expect(converted.$type).toBe("zone");
      expect(converted.name).toBe("Goblin");
    });

    it("preserves edges on type-to-type convert", async () => {
      const enemy = await project.createRecord("enemy", { name: "Orc", hp: 30 });
      const zone = await project.createRecord("zone", { name: "Swamp" });
      await project.addEdge(enemy.$id, { target: zone.$id, type: "related" });

      await project.convertRecord("enemy", "zone", enemy.$id);
      const edges = await project.getEdges(enemy.$id);
      expect(edges).toHaveLength(1);
      expect(edges[0]!.target).toBe(zone.$id);
    });

    it("carries matching fields on type-to-type convert", async () => {
      const zone = await project.createRecord("zone", { name: "Castle" });
      const converted = await project.convertRecord("zone", "enemy", zone.$id);
      expect(converted.$type).toBe("enemy");
      expect(converted.name).toBe("Castle");
      expect(converted.hp).toBeNull();
    });
  });

  describe("Space Nodes", () => {
    let project: Project;
    let adapter: MemoryStorageAdapter;

    beforeEach(async () => {
      adapter = new MemoryStorageAdapter();
      project = await Project.init(adapter, "/test", "Test Project");
      await project.addSchema(enemySchema);
    });

    it("space schema available on init", async () => {
      const schema = await project.getSchema(SPACE_SCHEMA_ID);
      expect(schema.id).toBe("__space");
      expect(schema.label).toBe("Space");
    });

    it("space schema available on load", async () => {
      const loaded = await Project.load(adapter, "/test");
      const schema = await loaded.getSchema(SPACE_SCHEMA_ID);
      expect(schema.id).toBe("__space");
    });

    it("listAllTypeIds includes space", async () => {
      const ids = project.listAllTypeIds();
      expect(ids).toContain(SPACE_SCHEMA_ID);
    });

    it("creates space record", async () => {
      const space = await project.createRecord(SPACE_SCHEMA_ID, {
        name: "Sprint 1",
        color: "#8b5cf6",
      });
      expect(space.$type).toBe(SPACE_SCHEMA_ID);
      expect(space.name).toBe("Sprint 1");
    });

    it("creates record inside space", async () => {
      const space = await project.createRecord(SPACE_SCHEMA_ID, {
        name: "My Space",
      });
      const record = await project.createRecord("enemy", {
        name: "Goblin",
        hp: 50,
      }, space.$id);

      expect(record.$space).toBe(space.$id);
    });

    it("record without space has no $space key", async () => {
      const record = await project.createRecord("enemy", {
        name: "Goblin",
        hp: 50,
      });
      expect(record.$space).toBeUndefined();
    });

    it("listSpaceChildren returns only children of specified space", async () => {
      const space = await project.createRecord(SPACE_SCHEMA_ID, {
        name: "Space A",
      });
      await project.createRecord("enemy", { name: "Inside", hp: 10 }, space.$id);
      await project.createRecord("enemy", { name: "Outside", hp: 20 });

      const children = await project.listSpaceChildren(space.$id);
      expect(children).toHaveLength(1);
      expect(children[0]!.name).toBe("Inside");
    });

    it("listSpaceChildren with null returns root-level records", async () => {
      const space = await project.createRecord(SPACE_SCHEMA_ID, {
        name: "Space A",
      });
      await project.createRecord("enemy", { name: "Inside", hp: 10 }, space.$id);
      await project.createRecord("enemy", { name: "Root", hp: 20 });

      const rootChildren = await project.listSpaceChildren(null);
      const names = rootChildren.map((r) => r.name);
      expect(names).toContain("Root");
      expect(names).toContain("Space A");
      expect(names).not.toContain("Inside");
    });

    it("moveRecord changes space assignment", async () => {
      const space = await project.createRecord(SPACE_SCHEMA_ID, {
        name: "Target Space",
      });
      const record = await project.createRecord("enemy", {
        name: "Traveler",
        hp: 10,
      });
      expect(record.$space).toBeUndefined();

      const moved = await project.moveRecord("enemy", record.$id, space.$id);
      expect(moved.$space).toBe(space.$id);

      const fetched = await project.getRecord("enemy", record.$id);
      expect(fetched.$space).toBe(space.$id);
    });

    it("moveRecord to null removes space assignment", async () => {
      const space = await project.createRecord(SPACE_SCHEMA_ID, {
        name: "Source Space",
      });
      const record = await project.createRecord("enemy", {
        name: "Escaper",
        hp: 10,
      }, space.$id);
      expect(record.$space).toBe(space.$id);

      const moved = await project.moveRecord("enemy", record.$id, null);
      expect(moved.$space).toBeUndefined();

      const fetched = await project.getRecord("enemy", record.$id);
      expect(fetched.$space).toBeUndefined();
    });

    it("space record round-trips through reload", async () => {
      const space = await project.createRecord(SPACE_SCHEMA_ID, {
        name: "Persistent Space",
        color: "#ef4444",
      });
      const record = await project.createRecord(SKETCH_SCHEMA_ID, {
        name: "Child Node",
        color: "#3b82f6",
      }, space.$id);

      const loaded = await Project.load(adapter, "/test");
      const fetchedSpace = await loaded.getRecord(SPACE_SCHEMA_ID, space.$id);
      expect(fetchedSpace.name).toBe("Persistent Space");

      const fetchedChild = await loaded.getRecord(SKETCH_SCHEMA_ID, record.$id);
      expect(fetchedChild.$space).toBe(space.$id);
    });

    it("nested spaces work", async () => {
      const outer = await project.createRecord(SPACE_SCHEMA_ID, {
        name: "Outer",
      });
      const inner = await project.createRecord(SPACE_SCHEMA_ID, {
        name: "Inner",
      }, outer.$id);
      await project.createRecord("enemy", {
        name: "Deep",
        hp: 1,
      }, inner.$id);

      const outerChildren = await project.listSpaceChildren(outer.$id);
      expect(outerChildren).toHaveLength(1);
      expect(outerChildren[0]!.name).toBe("Inner");

      const innerChildren = await project.listSpaceChildren(inner.$id);
      expect(innerChildren).toHaveLength(1);
      expect(innerChildren[0]!.name).toBe("Deep");
    });

    it("$space omitted from serialized JSON when not set", async () => {
      const record = await project.createRecord("enemy", {
        name: "NoSpace",
        hp: 1,
      });
      const path = `/test/objects/enemy/${record.$id}.json`;
      const raw = await adapter.readFile(path);
      expect(raw).not.toContain('"$space"');
    });

    it("updateRecord preserves $space", async () => {
      const space = await project.createRecord(SPACE_SCHEMA_ID, { name: "B" });
      const record = await project.createRecord("enemy", {
        name: "Goblin",
        hp: 10,
      }, space.$id);

      const updated = await project.updateRecord("enemy", record.$id, { name: "Orc" });
      expect(updated.$space).toBe(space.$id);
      expect(updated.name).toBe("Orc");
    });

    it("convertRecord preserves $space", async () => {
      const space = await project.createRecord(SPACE_SCHEMA_ID, { name: "B" });
      const sketch = await project.createRecord(SKETCH_SCHEMA_ID, {
        name: "Thing",
        color: "#000",
      }, space.$id);

      const converted = await project.convertRecord(SKETCH_SCHEMA_ID, "enemy", sketch.$id);
      expect(converted.$space).toBe(space.$id);
      expect(converted.$type).toBe("enemy");
    });

    it("$space present in serialized JSON when set", async () => {
      const space = await project.createRecord(SPACE_SCHEMA_ID, {
        name: "Space",
      });
      const record = await project.createRecord("enemy", {
        name: "InSpace",
        hp: 1,
      }, space.$id);
      const path = `/test/objects/enemy/${record.$id}.json`;
      const raw = await adapter.readFile(path);
      expect(raw).toContain(`"$space": "${space.$id}"`);
    });

    it("createSpace creates record + view", async () => {
      const { space, view } = await project.createSpace("Sprint 1");
      expect(space.$type).toBe(SPACE_SCHEMA_ID);
      expect(space.name).toBe("Sprint 1");
      expect(view.spaceId).toBe(space.$id);
      expect(view.viewType).toBe("canvas");
      expect(view.name).toBe("Sprint 1");
    });

    it("createSpace inside another space", async () => {
      const { space: outer } = await project.createSpace("Outer");
      const { space: inner } = await project.createSpace("Inner", outer.$id);
      expect(inner.$space).toBe(outer.$id);
    });

    it("deleteSpace moves children to parent", async () => {
      const { space } = await project.createSpace("Doomed");
      const record = await project.createRecord("enemy", {
        name: "Survivor",
        hp: 10,
      }, space.$id);

      await project.deleteSpace(space.$id);

      const fetched = await project.getRecord("enemy", record.$id);
      expect(fetched.$space).toBeUndefined();
    });

    it("deleteSpace removes space's view", async () => {
      const { space, view } = await project.createSpace("Doomed");
      await project.deleteSpace(space.$id);

      await expect(project.getView(view.$id)).rejects.toThrow();
    });

    it("deleteSpace removes space record", async () => {
      const { space } = await project.createSpace("Doomed");
      await project.deleteSpace(space.$id);

      await expect(
        project.getRecord(SPACE_SCHEMA_ID, space.$id),
      ).rejects.toThrow();
    });

    it("deleteSpace cascades nested spaces", async () => {
      const { space: outer } = await project.createSpace("Outer");
      const { space: inner, view: innerView } = await project.createSpace("Inner", outer.$id);
      const deep = await project.createRecord("enemy", {
        name: "Deep",
        hp: 1,
      }, inner.$id);

      await project.deleteSpace(outer.$id);

      await expect(project.getRecord(SPACE_SCHEMA_ID, inner.$id)).rejects.toThrow();
      await expect(project.getView(innerView.$id)).rejects.toThrow();
      // Deep record promoted to root (outer's parent = null)
      const fetched = await project.getRecord("enemy", deep.$id);
      expect(fetched.$space).toBeUndefined();
    });

    it("moveRecord between spaces", async () => {
      const { space: spaceA } = await project.createSpace("Space A");
      const { space: spaceB } = await project.createSpace("Space B");
      const record = await project.createRecord("enemy", {
        name: "Nomad",
        hp: 5,
      }, spaceA.$id);

      expect(record.$space).toBe(spaceA.$id);

      const moved = await project.moveRecord("enemy", record.$id, spaceB.$id);
      expect(moved.$space).toBe(spaceB.$id);

      const childrenA = await project.listSpaceChildren(spaceA.$id);
      expect(childrenA).toHaveLength(0);

      const childrenB = await project.listSpaceChildren(spaceB.$id);
      expect(childrenB).toHaveLength(1);
      expect(childrenB[0]!.$id).toBe(record.$id);
    });

    it("moveRecord preserves edges", async () => {
      const { space } = await project.createSpace("Target");
      const a = await project.createRecord("enemy", { name: "A", hp: 1 });
      const b = await project.createRecord("enemy", { name: "B", hp: 1 });
      await project.addEdge(a.$id, { target: b.$id, type: "related" });

      await project.moveRecord("enemy", a.$id, space.$id);

      const edges = await project.getEdges(a.$id);
      expect(edges).toHaveLength(1);
      expect(edges[0]!.target).toBe(b.$id);
    });

    it("listSpaceChildren counts match for rollup", async () => {
      const { space } = await project.createSpace("Container");
      await project.createRecord(SKETCH_SCHEMA_ID, { name: "S1", color: "#000" }, space.$id);
      await project.createRecord(SKETCH_SCHEMA_ID, { name: "S2", color: "#000" }, space.$id);
      await project.createRecord("enemy", { name: "E1", hp: 1 }, space.$id);

      const children = await project.listSpaceChildren(space.$id);
      expect(children).toHaveLength(3);

      const byType = new Map<string, number>();
      for (const c of children) {
        byType.set(c.$type, (byType.get(c.$type) ?? 0) + 1);
      }
      expect(byType.get(SKETCH_SCHEMA_ID)).toBe(2);
      expect(byType.get("enemy")).toBe(1);
    });

    it("nested space rollup only counts direct children", async () => {
      const { space: outer } = await project.createSpace("Outer");
      const { space: inner } = await project.createSpace("Inner", outer.$id);
      await project.createRecord("enemy", { name: "Deep", hp: 1 }, inner.$id);
      await project.createRecord("enemy", { name: "Shallow", hp: 1 }, outer.$id);

      const outerChildren = await project.listSpaceChildren(outer.$id);
      expect(outerChildren).toHaveLength(2); // inner space + shallow enemy

      const innerChildren = await project.listSpaceChildren(inner.$id);
      expect(innerChildren).toHaveLength(1); // only deep enemy
    });
  });

  describe("Page Nodes", () => {
    let project: Project;

    beforeEach(async () => {
      project = await Project.init(adapter, "/test", "Test");
      await project.addSchema(enemySchema);
    });

    it("page schema available via getSchema", async () => {
      const schema = await project.getSchema(PAGE_SCHEMA_ID);
      expect(schema.id).toBe("__page");
      expect(schema.label).toBe("Page");
      expect(schema.fields).toHaveLength(2);
      expect(schema.fields[0]!.id).toBe("name");
      expect(schema.fields[1]!.id).toBe("body");
    });

    it("listAllTypeIds includes __page", async () => {
      const types = await project.listAllTypeIds();
      expect(types).toContain(PAGE_SCHEMA_ID);
    });

    it("creates page record with name and body", async () => {
      const page = await project.createRecord(PAGE_SCHEMA_ID, {
        name: "Design Notes",
        body: "Some **bold** text",
      });
      expect(page.$type).toBe(PAGE_SCHEMA_ID);
      expect(page.name).toBe("Design Notes");
      expect(page.body).toBe("Some **bold** text");
    });

    it("updates page record", async () => {
      const page = await project.createRecord(PAGE_SCHEMA_ID, {
        name: "Draft",
        body: null,
      });
      const updated = await project.updateRecord(PAGE_SCHEMA_ID, page.$id, {
        name: "Final",
        body: "Content here",
      });
      expect(updated.name).toBe("Final");
      expect(updated.body).toBe("Content here");
    });

    it("page appears in root listSpaceChildren", async () => {
      await project.createRecord(PAGE_SCHEMA_ID, { name: "Root Page", body: null });
      const children = await project.listSpaceChildren(null);
      const pages = children.filter((r) => r.$type === PAGE_SCHEMA_ID);
      expect(pages).toHaveLength(1);
      expect(pages[0]!.name).toBe("Root Page");
    });

    it("page appears in space listSpaceChildren when nested", async () => {
      const { space } = await project.createSpace("My Space");
      await project.createRecord(PAGE_SCHEMA_ID, { name: "Nested Page", body: null }, space.$id);
      const children = await project.listSpaceChildren(space.$id);
      const pages = children.filter((r) => r.$type === PAGE_SCHEMA_ID);
      expect(pages).toHaveLength(1);
      expect(pages[0]!.name).toBe("Nested Page");
    });

    it("page not exportable", async () => {
      const schema = await project.getSchema(PAGE_SCHEMA_ID);
      expect(schema.exportable).toBe(false);
    });
  });
});
