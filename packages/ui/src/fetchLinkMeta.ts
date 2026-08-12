export interface LinkMeta {
  title: string | null;
  favicon: string | null;
}

export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export async function fetchLinkMeta(url: string, fetchFn: FetchFn): Promise<LinkMeta> {
  const result: LinkMeta = { title: null, favicon: null };
  try {
    const response = await fetchFn(url, {
      method: "GET",
      headers: { "User-Agent": "Tenon/1.0" },
    });
    if (!response.ok) return result;

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) return result;

    const html = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    const titleEl = doc.querySelector("title");
    const ogTitle = doc.querySelector('meta[property="og:title"]');
    result.title = ogTitle?.getAttribute("content") ?? titleEl?.textContent ?? null;

    const iconLink = doc.querySelector('link[rel="icon"], link[rel="shortcut icon"]');
    let faviconHref = iconLink?.getAttribute("href") ?? null;
    if (faviconHref && !faviconHref.startsWith("http") && !faviconHref.startsWith("data:")) {
      const base = new URL(url);
      faviconHref = faviconHref.startsWith("/")
        ? `${base.origin}${faviconHref}`
        : `${base.origin}/${faviconHref}`;
    }
    if (!faviconHref) {
      faviconHref = `${new URL(url).origin}/favicon.ico`;
    }
    result.favicon = faviconHref;
  } catch (err) {
    console.error("fetchLinkMeta failed:", err);
  }
  return result;
}
