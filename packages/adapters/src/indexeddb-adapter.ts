import type { StorageAdapter } from "@tenon/core";
import { NotFoundError } from "@tenon/core";

interface FileEntry {
  path: string;
  type: "text" | "binary";
  content: string | Uint8Array;
}

export class IndexedDBAdapter implements StorageAdapter {
  private dbReady: Promise<IDBDatabase>;

  constructor(dbName = "tenon-project") {
    this.dbReady = this.openDB(dbName);
  }

  private openDB(name: string): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("files", { keyPath: "path" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private async store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    const db = await this.dbReady;
    return db.transaction("files", mode).objectStore("files");
  }

  private async get(path: string): Promise<FileEntry | undefined> {
    const store = await this.store("readonly");
    return new Promise((resolve, reject) => {
      const req = store.get(path);
      req.onsuccess = () => resolve(req.result as FileEntry | undefined);
      req.onerror = () => reject(req.error);
    });
  }

  async readFile(path: string): Promise<string> {
    const normalized = this.normalize(path);
    const entry = await this.get(normalized);
    if (!entry || entry.type !== "text") {
      throw new NotFoundError(`File not found: ${path}`);
    }
    return entry.content as string;
  }

  async writeFile(path: string, content: string): Promise<void> {
    const normalized = this.normalize(path);
    const store = await this.store("readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put({ path: normalized, type: "text", content } satisfies FileEntry);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async readBinaryFile(path: string): Promise<Uint8Array> {
    const normalized = this.normalize(path);
    const entry = await this.get(normalized);
    if (!entry || entry.type !== "binary") {
      throw new NotFoundError(`File not found: ${path}`);
    }
    return entry.content as Uint8Array;
  }

  async writeBinaryFile(path: string, content: Uint8Array): Promise<void> {
    const normalized = this.normalize(path);
    const store = await this.store("readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put({ path: normalized, type: "binary", content } satisfies FileEntry);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async deleteFile(path: string): Promise<void> {
    const normalized = this.normalize(path);
    const entry = await this.get(normalized);
    if (!entry) {
      throw new NotFoundError(`File not found: ${path}`);
    }
    const store = await this.store("readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(normalized);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async fileExists(path: string): Promise<boolean> {
    const normalized = this.normalize(path);
    const entry = await this.get(normalized);
    return entry !== undefined;
  }

  async listFiles(dirPath: string): Promise<string[]> {
    const dir = this.normalize(dirPath);
    const prefix = dir === "" ? "" : dir + "/";
    const entries = await this.scanKeys(prefix);
    const results: string[] = [];
    for (const key of entries) {
      const rest = key.slice(prefix.length);
      if (rest && !rest.includes("/")) {
        results.push(rest);
      }
    }
    return results.sort();
  }

  async listDirs(dirPath: string): Promise<string[]> {
    const dir = this.normalize(dirPath);
    const prefix = dir === "" ? "" : dir + "/";
    const entries = await this.scanKeys(prefix);
    const dirs = new Set<string>();
    for (const key of entries) {
      const rest = key.slice(prefix.length);
      const slashIndex = rest.indexOf("/");
      if (slashIndex !== -1) {
        dirs.add(rest.slice(0, slashIndex));
      }
    }
    return [...dirs].sort();
  }

  async ensureDir(_dirPath: string): Promise<void> {
    // no-op — directories are implicit from file paths
  }

  joinPath(...segments: string[]): string {
    return segments
      .map((s) => s.replace(/^\/+|\/+$/g, ""))
      .filter(Boolean)
      .join("/");
  }

  async clearAll(): Promise<void> {
    const store = await this.store("readwrite");
    return new Promise((resolve, reject) => {
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  private normalize(path: string): string {
    return path.replace(/^\/+|\/+$/g, "").replace(/\/+/g, "/");
  }

  private async scanKeys(prefix: string): Promise<string[]> {
    const store = await this.store("readonly");
    return new Promise((resolve, reject) => {
      const keys: string[] = [];
      let range: IDBKeyRange | undefined;
      if (prefix) {
        range = IDBKeyRange.bound(prefix, prefix + "￿", false, false);
      }
      const req = store.openKeyCursor(range);
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          keys.push(cursor.key as string);
          cursor.continue();
        } else {
          resolve(keys);
        }
      };
      req.onerror = () => reject(req.error);
    });
  }
}
