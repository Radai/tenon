import { useState } from "react";
import { CloseIcon, DeleteIcon } from "@tenon/ui";
import type { EdgeRouting, EdgeLineStyle, EdgeMarker, Edge } from "@tenon/core";

const EDGE_COLORS = [
  "#666", "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#3b82f6", "#8b5cf6", "#ec4899",
];

const ROUTING_OPTIONS: { value: EdgeRouting; label: string; icon: React.ReactNode }[] = [
  {
    value: "bezier",
    label: "Curved",
    icon: <svg width="16" height="16" viewBox="0 0 14 14"><path d="M2 12 C2 4, 12 10, 12 2" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
  {
    value: "straight",
    label: "Straight",
    icon: <svg width="16" height="16" viewBox="0 0 14 14"><line x1="2" y1="12" x2="12" y2="2" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
  {
    value: "smoothstep",
    label: "Rounded",
    icon: <svg width="16" height="16" viewBox="0 0 14 14"><path d="M2 12 L2 7 Q2 5 4 5 L10 5 Q12 5 12 3 L12 2" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
  {
    value: "step",
    label: "Orthogonal",
    icon: <svg width="16" height="16" viewBox="0 0 14 14"><path d="M2 12 L2 7 L12 7 L12 2" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
];

const LINE_STYLE_OPTIONS: { value: EdgeLineStyle; label: string; icon: React.ReactNode }[] = [
  {
    value: "solid",
    label: "Solid",
    icon: <svg width="16" height="16" viewBox="0 0 14 14"><line x1="1" y1="7" x2="13" y2="7" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
  {
    value: "dashed",
    label: "Dashed",
    icon: <svg width="16" height="16" viewBox="0 0 14 14"><line x1="1" y1="7" x2="13" y2="7" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 2" /></svg>,
  },
  {
    value: "dotted",
    label: "Dotted",
    icon: <svg width="16" height="16" viewBox="0 0 14 14"><line x1="1" y1="7" x2="13" y2="7" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1.5 2" /></svg>,
  },
];

const MARKER_OPTIONS: { value: EdgeMarker; label: string; icon: React.ReactNode }[] = [
  {
    value: "none",
    label: "None",
    icon: <svg width="16" height="16" viewBox="0 0 14 14"><line x1="3" y1="7" x2="11" y2="7" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
  {
    value: "arrow",
    label: "Arrow",
    icon: <svg width="16" height="16" viewBox="0 0 14 14"><line x1="2" y1="7" x2="10" y2="7" stroke="currentColor" strokeWidth="1.5" /><path d="M7 4l4 3-4 3" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
  {
    value: "arrowclosed",
    label: "Filled",
    icon: <svg width="16" height="16" viewBox="0 0 14 14"><line x1="2" y1="7" x2="10" y2="7" stroke="currentColor" strokeWidth="1.5" /><path d="M7 4l4 3-4 3z" fill="currentColor" stroke="currentColor" strokeWidth="1" /></svg>,
  },
];

interface EdgeInspectorProps {
  edge: Edge;
  sourceId: string;
  onUpdate: (updates: Partial<Pick<Edge, "label" | "routing" | "lineStyle" | "color" | "markerStart" | "markerEnd">>) => Promise<void>;
  onDelete: () => void;
  onClose: () => void;
}

const sectionLabel: React.CSSProperties = {
  fontSize: 11,
  color: "#888",
  marginBottom: 6,
};

const btnRow: React.CSSProperties = {
  display: "flex",
  gap: 4,
  flexWrap: "wrap",
  marginBottom: 16,
};

function OptionButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 5,
        padding: "5px 8px",
        borderRadius: 4,
        background: active ? "#374151" : "transparent",
        border: active ? "1px solid #6b7280" : "1px solid #333",
        color: active ? "#fff" : "#888",
        fontSize: 11,
        cursor: "pointer",
        outline: "none",
      }}
    >
      {icon} {label}
    </button>
  );
}

export function EdgeInspector({
  edge,
  sourceId,
  onUpdate,
  onDelete,
  onClose,
}: EdgeInspectorProps) {
  const [label, setLabel] = useState(edge.label ?? "");
  const routing = edge.routing ?? "bezier";
  const lineStyle = edge.lineStyle ?? "solid";
  const color = edge.color ?? "#666";
  const markerStart = edge.markerStart ?? "none";
  const markerEnd = edge.markerEnd ?? "arrowclosed";

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        right: 0,
        width: 280,
        height: "100%",
        background: "#141414",
        borderLeft: "1px solid #333",
        zIndex: 1010,
        willChange: "transform",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "12px 16px",
          borderBottom: "1px solid #333",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: "#ddd" }}>
          Edge
        </span>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            color: "#888",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
          }}
        >
          <CloseIcon size={16} />
        </button>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: 16 }}>
        <div style={sectionLabel}>Label</div>
        <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onUpdate({ label });
            }}
            onBlur={() => onUpdate({ label })}
            placeholder="Optional label…"
            style={{
              flex: 1,
              background: "#1e1e1e",
              border: "1px solid #444",
              borderRadius: 4,
              padding: "6px 8px",
              color: "#eee",
              fontSize: 12,
              outline: "none",
            }}
          />
        </div>

        <div style={sectionLabel}>Path</div>
        <div style={btnRow}>
          {ROUTING_OPTIONS.map((opt) => (
            <OptionButton
              key={opt.value}
              active={routing === opt.value}
              icon={opt.icon}
              label={opt.label}
              onClick={() => onUpdate({ routing: opt.value })}
            />
          ))}
        </div>

        <div style={sectionLabel}>Line</div>
        <div style={btnRow}>
          {LINE_STYLE_OPTIONS.map((opt) => (
            <OptionButton
              key={opt.value}
              active={lineStyle === opt.value}
              icon={opt.icon}
              label={opt.label}
              onClick={() => onUpdate({ lineStyle: opt.value })}
            />
          ))}
        </div>

        <div style={sectionLabel}>Color</div>
        <div style={{ ...btnRow, gap: 6 }}>
          {EDGE_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => onUpdate({ color: c === "#666" ? "" : c })}
              title={c === "#666" ? "Default" : c}
              style={{
                width: 22,
                height: 22,
                borderRadius: 4,
                backgroundColor: c,
                border: color === c || (c === "#666" && !edge.color)
                  ? "2px solid #fff"
                  : "2px solid #333",
                cursor: "pointer",
                padding: 0,
                outline: "none",
              }}
            />
          ))}
        </div>

        <div style={sectionLabel}>Start</div>
        <div style={btnRow}>
          {MARKER_OPTIONS.map((opt) => (
            <OptionButton
              key={opt.value}
              active={markerStart === opt.value}
              icon={opt.icon}
              label={opt.label}
              onClick={() => onUpdate({ markerStart: opt.value })}
            />
          ))}
        </div>

        <div style={sectionLabel}>End</div>
        <div style={btnRow}>
          {MARKER_OPTIONS.map((opt) => (
            <OptionButton
              key={opt.value}
              active={markerEnd === opt.value}
              icon={opt.icon}
              label={opt.label}
              onClick={() => onUpdate({ markerEnd: opt.value })}
            />
          ))}
        </div>

        <div style={{ fontSize: 10, color: "#555", marginTop: 4 }}>
          {sourceId.slice(0, 8)}… → {edge.target.slice(0, 8)}…
        </div>
      </div>

      <div style={{ padding: "8px 16px", borderTop: "1px solid #333" }}>
        <button
          onClick={onDelete}
          style={{
            width: "100%",
            padding: "6px 0",
            background: "transparent",
            border: "1px solid #7f1d1d",
            borderRadius: 4,
            color: "#ef4444",
            fontSize: 12,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
          }}
        >
          <DeleteIcon size={12} /> Delete edge
        </button>
      </div>
    </div>
  );
}
