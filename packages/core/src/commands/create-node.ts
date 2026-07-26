import type { Command, CommandMeta } from "../command";
import type { Project } from "../project";
import type { RecordData, ViewPosition } from "../types";

export class CreateNodeCommand implements Command {
  readonly description: string;
  readonly meta: CommandMeta;
  private createdId: string | null = null;

  get recordId(): string | null { return this.createdId; }

  constructor(
    private project: Project,
    private typeId: string,
    private data: RecordData,
    private position: ViewPosition,
    private viewId: string,
    private spaceId?: string | null,
    meta?: CommandMeta,
  ) {
    this.meta = meta ?? {};
    this.description = `Create ${this.meta.nodeName || "node"}`;
  }

  async execute(): Promise<void> {
    const record = await this.project.createRecord(this.typeId, this.data, this.spaceId, this.createdId ?? undefined);
    this.createdId = record.$id;
    const current = await this.project.getView(this.viewId);
    const updatedView = {
      ...current,
      positions: { ...current.positions, [record.$id]: this.position },
    };
    await this.project.updateView(updatedView);
  }

  async undo(): Promise<void> {
    if (!this.createdId) return;
    await this.project.deleteRecord(this.typeId, this.createdId);
    const current = await this.project.getView(this.viewId);
    const { [this.createdId]: _, ...remainingPositions } = current.positions;
    await this.project.updateView({ ...current, positions: remainingPositions });
  }
}
