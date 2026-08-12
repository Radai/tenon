import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { NotFoundError } from "@tenon/core";
import { IndexedDBAdapter } from "../indexeddb-adapter";

let dbCounter = 0;

describe("IndexedDBAdapter", () => {
  let adapter: IndexedDBAdapter;

  beforeEach(() => {
    adapter = new IndexedDBAdapter(`test-db-${dbCounter++}`);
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

  describe("readBinaryFile / writeBinaryFile", () => {
    it("round-trips binary content", async () => {
      const data = new Uint8Array([1, 2, 3, 255, 0]);
      await adapter.writeBinaryFile("img.png", data);
      const result = await adapter.readBinaryFile("img.png");
      expect(result).toEqual(data);
    });

    it("throws NotFoundError for missing binary file", async () => {
      await expect(adapter.readBinaryFile("nope.png")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });

    it("readFile throws on binary entry", async () => {
      await adapter.writeBinaryFile("img.png", new Uint8Array([1]));
      await expect(adapter.readFile("img.png")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });

    it("readBinaryFile throws on text entry", async () => {
      await adapter.writeFile("f.json", "text");
      await expect(adapter.readBinaryFile("f.json")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });

  describe("deleteFile", () => {
    it("removes text file", async () => {
      await adapter.writeFile("f.json", "data");
      await adapter.deleteFile("f.json");
      expect(await adapter.fileExists("f.json")).toBe(false);
    });

    it("removes binary file", async () => {
      await adapter.writeBinaryFile("img.png", new Uint8Array([1]));
      await adapter.deleteFile("img.png");
      expect(await adapter.fileExists("img.png")).toBe(false);
    });

    it("throws NotFoundError for missing file", async () => {
      await expect(adapter.deleteFile("nope.json")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });

  describe("fileExists", () => {
    it("returns true for existing text file", async () => {
      await adapter.writeFile("f.json", "data");
      expect(await adapter.fileExists("f.json")).toBe(true);
    });

    it("returns true for existing binary file", async () => {
      await adapter.writeBinaryFile("img.png", new Uint8Array([1]));
      expect(await adapter.fileExists("img.png")).toBe(true);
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

    it("lists both text and binary files", async () => {
      await adapter.writeFile("dir/a.json", "text");
      await adapter.writeBinaryFile("dir/b.png", new Uint8Array([1]));
      expect(await adapter.listFiles("dir")).toEqual(["a.json", "b.png"]);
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

    it("deduplicates subdirectories", async () => {
      await adapter.writeFile("root/sub/a.json", "a");
      await adapter.writeFile("root/sub/b.json", "b");
      expect(await adapter.listDirs("root")).toEqual(["sub"]);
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

  describe("clearAll", () => {
    it("removes all files", async () => {
      await adapter.writeFile("a.json", "a");
      await adapter.writeFile("b.json", "b");
      await adapter.writeBinaryFile("c.png", new Uint8Array([1]));
      await adapter.clearAll();
      expect(await adapter.fileExists("a.json")).toBe(false);
      expect(await adapter.fileExists("b.json")).toBe(false);
      expect(await adapter.fileExists("c.png")).toBe(false);
    });

    it("allows writing after clear", async () => {
      await adapter.writeFile("f.json", "v1");
      await adapter.clearAll();
      await adapter.writeFile("f.json", "v2");
      expect(await adapter.readFile("f.json")).toBe("v2");
    });
  });

  describe("path normalization", () => {
    it("strips leading slashes", async () => {
      await adapter.writeFile("/f.json", "data");
      expect(await adapter.readFile("f.json")).toBe("data");
    });

    it("strips trailing slashes", async () => {
      await adapter.writeFile("dir/f.json", "data");
      expect(await adapter.listFiles("dir/")).toEqual(["f.json"]);
    });

    it("collapses double slashes", async () => {
      await adapter.writeFile("dir//f.json", "data");
      expect(await adapter.readFile("dir/f.json")).toBe("data");
    });
  });
});
