import { useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { TenonWordmark, FolderOpenIcon, NewDocumentIcon } from "@tenon/ui";
import { useProject } from "../context/ProjectContext";

export function ProjectPicker() {
  const { openProject, createProject, loading, error } = useProject();
  const [mode, setMode] = useState<"pick" | "create">("pick");
  const [name, setName] = useState("");

  async function handleOpen() {
    const selected = await open({ directory: true, title: "Open Tenon Project" });
    if (selected) {
      await openProject(selected);
    }
  }

  async function handleCreate() {
    const selected = await open({ directory: true, title: "Choose Project Location" });
    if (selected && name.trim()) {
      await createProject(selected, name.trim());
    }
  }

  return (
    <div className="flex h-screen items-center justify-center bg-neutral-950 text-neutral-100">
      <div className="w-96 space-y-6">
        <div className="flex flex-col items-center">
          <TenonWordmark style={{ width: 180, height: "auto" }} />
          <p className="mt-2 text-sm text-neutral-500">Structured project data, plain files</p>
        </div>

        {error && (
          <div className="rounded border border-red-800 bg-red-950 px-3 py-2 text-sm text-red-300">
            {error}
          </div>
        )}

        {mode === "pick" ? (
          <div className="space-y-3">
            <button
              onClick={handleOpen}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded bg-neutral-800 px-4 py-3 text-sm font-medium hover:bg-neutral-700 disabled:opacity-50"
            >
              <FolderOpenIcon size={16} /> Open Existing Project
            </button>
            <button
              onClick={() => setMode("create")}
              className="flex w-full items-center justify-center gap-2 rounded border border-neutral-700 px-4 py-3 text-sm font-medium hover:bg-neutral-900"
            >
              <NewDocumentIcon size={16} /> Create New Project
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Project name"
              className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm focus:border-neutral-500 focus:outline-none"
              autoFocus
            />
            <button
              onClick={handleCreate}
              disabled={loading || !name.trim()}
              className="w-full rounded bg-blue-700 px-4 py-3 text-sm font-medium hover:bg-blue-600 disabled:opacity-50"
            >
              Create Project
            </button>
            <button
              onClick={() => setMode("pick")}
              className="w-full text-sm text-neutral-500 hover:text-neutral-300"
            >
              Back
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
