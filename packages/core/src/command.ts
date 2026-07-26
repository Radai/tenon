export interface CommandMeta {
  nodeName?: string;
  nodeColor?: string;
}

export interface Command {
  readonly description: string;
  readonly meta?: CommandMeta;
  execute(): Promise<void>;
  undo(): Promise<void>;
}

export class CommandExecutor {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];
  private _executing = false;
  private readonly maxHistory: number;
  private onChange?: () => void;

  constructor(maxHistory = 50, onChange?: () => void) {
    this.maxHistory = maxHistory;
    this.onChange = onChange;
  }

  get isExecuting(): boolean {
    return this._executing;
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  get undoDescription(): string | null {
    const cmd = this.undoStack[this.undoStack.length - 1];
    return cmd?.description ?? null;
  }

  get undoMeta(): CommandMeta | undefined {
    return this.undoStack[this.undoStack.length - 1]?.meta;
  }

  get redoDescription(): string | null {
    const cmd = this.redoStack[this.redoStack.length - 1];
    return cmd?.description ?? null;
  }

  get redoMeta(): CommandMeta | undefined {
    return this.redoStack[this.redoStack.length - 1]?.meta;
  }

  async execute(command: Command): Promise<void> {
    this._executing = true;
    try {
      await command.execute();
      this.undoStack.push(command);
      this.redoStack = [];
      if (this.undoStack.length > this.maxHistory) {
        this.undoStack.shift();
      }
    } finally {
      this._executing = false;
    }
    this.onChange?.();
  }

  async undo(): Promise<void> {
    const command = this.undoStack.pop();
    if (!command) return;
    this._executing = true;
    try {
      await command.undo();
      this.redoStack.push(command);
    } finally {
      this._executing = false;
    }
    this.onChange?.();
  }

  async redo(): Promise<void> {
    const command = this.redoStack.pop();
    if (!command) return;
    this._executing = true;
    try {
      await command.execute();
      this.undoStack.push(command);
    } finally {
      this._executing = false;
    }
    this.onChange?.();
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.onChange?.();
  }
}
