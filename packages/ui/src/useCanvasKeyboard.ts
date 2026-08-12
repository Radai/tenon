import { useEffect } from "react";

interface UseCanvasKeyboardOptions {
  enabled: boolean;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  selectedNodeIds: string[];
  onSelectAll: () => void;
  onDuplicateSelected: (ids: string[]) => void;
  onGroupSelected: (ids: string[]) => void;
  onNudge: (ids: string[], dx: number, dy: number) => void;
  onEscape: () => void;
  onSearch: () => void;
  onCopy: (ids: string[]) => void;
  onPaste: () => void;
  onBringToFront: (ids: string[]) => void;
  onSendToBack: (ids: string[]) => void;
  gridSize: number;
}

function isInputFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return true;
  if ((el as HTMLElement).isContentEditable) return true;
  return false;
}

export function useCanvasKeyboard({
  enabled,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  selectedNodeIds,
  onSelectAll,
  onDuplicateSelected,
  onGroupSelected,
  onNudge,
  onEscape,
  onSearch,
  onCopy,
  onPaste,
  onBringToFront,
  onSendToBack,
  gridSize,
}: UseCanvasKeyboardOptions) {
  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === "f") {
        e.preventDefault();
        onSearch();
        return;
      }

      if (isInputFocused()) return;

      if (mod && !e.shiftKey && key === "z") {
        e.preventDefault();
        if (canUndo) onUndo();
        return;
      }

      if (mod && e.shiftKey && key === "z") {
        e.preventDefault();
        if (canRedo) onRedo();
        return;
      }

      if (mod && key === "a") {
        e.preventDefault();
        onSelectAll();
        return;
      }

      if (mod && key === "d" && selectedNodeIds.length > 0) {
        e.preventDefault();
        onDuplicateSelected(selectedNodeIds);
        return;
      }

      if (mod && key === "g" && selectedNodeIds.length >= 2) {
        e.preventDefault();
        onGroupSelected(selectedNodeIds);
        return;
      }

      if (mod && key === "c" && selectedNodeIds.length > 0) {
        e.preventDefault();
        onCopy(selectedNodeIds);
        return;
      }

      if (mod && key === "v") {
        e.preventDefault();
        onPaste();
        return;
      }

      if (mod && e.key === "]" && selectedNodeIds.length > 0) {
        e.preventDefault();
        onBringToFront(selectedNodeIds);
        return;
      }

      if (mod && e.key === "[" && selectedNodeIds.length > 0) {
        e.preventDefault();
        onSendToBack(selectedNodeIds);
        return;
      }

      const nudgeStep = e.shiftKey ? gridSize * 5 : gridSize;
      if (selectedNodeIds.length > 0) {
        if (e.key === "ArrowUp") {
          e.preventDefault();
          onNudge(selectedNodeIds, 0, -nudgeStep);
          return;
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          onNudge(selectedNodeIds, 0, nudgeStep);
          return;
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          onNudge(selectedNodeIds, -nudgeStep, 0);
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          onNudge(selectedNodeIds, nudgeStep, 0);
          return;
        }
      }

      if (e.key === "Escape") {
        onEscape();
        return;
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    enabled, onUndo, onRedo, canUndo, canRedo,
    selectedNodeIds, onSelectAll, onDuplicateSelected, onGroupSelected,
    onNudge, onEscape, onSearch, onCopy, onPaste, onBringToFront, onSendToBack, gridSize,
  ]);
}
