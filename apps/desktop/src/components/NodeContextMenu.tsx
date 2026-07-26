import { useEffect, useRef } from "react";
import type { SchemaDefinition } from "@tenon/core";
import { EditIcon, ConvertIcon, DeleteIcon, SpaceIcon, UngroupIcon, MoveUpIcon, MoveDownIcon } from "@tenon/ui";

export interface SpaceTarget {
  id: string;
  name: string;
}

interface NodeContextMenuProps {
  position: { x: number; y: number };
  isSketch: boolean;
  isSpace: boolean;
  isGroup: boolean;
  currentTypeId: string;
  currentSpaceId: string | null;
  schemas: SchemaDefinition[];
  spaceTargets: SpaceTarget[];
  onEdit: () => void;
  onConvert: (schemaId: string) => void;
  onMoveToSpace: (spaceId: string | null) => void;
  onUngroup?: () => void;
  onBringToFront?: () => void;
  onSendToBack?: () => void;
  onDelete: () => void;
  onClose: () => void;
}

const menuStyle: React.CSSProperties = {
  position: "fixed",
  zIndex: 100,
  background: "#1e1e1e",
  border: "1px solid #444",
  borderRadius: 6,
  padding: "4px 0",
  minWidth: 180,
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

const dividerStyle: React.CSSProperties = {
  height: 1,
  background: "#333",
  margin: "4px 0",
};

export function NodeContextMenu({
  position,
  isSketch,
  isSpace,
  isGroup,
  currentTypeId,
  currentSpaceId,
  schemas,
  spaceTargets,
  onEdit,
  onConvert,
  onMoveToSpace,
  onUngroup,
  onBringToFront,
  onSendToBack,
  onDelete,
  onClose,
}: NodeContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const targets = schemas.filter((s) => s.id !== currentTypeId);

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
        onClick={onEdit}
        onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        <EditIcon size={14} /> Edit
      </button>

      {(onBringToFront || onSendToBack) && (
        <>
          <div style={dividerStyle} />
          {onBringToFront && (
            <button
              style={itemStyle}
              onClick={() => { onBringToFront(); onClose(); }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <MoveUpIcon size={14} /> Bring to Front
            </button>
          )}
          {onSendToBack && (
            <button
              style={itemStyle}
              onClick={() => { onSendToBack(); onClose(); }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <MoveDownIcon size={14} /> Send to Back
            </button>
          )}
        </>
      )}

      {targets.length > 0 && !isSpace && (
        <>
          <div style={dividerStyle} />
          <div style={{ padding: "4px 12px", fontSize: 10, color: "#666", textTransform: "uppercase", letterSpacing: 1, display: "flex", alignItems: "center", gap: 6 }}>
            <ConvertIcon size={12} /> {isSketch ? "Convert to type" : "Change type"}
          </div>
          {targets.map((s) => (
            <button
              key={s.id}
              style={itemStyle}
              onClick={() => onConvert(s.id)}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
              {s.label}
            </button>
          ))}
        </>
      )}

      {(spaceTargets.length > 0 || currentSpaceId) && (
        <>
          <div style={dividerStyle} />
          <div style={{ padding: "4px 12px", fontSize: 10, color: "#666", textTransform: "uppercase", letterSpacing: 1, display: "flex", alignItems: "center", gap: 6 }}>
            <SpaceIcon size={12} /> Move to space
          </div>
          {currentSpaceId && (
            <button
              style={itemStyle}
              onClick={() => onMoveToSpace(null)}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <span style={{ fontSize: 10, color: "#888" }}>↑</span> Move to parent
            </button>
          )}
          {spaceTargets.map((b) => (
            <button
              key={b.id}
              style={itemStyle}
              onClick={() => onMoveToSpace(b.id)}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <span style={{ width: 8, height: 8, borderRadius: 2, background: "#8b5cf6", flexShrink: 0 }} />
              {b.name}
            </button>
          ))}
        </>
      )}

      {isGroup && onUngroup && (
        <>
          <div style={dividerStyle} />
          <button
            style={itemStyle}
            onClick={onUngroup}
            onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
          >
            <UngroupIcon size={14} /> Ungroup
          </button>
        </>
      )}

      <div style={dividerStyle} />
      <button
        style={{ ...itemStyle, color: "#ef4444" }}
        onClick={onDelete}
        onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        <DeleteIcon size={14} /> Delete
      </button>
    </div>
  );
}
