import { NotFoundError, type StorageAdapter } from "@tenon/core";

type InvokeFn = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

function isFileNotFound(e: unknown): boolean {
  const msg = typeof e === "string" ? e : e instanceof Error ? e.message : "";
  return /no such file or directory/i.test(msg);
}

export class TauriStorageAdapter implements StorageAdapter {
  constructor(private readonly invoke: InvokeFn) {}

  async readFile(path: string): Promise<string> {
    try {
      return await this.invoke<string>("read_file", { path });
    } catch (e) {
      if (isFileNotFound(e)) throw new NotFoundError(`File not found: ${path}`);
      throw e;
    }
  }

  async writeFile(path: string, content: string): Promise<void> {
    await this.invoke("atomic_write", { path, contents: content });
  }

  async readBinaryFile(path: string): Promise<Uint8Array> {
    try {
      const arr = await this.invoke<number[]>("read_binary_file", { path });
      return new Uint8Array(arr);
    } catch (e) {
      if (isFileNotFound(e)) throw new NotFoundError(`File not found: ${path}`);
      throw e;
    }
  }

  async writeBinaryFile(path: string, content: Uint8Array): Promise<void> {
    await this.invoke("atomic_write_binary", { path, contents: Array.from(content) });
  }

  async deleteFile(path: string): Promise<void> {
    try {
      await this.invoke("delete_file", { path });
    } catch (e) {
      if (isFileNotFound(e)) throw new NotFoundError(`File not found: ${path}`);
      throw e;
    }
  }

  async fileExists(path: string): Promise<boolean> {
    return this.invoke<boolean>("file_exists", { path });
  }

  async listFiles(dirPath: string): Promise<string[]> {
    try {
      return await this.invoke<string[]>("list_dir", { path: dirPath });
    } catch {
      return [];
    }
  }

  async listDirs(dirPath: string): Promise<string[]> {
    try {
      return await this.invoke<string[]>("list_dirs", { path: dirPath });
    } catch {
      return [];
    }
  }

  async ensureDir(dirPath: string): Promise<void> {
    await this.invoke("ensure_dir", { path: dirPath });
  }

  joinPath(...segments: string[]): string {
    return segments.join("/");
  }
}
