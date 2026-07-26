import { fetch } from "@tauri-apps/plugin-http";

const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "ico"]);
const IMAGE_CONTENT_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml", "image/bmp", "image/x-icon"];

export function looksLikeImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const ext = parsed.pathname.split(".").pop()?.toLowerCase() ?? "";
    return IMAGE_EXTENSIONS.has(ext);
  } catch {
    return false;
  }
}

export async function downloadImage(url: string): Promise<{ data: Uint8Array; filename: string } | null> {
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { "User-Agent": "Tenon/1.0" },
      connectTimeout: 10000,
    });
    if (!response.ok) return null;

    const contentType = response.headers.get("content-type") ?? "";
    const isImage = IMAGE_CONTENT_TYPES.some((t) => contentType.includes(t));
    if (!isImage && !looksLikeImageUrl(url)) return null;

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) return null;

    const parsed = new URL(url);
    let filename = parsed.pathname.split("/").pop() ?? "image.png";
    if (!filename.includes(".")) {
      const extMap: Record<string, string> = {
        "image/png": ".png", "image/jpeg": ".jpg", "image/gif": ".gif",
        "image/webp": ".webp", "image/svg+xml": ".svg", "image/bmp": ".bmp",
      };
      const ext = extMap[contentType.split(";")[0]!] ?? ".png";
      filename = `image${ext}`;
    }

    return { data: new Uint8Array(buffer), filename };
  } catch (err) {
    console.error("downloadImage failed:", err);
    return null;
  }
}
