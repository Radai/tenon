import { describe, it, expect, beforeEach } from "vitest";
import { NotFoundError } from "@tenon/core";
import { MemoryStorageAdapter } from "../memory-adapter";

describe("MemoryStorageAdapter", () => {
  let adapter: MemoryStorageAdapter;

  beforeEach(() => {
    adapter = new MemoryStorageAdapter();
  });

  describe("readFile / writeFile", () => {
    it("round-trips content", async () => {
      await adapter.writeFile("test.json", '{"a":1}');
      expect(await adapter.readFile("test.json")).toBe('{"a":1}');
    });

    it("throws NotFoundError for missing file", async () => {
      await expect(adapter.readFile("nope.json")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });

    it("overwrites existing file", async () => {
      await adapter.writeFile("f.json", "v1");
      await adapter.writeFile("f.json", "v2");
      expect(await adapter.readFile("f.json")).toBe("v2");
    });
  });

  describe("deleteFile", () => {
    it("removes file", async () => {
      await adapter.writeFile("f.json", "data");
      await adapter.deleteFile("f.json");
      expect(await adapter.fileExists("f.json")).toBe(false);
    });

    it("throws NotFoundError for missing file", async () => {
      await expect(adapter.deleteFile("nope.json")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });

  describe("fileExists", () => {
    it("returns true for existing file", async () => {
      await adapter.writeFile("f.json", "data");
      expect(await adapter.fileExists("f.json")).toBe(true);
    });

    it("returns false for missing file", async () => {
      expect(await adapter.fileExists("nope.json")).toBe(false);
    });
  });

  describe("listFiles", () => {
    it("returns sorted filenames in directory", async () => {
      await adapter.writeFile("dir/b.json", "b");
      await adapter.writeFile("dir/a.json", "a");
      await adapter.writeFile("dir/c.json", "c");
      expect(await adapter.listFiles("dir")).toEqual([
        "a.json",
        "b.json",
        "c.json",
      ]);
    });

    it("excludes files in subdirectories", async () => {
      await adapter.writeFile("dir/file.json", "f");
      await adapter.writeFile("dir/sub/nested.json", "n");
      expect(await adapter.listFiles("dir")).toEqual(["file.json"]);
    });

    it("returns empty for nonexistent directory", async () => {
      expect(await adapter.listFiles("nope")).toEqual([]);
    });
  });

  describe("listDirs", () => {
    it("returns sorted subdirectory names", async () => {
      await adapter.writeFile("root/beta/f.json", "b");
      await adapter.writeFile("root/alpha/f.json", "a");
      expect(await adapter.listDirs("root")).toEqual(["alpha", "beta"]);
    });

    it("returns empty when no subdirectories", async () => {
      await adapter.writeFile("root/file.json", "f");
      expect(await adapter.listDirs("root")).toEqual([]);
    });
  });

  describe("joinPath", () => {
    it("joins segments with /", () => {
      expect(adapter.joinPath("a", "b", "c")).toBe("a/b/c");
    });

    it("strips leading/trailing slashes", () => {
      expect(adapter.joinPath("/a/", "/b/", "c")).toBe("a/b/c");
    });

    it("skips empty segments", () => {
      expect(adapter.joinPath("a", "", "b")).toBe("a/b");
    });
  });

  describe("ensureDir", () => {
    it("does not throw", async () => {
      await expect(adapter.ensureDir("any/path")).resolves.toBeUndefined();
    });
  });
});
