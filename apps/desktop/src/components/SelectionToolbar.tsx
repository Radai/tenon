import { useState } from "react";
import type { SchemaDefinition } from "@tenon/core";
import { DeleteIcon, ConvertIcon, PlusIcon, MoveUpIcon, MoveDownIcon } from "@tenon/ui";

const SKETCH_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#3b82f6", "#8b5cf6", "#ec4899", "#6b7280",
];

interface SelectionToolbarProps {
  count: number;
  sketchCount: number;
  schemas: SchemaDefinition[];
  onBulkDelete: () => void;
  onBulkRecolor: (color: string) => void;
  onBulkConvert: (schemaId: string) => void;
  onCreateTypeFromSelection: () => void;
  onBringToFront?: () => void;
  onSendToBack?: () => void;
}

export function SelectionToolbar({
  count,
  sketchCount,
  schemas,
  onBulkDelete,
  onBulkRecolor,
  onBulkConvert,
  onCreateTypeFromSelection,
  onBringToFront,
  onSendToBack,
}: SelectionToolbarProps) {
  const [showColors, setShowColors] = useState(false);
  const [showConvert, setShowConvert] = useState(false);

  const hasSketch = sketchCount > 0;
  const disabledStyle = { opacity: 0.35, cursor: "not-allowed" as const };

  return (
    <div
      style={{
        position: "absolute",
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 20,
        display: "flex",
        alignItems: "center",
        gap: 6,
        background: "rgba(20, 20, 20, 0.95)",
        borderRadius: 8,
        padding: "8px 12px",
        border: "1px solid #444",
        backdropFilter: "blur(8px)",
        boxShadow: "0 4px 16px rgba(0,0,0,0.6)",
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ fontSize: 11, color: "#aaa", fontWeight: 600, marginRight: 4 }}>
        {count} selected
      </span>

      <div style={{ borderLeft: "1px solid #444", height: 20 }} />

      {/* Recolor */}
      <div style={{ position: "relative", ...(hasSketch ? {} : disabledStyle) }}>
        <button
          onClick={hasSketch ? () => { setShowColors(!showColors); setShowConvert(false); } : undefined}
          title={hasSketch ? "Recolor selected sketch nodes" : "Select sketch nodes to recolor"}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 8px",
            background: showColors && hasSketch ? "#374151" : "transparent",
            border: showColors && hasSketch ? "1px solid #6b7280" : "1px solid transparent",
            borderRadius: 4,
            color: "#ccc",
            fontSize: 11,
            cursor: hasSketch ? "pointer" : "not-allowed",
          }}
        >
          <span style={{ width: 10, height: 10, borderRadius: 2, background: "linear-gradient(135deg, #ef4444 25%, #3b82f6 75%)" }} />
          Color
        </button>
        {showColors && hasSketch && (
          <div
            style={{
              position: "absolute",
              bottom: "calc(100% + 6px)",
              left: 0,
              display: "flex",
              gap: 4,
              background: "#1e1e1e",
              borderRadius: 6,
              padding: 6,
              border: "1px solid #444",
            }}
          >
            {SKETCH_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => { onBulkRecolor(c); setShowColors(false); }}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 4,
                  background: c,
                  border: "2px solid transparent",
                  cursor: "pointer",
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Convert / Assign type */}
      <div style={{ position: "relative", ...(hasSketch && schemas.length > 0 ? {} : disabledStyle) }}>
        <button
          onClick={hasSketch && schemas.length > 0 ? () => { setShowConvert(!showConvert); setShowColors(false); } : undefined}
          title={hasSketch ? (schemas.length > 0 ? "Convert selected to type" : "Create a type first") : "Select sketch nodes to convert"}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 8px",
            background: showConvert && hasSketch ? "#374151" : "transparent",
            border: showConvert && hasSketch ? "1px solid #6b7280" : "1px solid transparent",
            borderRadius: 4,
            color: "#ccc",
            fontSize: 11,
            cursor: hasSketch && schemas.length > 0 ? "pointer" : "not-allowed",
          }}
        >
          <ConvertIcon size={12} /> Convert
        </button>
        {showConvert && hasSketch && (
          <div
            style={{
              position: "absolute",
              bottom: "calc(100% + 6px)",
              left: 0,
              minWidth: 140,
              background: "#1e1e1e",
              borderRadius: 6,
              padding: "4px 0",
              border: "1px solid #444",
            }}
          >
            {schemas.map((s) => (
              <button
                key={s.id}
                onClick={() => { onBulkConvert(s.id); setShowConvert(false); }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  width: "100%",
                  padding: "5px 10px",
                  background: "transparent",
                  border: "none",
                  color: "#ccc",
                  fontSize: 11,
                  cursor: "pointer",
                  textAlign: "left",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
              >
                <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Create type from selection */}
      <button
        onClick={hasSketch ? onCreateTypeFromSelection : undefined}
        title={hasSketch ? "Create new type from selected sketch nodes" : "Select sketch nodes to create type"}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          padding: "4px 8px",
          background: "transparent",
          border: "1px solid transparent",
          borderRadius: 4,
          color: "#ccc",
          fontSize: 11,
          cursor: hasSketch ? "pointer" : "not-allowed",
          ...(hasSketch ? {} : disabledStyle),
        }}
        onMouseEnter={hasSketch ? (e) => { e.currentTarget.style.background = "#374151"; } : undefined}
        onMouseLeave={hasSketch ? (e) => { e.currentTarget.style.background = "transparent"; } : undefined}
      >
        <PlusIcon size={12} /> New Type
      </button>

      <div style={{ borderLeft: "1px solid #444", height: 20 }} />

      {onBringToFront && (
        <button
          onClick={onBringToFront}
          title="Bring to front (⌘])"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 8px",
            background: "transparent",
            border: "1px solid transparent",
            borderRadius: 4,
            color: "#ccc",
            fontSize: 11,
            cursor: "pointer",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "#374151"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
        >
          <MoveUpIcon size={12} /> Front
        </button>
      )}
      {onSendToBack && (
        <button
          onClick={onSendToBack}
          title="Send to back (⌘[)"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 8px",
            background: "transparent",
            border: "1px solid transparent",
            borderRadius: 4,
            color: "#ccc",
            fontSize: 11,
            cursor: "pointer",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "#374151"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
        >
          <MoveDownIcon size={12} /> Back
        </button>
      )}

      <div style={{ borderLeft: "1px solid #444", height: 20 }} />

      {/* Delete */}
      <button
        onClick={onBulkDelete}
        title="Delete selected nodes"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          padding: "4px 8px",
          background: "transparent",
          border: "1px solid transparent",
          borderRadius: 4,
          color: "#ef4444",
          fontSize: 11,
          cursor: "pointer",
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "#374151"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        <DeleteIcon size={12} /> Delete
      </button>
    </div>
  );
}
