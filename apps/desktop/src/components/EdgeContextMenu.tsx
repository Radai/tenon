import { useEffect, useRef } from "react";
import { EditIcon, DeleteIcon, SearchIcon } from "@tenon/ui";

interface EdgeContextMenuProps {
  position: { x: number; y: number };
  sourceName: string;
  targetName: string;
  onEdit: () => void;
  onDelete: () => void;
  onGoToSource: () => void;
  onGoToTarget: () => void;
  onClose: () => void;
}

const menuStyle: React.CSSProperties = {
  position: "fixed",
  zIndex: 100,
  background: "#1e1e1e",
  border: "1px solid #444",
  borderRadius: 6,
  padding: "4px 0",
  minWidth: 160,
  boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
};

const itemStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  width: "100%",
  padding: "6px 12px",
  background: "transparent",
  border: "none",
  color: "#ccc",
  fontSize: 12,
  cursor: "pointer",
  textAlign: "left",
};

export function EdgeContextMenu({
  position,
  sourceName,
  targetName,
  onEdit,
  onDelete,
  onGoToSource,
  onGoToTarget,
  onClose,
}: EdgeContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as HTMLElement)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClick, true);
    return () => document.removeEventListener("mousedown", handleClick, true);
  }, [onClose]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div ref={menuRef} style={{ ...menuStyle, left: position.x, top: position.y }}>
      <button
        style={itemStyle}
        onClick={() => { onGoToSource(); onClose(); }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        <SearchIcon size={14} /> Go to source: {sourceName || "Untitled"}
      </button>
      <button
        style={itemStyle}
        onClick={() => { onGoToTarget(); onClose(); }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        <SearchIcon size={14} /> Go to target: {targetName || "Untitled"}
      </button>
      <div style={{ height: 1, background: "#333", margin: "4px 0" }} />
      <button
        style={itemStyle}
        onClick={onEdit}
        onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        <EditIcon size={14} /> Edit edge
      </button>
      <div style={{ height: 1, background: "#333", margin: "4px 0" }} />
      <button
        style={{ ...itemStyle, color: "#ef4444" }}
        onClick={onDelete}
        onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        <DeleteIcon size={14} /> Delete edge
      </button>
    </div>
  );
}
