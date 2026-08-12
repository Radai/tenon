import type { PlatformCapabilities, PickedFile } from "@tenon/ui";

export const browserPlatform: PlatformCapabilities = {
  openUrl(url: string) {
    window.open(url, "_blank", "noopener");
  },

  async pickFile(options) {
    return new Promise<PickedFile | null>((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      if (options.accept) input.accept = options.accept;
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) { resolve(null); return; }
        const buffer = await file.arrayBuffer();
        resolve({ name: file.name, data: new Uint8Array(buffer) });
      };
      input.oncancel = () => resolve(null);
      input.click();
    });
  },

  async saveFile(data, defaultName) {
    const blob = typeof data === "string" ? new Blob([data], { type: "text/plain" }) : data;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = defaultName;
    a.click();
    URL.revokeObjectURL(url);
  },

  fetchCorsless(url: string, init?: RequestInit) {
    return fetch(url, init);
  },
};
