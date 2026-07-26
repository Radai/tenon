import { describe, it, expect, beforeEach } from "vitest";
import { MemoryStorageAdapter } from "@tenon/adapters";
import { Project } from "../project";
import { NotFoundError } from "../errors";
import type { ViewFile } from "../types";

describe("View Ops", () => {
  let adapter: MemoryStorageAdapter;
  let project: Project;

  beforeEach(async () => {
    adapter = new MemoryStorageAdapter();
    project = await Project.init(adapter, "/test", "Test Project");
  });

  it("creates a canvas view", async () => {
    const view = await project.createView("Main Canvas", "canvas");
    expect(view.name).toBe("Main Canvas");
    expect(view.viewType).toBe("canvas");
    expect(view.$id).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    expect(view.positions).toEqual({});
    expect(view.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(view.filters).toEqual([]);
    expect(view.groupBy).toBeNull();
    expect(view.sortBy).toBeNull();
  });

  it("persists view to disk", async () => {
    const view = await project.createView("Main Canvas", "canvas");
    const exists = await adapter.fileExists(`/test/views/${view.$id}.json`);
    expect(exists).toBe(true);
  });

  it("gets a view by id", async () => {
    const created = await project.createView("Main Canvas", "canvas");
    const fetched = await project.getView(created.$id);
    expect(fetched).toEqual(created);
  });

  it("throws NotFoundError for missing view", async () => {
    await expect(
      project.getView("01JXKA3B2C4D5E6F7G8H9J0K0"),
    ).rejects.toThrow(NotFoundError);
  });

  it("updates a view", async () => {
    const view = await project.createView("Main Canvas", "canvas");
    const updated: ViewFile = {
      ...view,
      positions: {
        "01JXKA3B2C4D5E6F7G8H9J0K1": { x: 100, y: 200 },
      },
      viewport: { x: 50, y: 50, zoom: 0.8 },
    };
    await project.updateView(updated);

    const fetched = await project.getView(view.$id);
    expect(fetched.positions).toEqual({
      "01JXKA3B2C4D5E6F7G8H9J0K1": { x: 100, y: 200 },
    });
    expect(fetched.viewport).toEqual({ x: 50, y: 50, zoom: 0.8 });
  });

  it("throws NotFoundError when updating nonexistent view", async () => {
    const view: ViewFile = {
      $id: "01JXKA3B2C4D5E6F7G8H9J0K0",
      name: "Ghost",
      viewType: "canvas",
      schemaId: null,
      spaceId: null,
      positions: {},
      viewport: { x: 0, y: 0, zoom: 1 },
      filters: [],
      groupBy: null,
      sortBy: null,
    };
    await expect(project.updateView(view)).rejects.toThrow(NotFoundError);
  });

  it("lists all views", async () => {
    await project.createView("Canvas A", "canvas");
    await project.createView("Table B", "table");
    const views = await project.listViews();
    expect(views).toHaveLength(2);
    expect(views.map((v) => v.name).sort()).toEqual(["Canvas A", "Table B"]);
  });

  it("returns empty array when no views dir", async () => {
    const views = await project.listViews();
    expect(views).toEqual([]);
  });

  it("deletes a view", async () => {
    const view = await project.createView("Doomed", "canvas");
    await project.deleteView(view.$id);
    await expect(project.getView(view.$id)).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError when deleting nonexistent view", async () => {
    await expect(
      project.deleteView("01JXKA3B2C4D5E6F7G8H9J0K0"),
    ).rejects.toThrow(NotFoundError);
  });

  it("getDefaultCanvasView creates one if none exist", async () => {
    const view = await project.getDefaultCanvasView();
    expect(view.name).toBe("Main Canvas");
    expect(view.viewType).toBe("canvas");
  });

  it("getDefaultCanvasView returns existing canvas", async () => {
    const created = await project.createView("My Canvas", "canvas");
    const found = await project.getDefaultCanvasView();
    expect(found.$id).toBe(created.$id);
  });

  it("getDefaultCanvasView ignores non-canvas views", async () => {
    await project.createView("Table View", "table");
    const canvas = await project.getDefaultCanvasView();
    expect(canvas.viewType).toBe("canvas");
    expect(canvas.name).toBe("Main Canvas");
    const views = await project.listViews();
    expect(views).toHaveLength(2);
  });

  it("creates a view with schemaId", async () => {
    const view = await project.createView("Enemy Table", "table", "enemy");
    expect(view.schemaId).toBe("enemy");
    expect(view.viewType).toBe("table");
  });

  it("creates a kanban view with schemaId and groupBy", async () => {
    const view = await project.createView("Enemies by Difficulty", "kanban", "enemy", "difficulty");
    expect(view.schemaId).toBe("enemy");
    expect(view.groupBy).toBe("difficulty");
    expect(view.viewType).toBe("kanban");
  });

  it("defaults schemaId to null", async () => {
    const view = await project.createView("Main Canvas", "canvas");
    expect(view.schemaId).toBeNull();
  });

  it("round-trips schemaId through serialization", async () => {
    const view = await project.createView("Enemy Space", "kanban", "enemy", "zone");
    const fetched = await project.getView(view.$id);
    expect(fetched.schemaId).toBe("enemy");
    expect(fetched.groupBy).toBe("zone");
  });

  it("view positions serialize in sorted ULID order", async () => {
    const view = await project.createView("Sorted", "canvas");
    const updated: ViewFile = {
      ...view,
      positions: {
        "01JXKA3B2C4D5E6F7G8H9J0K3": { x: 400, y: 150 },
        "01JXKA3B2C4D5E6F7G8H9J0K1": { x: 100, y: 200 },
      },
    };
    await project.updateView(updated);

    const raw = await adapter.readFile(`/test/views/${view.$id}.json`);
    const k3Index = raw.indexOf("01JXKA3B2C4D5E6F7G8H9J0K3");
    const k1Index = raw.indexOf("01JXKA3B2C4D5E6F7G8H9J0K1");
    expect(k1Index).toBeLessThan(k3Index);
  });

  it("round-trips positions with z field", async () => {
    const view = await project.createView("Z Test", "canvas");
    const updated: ViewFile = {
      ...view,
      positions: {
        "01JXKA3B2C4D5E6F7G8H9J0K1": { x: 100, y: 200, z: 5 },
        "01JXKA3B2C4D5E6F7G8H9J0K3": { x: 300, y: 400 },
      },
    };
    await project.updateView(updated);
    const fetched = await project.getView(view.$id);
    expect(fetched.positions["01JXKA3B2C4D5E6F7G8H9J0K1"]!.z).toBe(5);
    expect(fetched.positions["01JXKA3B2C4D5E6F7G8H9J0K3"]!.z).toBeUndefined();
  });
});
