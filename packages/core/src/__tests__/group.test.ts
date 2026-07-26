import { describe, it, expect, beforeEach } from "vitest";
import { MemoryStorageAdapter } from "@tenon/adapters";
import { Project } from "../project";
import { GROUP_SCHEMA_ID } from "../types";

describe("Group Schema", () => {
  let adapter: MemoryStorageAdapter;
  let project: Project;

  beforeEach(async () => {
    adapter = new MemoryStorageAdapter();
    project = await Project.init(adapter, "proj", "Test");
  });

  it("creates a group record", async () => {
    const record = await project.createRecord(GROUP_SCHEMA_ID, {
      name: "My Group",
      color: "#ef4444",
      borderStyle: "dashed",
    });
    expect(record.$type).toBe(GROUP_SCHEMA_ID);
    expect(record.name).toBe("My Group");
    expect(record.color).toBe("#ef4444");
    expect(record.borderStyle).toBe("dashed");
  });

  it("lists group records", async () => {
    await project.createRecord(GROUP_SCHEMA_ID, { name: "G1", color: "#aaa", borderStyle: "solid" });
    await project.createRecord(GROUP_SCHEMA_ID, { name: "G2", color: "#bbb", borderStyle: "dotted" });
    const records = await project.listRecords(GROUP_SCHEMA_ID);
    expect(records).toHaveLength(2);
  });

  it("deletes a group record", async () => {
    const record = await project.createRecord(GROUP_SCHEMA_ID, { name: "G", color: "#ccc", borderStyle: "solid" });
    await project.deleteRecord(GROUP_SCHEMA_ID, record.$id);
    const records = await project.listRecords(GROUP_SCHEMA_ID);
    expect(records).toHaveLength(0);
  });

  it("stores group membership in view positions", async () => {
    const group = await project.createRecord(GROUP_SCHEMA_ID, { name: "G", color: "#ccc", borderStyle: "dashed" });
    const view = await project.createView("Canvas", "canvas");

    const updatedView = {
      ...view,
      positions: {
        [group.$id]: { x: 100, y: 200, width: 400, height: 300 },
        "child-1": { x: 20, y: 30, group: group.$id },
      },
    };
    await project.updateView(updatedView);

    const loaded = await project.getView(view.$id);
    expect(loaded.positions["child-1"]!.group).toBe(group.$id);
    expect(loaded.positions["child-1"]!.x).toBe(20);
    expect(loaded.positions["child-1"]!.y).toBe(30);
  });
});
