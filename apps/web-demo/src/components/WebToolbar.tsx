import { useRef } from "react";
import { useProject, useToast } from "@tenon/ui";

export function WebToolbar() {
  const { exportZip, importZip } = useProject();
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleExport() {
    if (!exportZip) return;
    try {
      await exportZip();
      addToast("Project exported", "info");
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Export failed", "error");
    }
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !importZip) return;
    try {
      await importZip(file);
      addToast("Project imported", "info");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Import failed", "error");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="flex items-center gap-1 px-2">
      <button
        onClick={handleExport}
        className="rounded px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200"
        title="Export project as .zip"
      >
        Export
      </button>
      <button
        onClick={() => fileInputRef.current?.click()}
        className="rounded px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200"
        title="Import project from .zip"
      >
        Import
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".zip"
        onChange={handleImportFile}
        className="hidden"
      />
    </div>
  );
}
