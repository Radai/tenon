import type { Command, CommandMeta } from "../command";
import type { Project } from "../project";
import type { Edge } from "../types";

export class CreateEdgeCommand implements Command {
  readonly description = "Connect";
  readonly meta: CommandMeta;

  constructor(
    private project: Project,
    private sourceId: string,
    private edge: Edge,
    meta?: CommandMeta,
  ) {
    this.meta = meta ?? {};
  }

  async execute(): Promise<void> {
    await this.project.addEdge(this.sourceId, this.edge);
  }

  async undo(): Promise<void> {
    await this.project.removeEdge(this.sourceId, this.edge.target, this.edge.type);
  }
}
