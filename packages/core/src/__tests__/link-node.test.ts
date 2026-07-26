import { describe, it, expect, beforeEach } from "vitest";
import { MemoryStorageAdapter } from "@tenon/adapters";
import { Project } from "../project";
import { LINK_SCHEMA_ID } from "../types";

describe("Link node", () => {
  let adapter: MemoryStorageAdapter;
  let project: Project;

  beforeEach(async () => {
    adapter = new MemoryStorageAdapter();
    project = await Project.init(adapter, "myproject", "Test");
  });

  it("creates a link record with all fields", async () => {
    const record = await project.createRecord(LINK_SCHEMA_ID, {
      url: "https://example.com",
      title: "Example",
      description: "An example site",
      favicon: "https://example.com/favicon.ico",
    });
    expect(record.$type).toBe(LINK_SCHEMA_ID);
    expect(record.url).toBe("https://example.com");
    expect(record.title).toBe("Example");
    expect(record.description).toBe("An example site");
    expect(record.favicon).toBe("https://example.com/favicon.ico");
  });

  it("creates a link with null optional fields", async () => {
    const record = await project.createRecord(LINK_SCHEMA_ID, {
      url: "https://example.com",
      title: null,
      description: null,
      favicon: null,
    });
    expect(record.url).toBe("https://example.com");
    expect(record.title).toBeNull();
    expect(record.description).toBeNull();
    expect(record.favicon).toBeNull();
  });

  it("round-trips through save and load", async () => {
    const record = await project.createRecord(LINK_SCHEMA_ID, {
      url: "https://example.com/page",
      title: "My Page",
      description: null,
      favicon: "https://example.com/icon.png",
    });

    const loaded = await project.getRecord(LINK_SCHEMA_ID, record.$id);
    expect(loaded.url).toBe("https://example.com/page");
    expect(loaded.title).toBe("My Page");
    expect(loaded.favicon).toBe("https://example.com/icon.png");
  });

  it("persists across project reload", async () => {
    const record = await project.createRecord(LINK_SCHEMA_ID, {
      url: "https://example.com",
      title: "Test",
      description: "Desc",
      favicon: null,
    });

    const reloaded = await Project.load(adapter, "myproject");
    const loaded = await reloaded.getRecord(LINK_SCHEMA_ID, record.$id);
    expect(loaded.url).toBe("https://example.com");
    expect(loaded.title).toBe("Test");
    expect(loaded.description).toBe("Desc");
  });

  it("updates link fields", async () => {
    const record = await project.createRecord(LINK_SCHEMA_ID, {
      url: "https://example.com",
      title: null,
      description: null,
      favicon: null,
    });

    const updated = await project.updateRecord(LINK_SCHEMA_ID, record.$id, {
      title: "Updated Title",
      favicon: "https://example.com/fav.ico",
    });
    expect(updated.title).toBe("Updated Title");
    expect(updated.favicon).toBe("https://example.com/fav.ico");
    expect(updated.url).toBe("https://example.com");
  });

  it("lists link records", async () => {
    await project.createRecord(LINK_SCHEMA_ID, {
      url: "https://a.com", title: "A", description: null, favicon: null,
    });
    await project.createRecord(LINK_SCHEMA_ID, {
      url: "https://b.com", title: "B", description: null, favicon: null,
    });

    const links = await project.listRecords(LINK_SCHEMA_ID);
    expect(links).toHaveLength(2);
    expect(links.map((l) => l.url).sort()).toEqual(["https://a.com", "https://b.com"]);
  });
});
