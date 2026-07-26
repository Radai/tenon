/**
 * Schema-typed node renderer for xyflow.
 *
 * Renders a colored card showing:
 * - Type badge (colored header)
 * - Record ID (truncated ULID)
 * - First 2 field values as preview
 *
 * Intentionally minimal for the spike — real version will
 * come from @tenon/ui in Phase 3.
 */

import { createContext, memo, useContext, type CSSProperties } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";

export const ZoomLevelContext = createContext<number>(1);

interface SchemaNodeData {
  typeDef: {
    id: string;
    label: string;
    color: string;
    fields: string[];
  };
  recordId: string;
  fieldValues: Record<string, string>;
}

const containStyle: CSSProperties = {
  contain: "strict",
  contentVisibility: "auto",
  containIntrinsicSize: "120px 40px",
} as CSSProperties;

const liteStyle: CSSProperties = {
  ...containStyle,
  background: "#1e1e1e",
  borderRadius: 4,
  minWidth: 120,
  padding: "4px 8px",
  fontFamily: "monospace",
  fontSize: 10,
  color: "#ccc",
  overflow: "hidden",
};

export const SchemaNodeLite = memo(function SchemaNodeLite({
  data,
}: NodeProps & { data: SchemaNodeData }) {
  const { typeDef, recordId } = data;
  return (
    <div style={{ ...liteStyle, borderTop: `3px solid ${typeDef.color}` }}>
      <div style={{ fontWeight: "bold", fontSize: 9, color: typeDef.color }}>
        {typeDef.label}
      </div>
      <div style={{ color: "#666", fontSize: 8 }}>{recordId.slice(0, 10)}</div>
    </div>
  );
});

export const SchemaNodeLOD = memo(function SchemaNodeLOD({
  data,
}: NodeProps & { data: SchemaNodeData }) {
  const zoom = useContext(ZoomLevelContext);
  if (zoom < 0.35) {
    const { typeDef } = data;
    return (
      <div style={{
        ...containStyle,
        background: typeDef.color,
        width: 120,
        height: 20,
        borderRadius: 3,
      } as CSSProperties} />
    );
  }
  if (zoom < 0.7) {
    return <SchemaNodeLiteInner data={data} />;
  }
  return <SchemaNodeFullInner data={data} />;
});

function SchemaNodeLiteInner({ data }: { data: SchemaNodeData }) {
  const { typeDef, recordId } = data;
  return (
    <div style={{ ...liteStyle, borderTop: `3px solid ${typeDef.color}` }}>
      <div style={{ fontWeight: "bold", fontSize: 9, color: typeDef.color }}>
        {typeDef.label}
      </div>
      <div style={{ color: "#666", fontSize: 8 }}>{recordId.slice(0, 10)}</div>
    </div>
  );
}

function SchemaNodeFullInner({ data }: { data: SchemaNodeData }) {
  const { typeDef, recordId, fieldValues } = data;
  const previewFields = typeDef.fields.slice(0, 2);
  return (
    <div
      style={{
        ...containStyle,
        background: "#1e1e1e",
        border: `2px solid ${typeDef.color}`,
        borderRadius: 6,
        minWidth: 160,
        fontFamily: "monospace",
        fontSize: 11,
        overflow: "hidden",
        containIntrinsicSize: "160px 80px",
      } as CSSProperties}
    >
      <Handle type="target" position={Position.Top} />
      <div
        style={{
          background: typeDef.color,
          color: "#fff",
          padding: "3px 8px",
          fontSize: 10,
          fontWeight: "bold",
          textTransform: "uppercase",
          letterSpacing: 1,
        }}
      >
        {typeDef.label}
      </div>
      <div style={{ padding: "6px 8px", color: "#ccc" }}>
        <div style={{ color: "#888", fontSize: 9, marginBottom: 4 }}>
          {recordId.slice(0, 10)}…
        </div>
        {previewFields.map((f) => (
          <div key={f} style={{ marginBottom: 2 }}>
            <span style={{ color: "#888" }}>{f}: </span>
            <span>{fieldValues[f] ?? "—"}</span>
          </div>
        ))}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

export const SchemaNode = memo(function SchemaNode({
  data,
}: NodeProps & { data: SchemaNodeData }) {
  const { typeDef, recordId, fieldValues } = data;
  const previewFields = typeDef.fields.slice(0, 2);

  return (
    <div
      style={{
        ...containStyle,
        background: "#1e1e1e",
        border: `2px solid ${typeDef.color}`,
        borderRadius: 6,
        minWidth: 160,
        fontFamily: "monospace",
        fontSize: 11,
        overflow: "hidden",
        containIntrinsicSize: "160px 80px",
      } as CSSProperties}
    >
      <Handle type="target" position={Position.Top} />

      {/* Type header */}
      <div
        style={{
          background: typeDef.color,
          color: "#fff",
          padding: "3px 8px",
          fontSize: 10,
          fontWeight: "bold",
          textTransform: "uppercase",
          letterSpacing: 1,
        }}
      >
        {typeDef.label}
      </div>

      {/* Body */}
      <div style={{ padding: "6px 8px", color: "#ccc" }}>
        <div style={{ color: "#888", fontSize: 9, marginBottom: 4 }}>
          {recordId.slice(0, 10)}…
        </div>
        {previewFields.map((f) => (
          <div key={f} style={{ marginBottom: 2 }}>
            <span style={{ color: "#888" }}>{f}: </span>
            <span>{fieldValues[f] ?? "—"}</span>
          </div>
        ))}
      </div>

      <Handle type="source" position={Position.Bottom} />
    </div>
  );
});
