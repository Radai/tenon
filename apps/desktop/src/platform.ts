import { openUrl } from "@tauri-apps/plugin-opener";
import { open, save } from "@tauri-apps/plugin-dialog";
import { fetch as tauriFetch } from "@tauri-apps/plugin-http";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import type { PlatformCapabilities, PickedFile } from "@tenon/ui";

export const tauriPlatform: PlatformCapabilities = {
  openUrl(url: string) {
    openUrl(url);
  },

  async pickFile(options) {
    const selected = await open({
      title: "Choose a file",
      filters: options.accept === "image/*"
        ? [{ name: "Images", extensions: ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"] }]
        : options.accept === ".zip"
          ? [{ name: "Zip", extensions: ["zip"] }]
          : [],
      multiple: false,
    });
    if (!selected) return null;
    const filePath = typeof selected === "string" ? selected : selected;
    const rawData = await invoke<number[]>("read_binary_file", { path: filePath }).then(
      (arr) => new Uint8Array(arr),
    );
    const name = filePath.split("/").pop() ?? "file";
    return { name, data: rawData };
  },

  async saveFile(data, defaultName) {
    const path = await save({
      title: "Save file",
      defaultPath: defaultName,
    });
    if (!path) return;
    if (typeof data === "string") {
      await invoke("atomic_write", { path, content: data });
    } else {
      const text = await data.text();
      await invoke("atomic_write", { path, content: text });
    }
  },

  fetchCorsless(url: string, init?: RequestInit) {
    return tauriFetch(url, init);
  },

  async readBinaryFile(path: string) {
    const arr = await invoke<number[]>("read_binary_file", { path });
    return new Uint8Array(arr);
  },

  onFileDrop(callback) {
    const webview = getCurrentWebview();
    const unlisten = webview.onDragDropEvent((event) => {
      if (event.payload.type === "drop") {
        const paths = event.payload.paths;
        Promise.all(
          paths.map(async (p) => {
            const data = await invoke<number[]>("read_binary_file", { path: p }).then(
              (arr) => new Uint8Array(arr),
            );
            const name = p.split("/").pop() ?? "file";
            return { name, data } as PickedFile;
          }),
        ).then(callback);
      }
    });
    return () => { unlisten.then((fn) => fn()); };
  },
};
