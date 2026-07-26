import { describe, it, expect, beforeEach } from "vitest";
import { MemoryStorageAdapter } from "@tenon/adapters";
import { Project } from "../project";
import { DEFAULT_SETTINGS } from "../types";

describe("Settings", () => {
  let adapter: MemoryStorageAdapter;
  let project: Project;

  beforeEach(async () => {
    adapter = new MemoryStorageAdapter();
    project = await Project.init(adapter, "myproject", "Test");
  });

  it("returns defaults when no settings.json exists", async () => {
    const settings = await project.getSettings();
    expect(settings).toEqual(DEFAULT_SETTINGS);
  });

  it("round-trips settings through save and load", async () => {
    const settings = { ...DEFAULT_SETTINGS, canvas: { ...DEFAULT_SETTINGS.canvas, gridSize: 40 } };
    await project.updateSettings(settings);
    const loaded = await project.getSettings();
    expect(loaded.canvas.gridSize).toBe(40);
    expect(loaded.canvas.showMinimap).toBe(true);
  });

  it("merges partial settings with defaults", async () => {
    await adapter.writeFile("myproject/settings.json", JSON.stringify({ canvas: { gridSize: 32 } }, null, 2) + "\n");
    const settings = await project.getSettings();
    expect(settings.canvas.gridSize).toBe(32);
    expect(settings.canvas.defaultNodeWidth).toBe(140);
    expect(settings.appearance.theme).toBe("dark");
    expect(settings.project.fileWatcherEnabled).toBe(true);
  });

  it("preserves canonical key ordering", async () => {
    await project.updateSettings(DEFAULT_SETTINGS);
    const text = await adapter.readFile("myproject/settings.json");
    const parsed = JSON.parse(text);
    const topKeys = Object.keys(parsed);
    expect(topKeys).toEqual(["canvas", "appearance", "project"]);
    const canvasKeys = Object.keys(parsed.canvas);
    expect(canvasKeys[0]).toBe("defaultNodeWidth");
    expect(canvasKeys[canvasKeys.length - 1]).toBe("lodBadgeThreshold");
  });

  it("updates LOD thresholds", async () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      canvas: { ...DEFAULT_SETTINGS.canvas, lodDotThreshold: 0.25, lodBadgeThreshold: 0.6 },
    };
    await project.updateSettings(settings);
    const loaded = await project.getSettings();
    expect(loaded.canvas.lodDotThreshold).toBe(0.25);
    expect(loaded.canvas.lodBadgeThreshold).toBe(0.6);
  });

  it("reloads settings after project reload", async () => {
    const settings = { ...DEFAULT_SETTINGS, appearance: { ...DEFAULT_SETTINGS.appearance, fontSize: 16 } };
    await project.updateSettings(settings);
    const project2 = await Project.load(adapter, "myproject");
    const loaded = await project2.getSettings();
    expect(loaded.appearance.fontSize).toBe(16);
  });
});
