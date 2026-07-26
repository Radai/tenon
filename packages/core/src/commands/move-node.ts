import type { Command, CommandMeta } from "../command";
import type { Project } from "../project";
import type { ViewPosition } from "../types";

export class MoveNodeCommand implements Command {
  readonly description: string;
  readonly meta: CommandMeta;

  constructor(
    private project: Project,
    private viewId: string,
    private oldPositions: Record<string, ViewPosition>,
    private newPositions: Record<string, ViewPosition>,
    meta?: CommandMeta,
    descriptionOverride?: string,
  ) {
    this.meta = meta ?? {};
    if (descriptionOverride) {
      this.description = descriptionOverride;
    } else {
      const count = Object.keys(newPositions).length;
      this.description = count === 1
        ? `Move ${this.meta.nodeName || "node"}`
        : `Move ${count} nodes`;
    }
  }

  async execute(): Promise<void> {
    const current = await this.project.getView(this.viewId);
    const updatedView = {
      ...current,
      positions: { ...current.positions, ...this.newPositions },
    };
    await this.project.updateView(updatedView);
  }

  async undo(): Promise<void> {
    const current = await this.project.getView(this.viewId);
    const updatedView = {
      ...current,
      positions: { ...current.positions, ...this.oldPositions },
    };
    await this.project.updateView(updatedView);
  }
}
