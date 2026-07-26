import type { Command, CommandMeta } from "../command";
import type { Project } from "../project";
import type { Edge } from "../types";

export class DeleteEdgeCommand implements Command {
  readonly description = "Disconnect";
  readonly meta: CommandMeta;
  private snapshot: Edge | null = null;

  constructor(
    private project: Project,
    private sourceId: string,
    private targetId: string,
    private edgeType: string,
    meta?: CommandMeta,
  ) {
    this.meta = meta ?? {};
  }

  async execute(): Promise<void> {
    const edges = await this.project.getEdges(this.sourceId);
    this.snapshot = edges.find((e) => e.target === this.targetId && e.type === this.edgeType) ?? null;
    await this.project.removeEdge(this.sourceId, this.targetId, this.edgeType);
  }

  async undo(): Promise<void> {
    if (!this.snapshot) return;
    await this.project.addEdge(this.sourceId, this.snapshot);
  }
}
