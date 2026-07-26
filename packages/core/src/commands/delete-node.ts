import type { Command, CommandMeta } from "../command";
import type { Project } from "../project";
import type { Edge, RecordData, TenonRecord, ViewPosition } from "../types";

export class DeleteNodeCommand implements Command {
  readonly description: string;
  readonly meta: CommandMeta;
  private snapshot: {
    record: TenonRecord;
    data: RecordData;
    position: ViewPosition;
    edges: { sourceId: string; edge: Edge }[];
  } | null = null;

  constructor(
    private project: Project,
    private typeId: string,
    private recordId: string,
    private viewId: string,
    meta?: CommandMeta,
  ) {
    this.meta = meta ?? {};
    this.description = `Delete ${this.meta.nodeName || "node"}`;
  }

  async execute(): Promise<void> {
    const current = await this.project.getView(this.viewId);
    const record = await this.project.getRecord(this.typeId, this.recordId);
    const position = current.positions[this.recordId];

    const edges: { sourceId: string; edge: Edge }[] = [];
    const outgoing = await this.project.getEdges(this.recordId);
    for (const edge of outgoing) {
      edges.push({ sourceId: this.recordId, edge });
    }

    const data: RecordData = {};
    for (const key of Object.keys(record)) {
      if (!key.startsWith("$")) {
        data[key] = (record as Record<string, unknown>)[key];
      }
    }

    this.snapshot = { record, data, position: position ?? { x: 0, y: 0 }, edges };

    await this.project.deleteRecord(this.typeId, this.recordId);
    const { [this.recordId]: _, ...remainingPositions } = current.positions;
    await this.project.updateView({ ...current, positions: remainingPositions });
  }

  async undo(): Promise<void> {
    if (!this.snapshot) return;
    const { record, data, position, edges } = this.snapshot;

    await this.project.createRecord(
      this.typeId,
      data,
      record.$space ?? null,
      record.$id,
    );

    const current = await this.project.getView(this.viewId);
    await this.project.updateView({
      ...current,
      positions: { ...current.positions, [record.$id]: position },
    });

    for (const { sourceId, edge } of edges) {
      await this.project.addEdge(sourceId, edge);
    }
  }
}
