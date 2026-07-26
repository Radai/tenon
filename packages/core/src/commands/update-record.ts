import type { Command, CommandMeta } from "../command";
import type { Project } from "../project";
import type { RecordData } from "../types";

export class UpdateRecordCommand implements Command {
  readonly description: string;
  readonly meta: CommandMeta;

  constructor(
    private project: Project,
    private typeId: string,
    private recordId: string,
    private oldData: RecordData,
    private newData: RecordData,
    meta: CommandMeta,
  ) {
    this.description = `Update ${meta.nodeName || "node"}`;
    this.meta = meta;
  }

  async execute(): Promise<void> {
    await this.project.updateRecord(this.typeId, this.recordId, this.newData);
  }

  async undo(): Promise<void> {
    await this.project.updateRecord(this.typeId, this.recordId, this.oldData);
  }
}
