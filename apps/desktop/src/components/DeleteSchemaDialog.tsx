import type { SchemaDefinition } from "@tenon/core";

interface DeleteSchemaDialogProps {
  schema: SchemaDefinition;
  recordCount: number;
  onConvertToSketch: () => void;
  onDeleteAll: () => void;
  onCancel: () => void;
}

export function DeleteSchemaDialog({
  schema,
  recordCount,
  onConvertToSketch,
  onDeleteAll,
  onCancel,
}: DeleteSchemaDialogProps) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0, 0, 0, 0.6)",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div
        style={{
          background: "#1e1e1e",
          border: "1px solid #444",
          borderRadius: 8,
          padding: 24,
          width: 380,
          boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <span style={{ width: 12, height: 12, borderRadius: 3, background: schema.color }} />
          <span style={{ fontSize: 15, fontWeight: 600, color: "#eee" }}>
            Delete "{schema.label}"?
          </span>
        </div>

        <p style={{ fontSize: 13, color: "#aaa", marginBottom: 20, lineHeight: 1.5 }}>
          {recordCount === 0
            ? "This type has no records. It will be removed."
            : `${recordCount} ${recordCount === 1 ? "record" : "records"} will be affected.`}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {recordCount > 0 && (
            <button
              onClick={onConvertToSketch}
              style={{
                padding: "8px 12px",
                background: "#2563eb",
                border: "none",
                borderRadius: 6,
                color: "#fff",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              Convert {recordCount} {recordCount === 1 ? "record" : "records"} to sketch nodes
              <span style={{ display: "block", fontSize: 11, fontWeight: 400, opacity: 0.8, marginTop: 2 }}>
                Nodes keep their name and stay on canvas
              </span>
            </button>
          )}
          <button
            onClick={onDeleteAll}
            style={{
              padding: "8px 12px",
              background: "transparent",
              border: "1px solid #7f1d1d",
              borderRadius: 6,
              color: "#ef4444",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            {recordCount > 0
              ? `Delete type and all ${recordCount} ${recordCount === 1 ? "record" : "records"}`
              : "Delete type"}
          </button>
          <button
            onClick={onCancel}
            style={{
              padding: "8px 12px",
              background: "transparent",
              border: "1px solid #444",
              borderRadius: 6,
              color: "#999",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
