import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { Project } from "@tenon/core";
import { MemoryStorageAdapter } from "../memory-adapter";
import { IndexedDBAdapter } from "../indexeddb-adapter";
import { exportToZip, importFromZip } from "../zip-utils";

describe("zip-utils", () => {
  let adapter: MemoryStorageAdapter;

  beforeEach(() => {
    adapter = new MemoryStorageAdapter();
  });

  async function createTestProject(a: MemoryStorageAdapter | IndexedDBAdapter, root = "") {
    const project = await Project.init(a, root, "Test Project");
    await project.addSchema({
      id: "item",
      label: "Item",
      pluralLabel: "Items",
      color: "#c0392b",
      icon: "box",
      exportable: true,
      fields: [
        { id: "name", type: "string", label: "Name", required: true },
        { id: "count", type: "number", label: "Count" },
      ],
    });
    await project.createRecord("item", { name: "Sword", count: 1 });
    await project.createRecord("item", { name: "Shield", count: 3 });
    await project.createView("Main Canvas", "canvas");
    return project;
  }

  describe("exportToZip / importFromZip round-trip", () => {
    it("round-trips a project with schemas, records, and views", async () => {
      await createTestProject(adapter);

      const blob = await exportToZip(adapter, "");

      const destAdapter = new MemoryStorageAdapter();
      await importFromZip(destAdapter, "", blob);

      const loaded = await Project.load(destAdapter, "");
      expect(loaded.manifest.name).toBe("Test Project");

      const schemas = await loaded.listSchemas();
      expect(schemas).toHaveLength(1);
      expect(schemas[0]!.id).toBe("item");

      const records = await loaded.listRecords("item");
      expect(records).toHaveLength(2);
      const names = records.map((r) => r.name).sort();
      expect(names).toEqual(["Shield", "Sword"]);

      const views = await loaded.listViews();
      expect(views).toHaveLength(1);
      expect(views[0]!.name).toBe("Main Canvas");
    });

    it("preserves binary assets byte-for-byte", async () => {
      await Project.init(adapter, "", "Asset Test");
      const binaryData = new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0x00, 0x42,
      ]);
      await adapter.writeBinaryFile("assets/test-img.png", binaryData);

      const blob = await exportToZip(adapter, "");

      const destAdapter = new MemoryStorageAdapter();
      await importFromZip(destAdapter, "", blob);

      const restored = await destAdapter.readBinaryFile("assets/test-img.png");
      expect(restored).toEqual(binaryData);
    });

    it("preserves edges", async () => {
      await createTestProject(adapter);
      const project = await Project.load(adapter, "");
      const records = await project.listRecords("item");
      const [r1, r2] = records;
      await project.addEdge(r1!.$id, { target: r2!.$id, type: "related" });

      const blob = await exportToZip(adapter, "");

      const destAdapter = new MemoryStorageAdapter();
      await importFromZip(destAdapter, "", blob);

      const loaded = await Project.load(destAdapter, "");
      const edges = await loaded.getEdges(r1!.$id);
      expect(edges).toHaveLength(1);
      expect(edges[0]!.target).toBe(r2!.$id);
      expect(edges[0]!.type).toBe("related");
    });

    it("preserves settings.json", async () => {
      await Project.init(adapter, "", "Settings Test");
      await adapter.writeFile(
        "settings.json",
        '{\n  "canvas": {\n    "defaultNodeWidth": 200\n  }\n}\n',
      );

      const blob = await exportToZip(adapter, "");

      const destAdapter = new MemoryStorageAdapter();
      await importFromZip(destAdapter, "", blob);

      const settings = await destAdapter.readFile("settings.json");
      expect(settings).toContain('"defaultNodeWidth": 200');
    });
  });

  describe("cross-adapter round-trip", () => {
    let idbCounter = 0;

    it("exports from Memory, imports into IndexedDB, loads successfully", async () => {
      await createTestProject(adapter);
      const blob = await exportToZip(adapter, "");

      const idbAdapter = new IndexedDBAdapter(`zip-test-${idbCounter++}`);
      await importFromZip(idbAdapter, "", blob);

      const loaded = await Project.load(idbAdapter, "");
      expect(loaded.manifest.name).toBe("Test Project");

      const schemas = await loaded.listSchemas();
      expect(schemas).toHaveLength(1);

      const records = await loaded.listRecords("item");
      expect(records).toHaveLength(2);
    });

    it("exports from IndexedDB, imports into Memory", async () => {
      const idbAdapter = new IndexedDBAdapter(`zip-test-${idbCounter++}`);
      await createTestProject(idbAdapter);
      const blob = await exportToZip(idbAdapter, "");

      const memAdapter = new MemoryStorageAdapter();
      await importFromZip(memAdapter, "", blob);

      const loaded = await Project.load(memAdapter, "");
      expect(loaded.manifest.name).toBe("Test Project");

      const records = await loaded.listRecords("item");
      expect(records).toHaveLength(2);
    });
  });

  describe("importFromZip with clearAll", () => {
    let idbCounter = 100;

    it("clearAll + import replaces existing project", async () => {
      const idbAdapter = new IndexedDBAdapter(`zip-clear-${idbCounter++}`);
      await Project.init(idbAdapter, "", "Old Project");

      await createTestProject(adapter);
      const blob = await exportToZip(adapter, "");

      await idbAdapter.clearAll();
      await importFromZip(idbAdapter, "", blob);

      const loaded = await Project.load(idbAdapter, "");
      expect(loaded.manifest.name).toBe("Test Project");
    });
  });
});
