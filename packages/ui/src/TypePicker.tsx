import type { SchemaDefinition } from "@tenon/core";

export interface TypePickerProps {
  schemas: SchemaDefinition[];
  position: { x: number; y: number };
  onSelect: (schema: SchemaDefinition) => void;
  onClose: () => void;
}

export function TypePicker({ schemas, position, onSelect, onClose }: TypePickerProps) {
  if (schemas.length === 0) return null;

  return (
    <>
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 999,
        }}
        onClick={onClose}
      />
      <div
        style={{
          position: "fixed",
          left: position.x,
          top: position.y,
          zIndex: 1000,
          background: "#1e1e1e",
          border: "1px solid #444",
          borderRadius: 6,
          padding: 4,
          minWidth: 140,
          boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
        }}
      >
        <div
          style={{
            padding: "4px 8px",
            fontSize: 10,
            color: "#888",
            textTransform: "uppercase",
            letterSpacing: 1,
          }}
        >
          Create…
        </div>
        {schemas.map((s) => (
          <button
            key={s.id}
            onClick={() => onSelect(s)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              width: "100%",
              padding: "6px 8px",
              background: "transparent",
              border: "none",
              color: "#ccc",
              fontSize: 12,
              cursor: "pointer",
              borderRadius: 4,
              textAlign: "left",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = "#333";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = "transparent";
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                background: s.color,
                flexShrink: 0,
              }}
            />
            {s.label}
          </button>
        ))}
      </div>
    </>
  );
}
