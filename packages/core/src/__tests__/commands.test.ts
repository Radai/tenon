import { describe, it, expect, beforeEach } from "vitest";
import { MemoryStorageAdapter } from "@tenon/adapters";
import { Project } from "../project";
import { CommandExecutor } from "../command";
import { CreateNodeCommand } from "../commands/create-node";
import { DeleteNodeCommand } from "../commands/delete-node";
import { MoveNodeCommand } from "../commands/move-node";
import { CreateEdgeCommand } from "../commands/create-edge";
import { DeleteEdgeCommand } from "../commands/delete-edge";
import { UpdateRecordCommand } from "../commands/update-record";
import { SKETCH_SCHEMA_ID } from "../types";
import type { ViewFile } from "../types";

describe("Commands", () => {
  let adapter: MemoryStorageAdapter;
  let project: Project;
  let view: ViewFile;
  let executor: CommandExecutor;

  beforeEach(async () => {
    adapter = new MemoryStorageAdapter();
    project = await Project.init(adapter, "proj", "Test");
    view = await project.createView("Main", "canvas");
    executor = new CommandExecutor();
  });

  describe("CreateNodeCommand", () => {
    it("creates a node and undo removes it", async () => {
      const cmd = new CreateNodeCommand(project, SKETCH_SCHEMA_ID, { name: "A", color: "#ff0000", shape: "rectangle" }, { x: 100, y: 200 }, view.$id);
      await executor.execute(cmd);

      let records = await project.listRecords(SKETCH_SCHEMA_ID);
      expect(records).toHaveLength(1);
      expect(records[0]!.name).toBe("A");

      await executor.undo();
      records = await project.listRecords(SKETCH_SCHEMA_ID);
      expect(records).toHaveLength(0);
    });

    it("redo recreates with same id", async () => {
      const cmd = new CreateNodeCommand(project, SKETCH_SCHEMA_ID, { name: "B", color: "#00ff00", shape: "circle" }, { x: 50, y: 50 }, view.$id);
      await executor.execute(cmd);

      const records = await project.listRecords(SKETCH_SCHEMA_ID);
      const originalId = records[0]!.$id;

      await executor.undo();
      await executor.redo();

      const after = await project.listRecords(SKETCH_SCHEMA_ID);
      expect(after).toHaveLength(1);
      expect(after[0]!.$id).toBe(originalId);
    });
  });

  describe("DeleteNodeCommand", () => {
    it("deletes a node and undo restores it", async () => {
      const record = await project.createRecord(SKETCH_SCHEMA_ID, { name: "X", color: "#0000ff", shape: "rectangle" });
      view = { ...view, positions: { ...view.positions, [record.$id]: { x: 10, y: 20 } } };
      await project.updateView(view);

      const cmd = new DeleteNodeCommand(project, SKETCH_SCHEMA_ID, record.$id, view.$id);
      await executor.execute(cmd);

      let records = await project.listRecords(SKETCH_SCHEMA_ID);
      expect(records).toHaveLength(0);

      await executor.undo();
      records = await project.listRecords(SKETCH_SCHEMA_ID);
      expect(records).toHaveLength(1);
      expect(records[0]!.$id).toBe(record.$id);
      expect(records[0]!.name).toBe("X");
    });

    it("restores edges on undo", async () => {
      const r1 = await project.createRecord(SKETCH_SCHEMA_ID, { name: "A", color: "#ff0000", shape: "rectangle" });
      const r2 = await project.createRecord(SKETCH_SCHEMA_ID, { name: "B", color: "#00ff00", shape: "rectangle" });
      await project.addEdge(r1.$id, { target: r2.$id, type: "link" });
      view = { ...view, positions: { [r1.$id]: { x: 0, y: 0 }, [r2.$id]: { x: 100, y: 0 } } };
      await project.updateView(view);

      const cmd = new DeleteNodeCommand(project, SKETCH_SCHEMA_ID, r1.$id, view.$id);
      await executor.execute(cmd);

      let edges = await project.getEdges(r1.$id);
      expect(edges).toHaveLength(0);

      await executor.undo();
      edges = await project.getEdges(r1.$id);
      expect(edges).toHaveLength(1);
      expect(edges[0]!.target).toBe(r2.$id);
    });
  });

  describe("MoveNodeCommand", () => {
    it("moves nodes and undo restores positions", async () => {
      const record = await project.createRecord(SKETCH_SCHEMA_ID, { name: "M", color: "#ff0000", shape: "rectangle" });
      const oldPos = { [record.$id]: { x: 0, y: 0 } };
      const newPos = { [record.$id]: { x: 200, y: 300 } };
      view = { ...view, positions: oldPos };
      await project.updateView(view);

      const cmd = new MoveNodeCommand(project, view.$id, oldPos, newPos);
      await executor.execute(cmd);

      let updated = await project.getView(view.$id);
      expect(updated.positions[record.$id]!.x).toBe(200);

      await executor.undo();
      updated = await project.getView(view.$id);
      expect(updated.positions[record.$id]!.x).toBe(0);
    });
  });

  describe("CreateEdgeCommand", () => {
    it("creates an edge and undo removes it", async () => {
      const r1 = await project.createRecord(SKETCH_SCHEMA_ID, { name: "A", color: "#ff0000", shape: "rectangle" });
      const r2 = await project.createRecord(SKETCH_SCHEMA_ID, { name: "B", color: "#00ff00", shape: "rectangle" });

      const cmd = new CreateEdgeCommand(project, r1.$id, { target: r2.$id, type: "ref" });
      await executor.execute(cmd);

      let edges = await project.getEdges(r1.$id);
      expect(edges).toHaveLength(1);

      await executor.undo();
      edges = await project.getEdges(r1.$id);
      expect(edges).toHaveLength(0);
    });
  });

  describe("DeleteEdgeCommand", () => {
    it("deletes an edge and undo restores it", async () => {
      const r1 = await project.createRecord(SKETCH_SCHEMA_ID, { name: "A", color: "#ff0000", shape: "rectangle" });
      const r2 = await project.createRecord(SKETCH_SCHEMA_ID, { name: "B", color: "#00ff00", shape: "rectangle" });
      await project.addEdge(r1.$id, { target: r2.$id, type: "ref", label: "Link" });

      const cmd = new DeleteEdgeCommand(project, r1.$id, r2.$id, "ref");
      await executor.execute(cmd);

      let edges = await project.getEdges(r1.$id);
      expect(edges).toHaveLength(0);

      await executor.undo();
      edges = await project.getEdges(r1.$id);
      expect(edges).toHaveLength(1);
      expect(edges[0]!.label).toBe("Link");
    });
  });

  describe("UpdateRecordCommand", () => {
    it("updates record and undo restores old data", async () => {
      const record = await project.createRecord(SKETCH_SCHEMA_ID, { name: "Old", color: "#ff0000", shape: "rectangle" });
      const cmd = new UpdateRecordCommand(
        project, SKETCH_SCHEMA_ID, record.$id,
        { name: "Old", color: "#ff0000", shape: "rectangle" },
        { name: "New", color: "#00ff00", shape: "circle" },
        { nodeName: "Old", nodeColor: "#ff0000" },
      );
      await executor.execute(cmd);

      let updated = await project.getRecord(SKETCH_SCHEMA_ID, record.$id);
      expect(updated.name).toBe("New");
      expect(updated.color).toBe("#00ff00");

      await executor.undo();
      updated = await project.getRecord(SKETCH_SCHEMA_ID, record.$id);
      expect(updated.name).toBe("Old");
      expect(updated.color).toBe("#ff0000");
    });

    it("redo re-applies the change", async () => {
      const record = await project.createRecord(SKETCH_SCHEMA_ID, { name: "A", color: "#aaa", shape: "rectangle" });
      const cmd = new UpdateRecordCommand(
        project, SKETCH_SCHEMA_ID, record.$id,
        { name: "A", color: "#aaa", shape: "rectangle" },
        { name: "B", color: "#bbb", shape: "rounded" },
        { nodeName: "A", nodeColor: "#aaa" },
      );
      await executor.execute(cmd);
      await executor.undo();
      await executor.redo();

      const updated = await project.getRecord(SKETCH_SCHEMA_ID, record.$id);
      expect(updated.name).toBe("B");
      expect(updated.color).toBe("#bbb");
    });
  });

  describe("MoveNodeCommand (z-order)", () => {
    it("changes z-order and undo restores it", async () => {
      const cmd = new CreateNodeCommand(project, SKETCH_SCHEMA_ID, { name: "Z", color: "#ff0000", shape: "rectangle" }, { x: 0, y: 0, z: 0 }, view.$id);
      await executor.execute(cmd);
      const createdView = await project.getView(view.$id);
      const recordId = Object.keys(createdView.positions)[0]!;

      const oldPos = { [recordId]: { x: 0, y: 0, z: 0 } };
      const newPos = { [recordId]: { x: 0, y: 0, z: 10 } };
      const zCmd = new MoveNodeCommand(project, view.$id, oldPos, newPos, {}, "Bring to front");
      await executor.execute(zCmd);

      let fetched = await project.getView(view.$id);
      expect(fetched.positions[recordId]!.z).toBe(10);

      await executor.undo();
      fetched = await project.getView(view.$id);
      expect(fetched.positions[recordId]!.z).toBe(0);
    });
  });
});
