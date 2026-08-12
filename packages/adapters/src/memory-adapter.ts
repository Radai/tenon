import type { StorageAdapter } from "@tenon/core";
import { NotFoundError } from "@tenon/core";

export class MemoryStorageAdapter implements StorageAdapter {
  private files = new Map<string, string>();
  private binaryFiles = new Map<string, Uint8Array>();

  async readFile(path: string): Promise<string> {
    const normalized = this.normalize(path);
    const content = this.files.get(normalized);
    if (content === undefined) {
      throw new NotFoundError(`File not found: ${path}`);
    }
    return content;
  }

  async writeFile(path: string, content: string): Promise<void> {
    const normalized = this.normalize(path);
    this.files.set(normalized, content);
    this.ensureParentDirs(normalized);
  }

  async readBinaryFile(path: string): Promise<Uint8Array> {
    const normalized = this.normalize(path);
    const content = this.binaryFiles.get(normalized);
    if (content === undefined) {
      throw new NotFoundError(`File not found: ${path}`);
    }
    return content;
  }

  async writeBinaryFile(path: string, content: Uint8Array): Promise<void> {
    const normalized = this.normalize(path);
    this.binaryFiles.set(normalized, content);
  }

  async deleteFile(path: string): Promise<void> {
    const normalized = this.normalize(path);
    if (this.files.has(normalized)) {
      this.files.delete(normalized);
    } else if (this.binaryFiles.has(normalized)) {
      this.binaryFiles.delete(normalized);
    } else {
      throw new NotFoundError(`File not found: ${path}`);
    }
  }

  async fileExists(path: string): Promise<boolean> {
    const normalized = this.normalize(path);
    return this.files.has(normalized) || this.binaryFiles.has(normalized);
  }

  async listFiles(dirPath: string): Promise<string[]> {
    const dir = this.normalize(dirPath);
    const prefix = dir === "" ? "" : dir + "/";
    const results = new Set<string>();
    for (const keys of [this.files.keys(), this.binaryFiles.keys()]) {
      for (const key of keys) {
        if (prefix === "" || key.startsWith(prefix)) {
          const rest = key.slice(prefix.length);
          if (rest && !rest.includes("/")) {
            results.add(rest);
          }
        }
      }
    }
    return [...results].sort();
  }

  async listDirs(dirPath: string): Promise<string[]> {
    const dir = this.normalize(dirPath);
    const prefix = dir === "" ? "" : dir + "/";
    const dirs = new Set<string>();
    for (const keys of [this.files.keys(), this.binaryFiles.keys()]) {
      for (const key of keys) {
        if (prefix === "" || key.startsWith(prefix)) {
          const rest = key.slice(prefix.length);
          const slashIndex = rest.indexOf("/");
          if (slashIndex !== -1) {
            dirs.add(rest.slice(0, slashIndex));
          }
        }
      }
    }
    return [...dirs].sort();
  }

  async ensureDir(_dirPath: string): Promise<void> {
    // no-op for in-memory adapter
  }

  joinPath(...segments: string[]): string {
    return segments
      .map((s) => s.replace(/^\/+|\/+$/g, ""))
      .filter(Boolean)
      .join("/");
  }

  private normalize(path: string): string {
    return path.replace(/^\/+|\/+$/g, "").replace(/\/+/g, "/");
  }

  private ensureParentDirs(_path: string): void {
    // no-op — directory structure is implicit from file paths
  }
}
