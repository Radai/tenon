import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { readFileSync } from "node:fs";
import { NotFoundError } from "@tenon/core";
import { NodeFsAdapter } from "../node-fs-adapter";

describe("NodeFsAdapter", () => {
  let adapter: NodeFsAdapter;
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), "tenon-test-"));
    adapter = new NodeFsAdapter();
  });

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true });
  });

  describe("readFile / writeFile", () => {
    it("round-trips content", async () => {
      const path = join(tmpDir, "test.json");
      await adapter.writeFile(path, '{"a":1}\n');
      expect(await adapter.readFile(path)).toBe('{"a":1}\n');
    });

    it("written file readable by fs.readFileSync", async () => {
      const path = join(tmpDir, "test.json");
      await adapter.writeFile(path, "hello");
      expect(readFileSync(path, "utf-8")).toBe("hello");
    });

    it("creates parent directories", async () => {
      const path = join(tmpDir, "a", "b", "test.json");
      await adapter.writeFile(path, "nested");
      expect(await adapter.readFile(path)).toBe("nested");
    });

    it("throws NotFoundError for missing file", async () => {
      await expect(
        adapter.readFile(join(tmpDir, "nope.json")),
      ).rejects.toBeInstanceOf(NotFoundError);
    });

    it("overwrites existing file", async () => {
      const path = join(tmpDir, "f.json");
      await adapter.writeFile(path, "v1");
      await adapter.writeFile(path, "v2");
      expect(await adapter.readFile(path)).toBe("v2");
    });

    it("no .tmp file remains after successful write", async () => {
      const path = join(tmpDir, "clean.json");
      await adapter.writeFile(path, "data");
      expect(await adapter.fileExists(path + ".tmp")).toBe(false);
    });
  });

  describe("deleteFile", () => {
    it("removes file", async () => {
      const path = join(tmpDir, "del.json");
      await adapter.writeFile(path, "x");
      await adapter.deleteFile(path);
      expect(await adapter.fileExists(path)).toBe(false);
    });

    it("throws NotFoundError for missing file", async () => {
      await expect(
        adapter.deleteFile(join(tmpDir, "nope")),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("fileExists", () => {
    it("returns true for existing file", async () => {
      const path = join(tmpDir, "exists.json");
      await adapter.writeFile(path, "x");
      expect(await adapter.fileExists(path)).toBe(true);
    });

    it("returns false for missing file", async () => {
      expect(await adapter.fileExists(join(tmpDir, "nope"))).toBe(false);
    });
  });

  describe("listFiles", () => {
    it("returns sorted filenames", async () => {
      await adapter.writeFile(join(tmpDir, "b.json"), "b");
      await adapter.writeFile(join(tmpDir, "a.json"), "a");
      const files = await adapter.listFiles(tmpDir);
      expect(files).toEqual(["a.json", "b.json"]);
    });

    it("excludes directories", async () => {
      await adapter.writeFile(join(tmpDir, "file.json"), "f");
      await adapter.ensureDir(join(tmpDir, "subdir"));
      // Write a file inside subdir so it exists
      await adapter.writeFile(join(tmpDir, "subdir", "nested.json"), "n");
      const files = await adapter.listFiles(tmpDir);
      expect(files).toEqual(["file.json"]);
    });

    it("returns empty for nonexistent directory", async () => {
      expect(await adapter.listFiles(join(tmpDir, "nope"))).toEqual([]);
    });
  });

  describe("listDirs", () => {
    it("returns sorted subdirectory names", async () => {
      await adapter.writeFile(join(tmpDir, "beta", "f.json"), "b");
      await adapter.writeFile(join(tmpDir, "alpha", "f.json"), "a");
      const dirs = await adapter.listDirs(tmpDir);
      expect(dirs).toEqual(["alpha", "beta"]);
    });
  });

  describe("ensureDir", () => {
    it("creates nested directories", async () => {
      await adapter.ensureDir(join(tmpDir, "a", "b", "c"));
      await adapter.writeFile(join(tmpDir, "a", "b", "c", "f.json"), "ok");
      expect(await adapter.readFile(join(tmpDir, "a", "b", "c", "f.json"))).toBe("ok");
    });

    it("is idempotent", async () => {
      const dir = join(tmpDir, "idem");
      await adapter.ensureDir(dir);
      await adapter.ensureDir(dir);
    });
  });

  describe("joinPath", () => {
    it("joins segments", () => {
      const result = adapter.joinPath("a", "b", "c");
      expect(result).toBe(join("a", "b", "c"));
    });
  });
});
