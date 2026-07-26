import { describe, it, expect, beforeEach } from "vitest";
import { MemoryStorageAdapter } from "@tenon/adapters";
import { Project } from "../project";
import { IMAGE_SCHEMA_ID } from "../types";

describe("Image node", () => {
  let adapter: MemoryStorageAdapter;
  let project: Project;

  beforeEach(async () => {
    adapter = new MemoryStorageAdapter();
    project = await Project.init(adapter, "myproject", "Test");
  });

  describe("importAsset", () => {
    it("writes binary file to assets/ dir and returns relative path", async () => {
      const data = new Uint8Array([137, 80, 78, 71]); // PNG magic bytes
      const path = await project.importAsset(data, "photo.png");
      expect(path).toMatch(/^assets\/[A-Z0-9]+\.png$/);

      const fullPath = adapter.joinPath("myproject", path);
      const readBack = await adapter.readBinaryFile(fullPath);
      expect(readBack).toEqual(data);
    });

    it("preserves extension case-insensitively", async () => {
      const data = new Uint8Array([0xff, 0xd8]);
      const path = await project.importAsset(data, "Photo.JPG");
      expect(path).toMatch(/\.jpg$/);
    });

    it("handles files with no extension", async () => {
      const data = new Uint8Array([1, 2, 3]);
      const path = await project.importAsset(data, "noext");
      expect(path).toMatch(/^assets\/[A-Z0-9]+$/);
    });
  });

  describe("deleteAsset", () => {
    it("removes asset file", async () => {
      const data = new Uint8Array([1, 2, 3]);
      const path = await project.importAsset(data, "test.png");
      await project.deleteAsset(path);

      const fullPath = adapter.joinPath("myproject", path);
      await expect(adapter.readBinaryFile(fullPath)).rejects.toThrow();
    });

    it("does not throw if asset already gone", async () => {
      await expect(project.deleteAsset("assets/nonexistent.png")).resolves.not.toThrow();
    });
  });

  describe("image records", () => {
    it("creates image record with correct fields", async () => {
      const assetPath = await project.importAsset(new Uint8Array([1]), "img.png");
      const record = await project.createRecord(IMAGE_SCHEMA_ID, {
        asset: assetPath,
        caption: null,
        width: 800,
        height: 600,
      });

      expect(record.$type).toBe(IMAGE_SCHEMA_ID);
      expect(record.asset).toBe(assetPath);
      expect(record.width).toBe(800);
      expect(record.height).toBe(600);
      expect(record.caption).toBeNull();
    });

    it("round-trips through save and load", async () => {
      const assetPath = await project.importAsset(new Uint8Array([1, 2]), "test.jpg");
      const record = await project.createRecord(IMAGE_SCHEMA_ID, {
        asset: assetPath,
        caption: "A test image",
        width: 1920,
        height: 1080,
      });

      const loaded = await Project.load(adapter, "myproject");
      const records = await loaded.listRecords(IMAGE_SCHEMA_ID);
      expect(records).toHaveLength(1);
      expect(records[0]!.$id).toBe(record.$id);
      expect(records[0]!.asset).toBe(assetPath);
      expect(records[0]!.caption).toBe("A test image");
      expect(records[0]!.width).toBe(1920);
      expect(records[0]!.height).toBe(1080);
    });

    it("stores relative path, not absolute", async () => {
      const assetPath = await project.importAsset(new Uint8Array([1]), "x.png");
      expect(assetPath).not.toContain("myproject");
      expect(assetPath.startsWith("assets/")).toBe(true);
    });
  });
});
