import { useEffect, useRef, useState } from "react";

interface EdgeLabelEditorProps {
  position: { x: number; y: number };
  currentLabel: string;
  onSave: (label: string) => void;
  onClose: () => void;
}

export function EdgeLabelEditor({
  position,
  currentLabel,
  onSave,
  onClose,
}: EdgeLabelEditorProps) {
  const [label, setLabel] = useState(currentLabel);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as HTMLElement)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [onClose]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      onSave(label);
    } else if (e.key === "Escape") {
      onClose();
    }
  }

  return (
    <div
      ref={containerRef}
      style={{
        position: "fixed",
        left: position.x - 100,
        top: position.y - 16,
        zIndex: 100,
        display: "flex",
        gap: 4,
        alignItems: "center",
      }}
    >
      <input
        ref={inputRef}
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Edge label…"
        style={{
          width: 180,
          background: "#1e1e1e",
          border: "1px solid #555",
          borderRadius: 4,
          padding: "5px 8px",
          color: "#eee",
          fontSize: 12,
          outline: "none",
          boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
        }}
      />
      <button
        onClick={() => onSave(label)}
        style={{
          padding: "5px 10px",
          background: "#2563eb",
          border: "none",
          borderRadius: 4,
          color: "#fff",
          fontSize: 11,
          cursor: "pointer",
          boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
        }}
      >
        Save
      </button>
    </div>
  );
}
