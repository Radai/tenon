import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

interface FileEvent {
  kind: string;
  paths: string[];
}

interface UseFileWatcherOptions {
  projectPath: string | null;
  onSchemaChange: () => void;
  onRecordChange: (typeId: string) => void;
  onViewChange?: () => void;
  isSuspended?: () => boolean;
}

export function useFileWatcher({
  projectPath,
  onSchemaChange,
  onRecordChange,
  onViewChange,
  isSuspended,
}: UseFileWatcherOptions) {
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!projectPath) return;

    let unlisten: (() => void) | null = null;

    async function setup() {
      try {
        await invoke("start_watch", { path: projectPath });
      } catch {
        // Watcher may already be running
      }

      unlisten = await listen<FileEvent>("file-changed", (event) => {
        const paths = event.payload.paths;
        for (const p of paths) {
          const relative = p.replace(projectPath + "/", "");

          if (relative.startsWith("schemas/")) {
            pendingRef.current.add("__schemas__");
          }

          if (relative.startsWith("views/")) {
            pendingRef.current.add("__views__");
          }

          const objectMatch = relative.match(/^objects\/([^/]+)\//);
          if (objectMatch) {
            pendingRef.current.add(objectMatch[1]!);
          }
        }

        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
          if (isSuspended?.()) {
            pendingRef.current.clear();
            return;
          }
          const pending = new Set(pendingRef.current);
          pendingRef.current.clear();

          if (pending.has("__schemas__")) {
            onSchemaChange();
          }
          if (pending.has("__views__") && onViewChange) {
            onViewChange();
          }
          for (const typeId of pending) {
            if (typeId !== "__schemas__" && typeId !== "__views__") {
              onRecordChange(typeId);
            }
          }
        }, 250);
      });
    }

    setup();

    return () => {
      if (unlisten) unlisten();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [projectPath, onSchemaChange, onRecordChange, onViewChange]);
}
