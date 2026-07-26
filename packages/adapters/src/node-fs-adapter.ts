import { readFile, unlink, stat, readdir, mkdir, open, rename } from "node:fs/promises";
import { join } from "node:path";
import { NotFoundError } from "@tenon/core";
import type { StorageAdapter } from "@tenon/core";

export class NodeFsAdapter implements StorageAdapter {
  async readFile(path: string): Promise<string> {
    try {
      return await readFile(path, "utf-8");
    } catch (e: unknown) {
      if (isEnoent(e)) {
        throw new NotFoundError(`File not found: ${path}`);
      }
      throw e;
    }
  }

  async writeFile(path: string, content: string): Promise<void> {
    const dir = join(path, "..");
    await mkdir(dir, { recursive: true });

    const tmpPath = path + ".tmp";
    const fd = await open(tmpPath, "w");
    try {
      await fd.writeFile(content, "utf-8");
      await fd.sync();
    } finally {
      await fd.close();
    }
    await rename(tmpPath, path);
  }

  async readBinaryFile(path: string): Promise<Uint8Array> {
    try {
      const buf = await readFile(path);
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    } catch (e: unknown) {
      if (isEnoent(e)) {
        throw new NotFoundError(`File not found: ${path}`);
      }
      throw e;
    }
  }

  async writeBinaryFile(path: string, content: Uint8Array): Promise<void> {
    const dir = join(path, "..");
    await mkdir(dir, { recursive: true });

    const tmpPath = path + ".tmp";
    const fd = await open(tmpPath, "w");
    try {
      await fd.writeFile(content);
      await fd.sync();
    } finally {
      await fd.close();
    }
    await rename(tmpPath, path);
  }

  async deleteFile(path: string): Promise<void> {
    try {
      await unlink(path);
    } catch (e: unknown) {
      if (isEnoent(e)) {
        throw new NotFoundError(`File not found: ${path}`);
      }
      throw e;
    }
  }

  async fileExists(path: string): Promise<boolean> {
    try {
      await stat(path);
      return true;
    } catch {
      return false;
    }
  }

  async listFiles(dirPath: string): Promise<string[]> {
    try {
      const entries = await readdir(dirPath, { withFileTypes: true });
      return entries
        .filter((e) => e.isFile())
        .map((e) => e.name)
        .sort();
    } catch (e: unknown) {
      if (isEnoent(e)) return [];
      throw e;
    }
  }

  async listDirs(dirPath: string): Promise<string[]> {
    try {
      const entries = await readdir(dirPath, { withFileTypes: true });
      return entries
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort();
    } catch (e: unknown) {
      if (isEnoent(e)) return [];
      throw e;
    }
  }

  async ensureDir(dirPath: string): Promise<void> {
    await mkdir(dirPath, { recursive: true });
  }

  joinPath(...segments: string[]): string {
    return join(...segments);
  }
}

function isEnoent(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "ENOENT";
}
