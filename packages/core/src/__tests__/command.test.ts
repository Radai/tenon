import { describe, it, expect, vi } from "vitest";
import { CommandExecutor, type Command } from "../command";

function mockCommand(desc = "test"): Command & { executed: number; undone: number } {
  const cmd = {
    description: desc,
    executed: 0,
    undone: 0,
    execute: vi.fn(async () => { cmd.executed++; }),
    undo: vi.fn(async () => { cmd.undone++; }),
  };
  return cmd;
}

describe("CommandExecutor", () => {
  it("executes a command and tracks it on undo stack", async () => {
    const executor = new CommandExecutor();
    const cmd = mockCommand();
    await executor.execute(cmd);
    expect(cmd.executed).toBe(1);
    expect(executor.canUndo).toBe(true);
    expect(executor.canRedo).toBe(false);
  });

  it("undoes the last command", async () => {
    const executor = new CommandExecutor();
    const cmd = mockCommand();
    await executor.execute(cmd);
    await executor.undo();
    expect(cmd.undone).toBe(1);
    expect(executor.canUndo).toBe(false);
    expect(executor.canRedo).toBe(true);
  });

  it("redoes an undone command", async () => {
    const executor = new CommandExecutor();
    const cmd = mockCommand();
    await executor.execute(cmd);
    await executor.undo();
    await executor.redo();
    expect(cmd.executed).toBe(2);
    expect(executor.canUndo).toBe(true);
    expect(executor.canRedo).toBe(false);
  });

  it("clears redo stack on new execute", async () => {
    const executor = new CommandExecutor();
    const cmd1 = mockCommand("first");
    const cmd2 = mockCommand("second");
    await executor.execute(cmd1);
    await executor.undo();
    expect(executor.canRedo).toBe(true);
    await executor.execute(cmd2);
    expect(executor.canRedo).toBe(false);
  });

  it("respects max history", async () => {
    const executor = new CommandExecutor(3);
    for (let i = 0; i < 5; i++) {
      await executor.execute(mockCommand(`cmd-${i}`));
    }
    let undoCount = 0;
    while (executor.canUndo) {
      await executor.undo();
      undoCount++;
    }
    expect(undoCount).toBe(3);
  });

  it("clear empties both stacks", async () => {
    const executor = new CommandExecutor();
    await executor.execute(mockCommand());
    await executor.execute(mockCommand());
    await executor.undo();
    expect(executor.canUndo).toBe(true);
    expect(executor.canRedo).toBe(true);
    executor.clear();
    expect(executor.canUndo).toBe(false);
    expect(executor.canRedo).toBe(false);
  });

  it("exposes description of next undo/redo", async () => {
    const executor = new CommandExecutor();
    expect(executor.undoDescription).toBeNull();
    await executor.execute(mockCommand("create node"));
    expect(executor.undoDescription).toBe("create node");
    await executor.undo();
    expect(executor.redoDescription).toBe("create node");
  });

  it("sets isExecuting during execute/undo/redo", async () => {
    const executor = new CommandExecutor();
    let wasExecuting = false;
    const cmd: Command = {
      description: "test",
      execute: async () => { wasExecuting = executor.isExecuting; },
      undo: async () => { wasExecuting = executor.isExecuting; },
    };
    await executor.execute(cmd);
    expect(wasExecuting).toBe(true);
    expect(executor.isExecuting).toBe(false);
    await executor.undo();
    expect(wasExecuting).toBe(true);
  });

  it("calls onChange callback", async () => {
    const onChange = vi.fn();
    const executor = new CommandExecutor(50, onChange);
    await executor.execute(mockCommand());
    expect(onChange).toHaveBeenCalledTimes(1);
    await executor.undo();
    expect(onChange).toHaveBeenCalledTimes(2);
    executor.clear();
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("undo with empty stack is a no-op", async () => {
    const executor = new CommandExecutor();
    await executor.undo();
    expect(executor.canUndo).toBe(false);
  });

  it("redo with empty stack is a no-op", async () => {
    const executor = new CommandExecutor();
    await executor.redo();
    expect(executor.canRedo).toBe(false);
  });
});
