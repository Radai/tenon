import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SchemaDefinition, TenonRecord } from "@tenon/core";
import { SearchIcon } from "@tenon/ui";

interface SearchResult {
  record: TenonRecord;
  schema: SchemaDefinition;
  name: string;
}

interface SearchOverlayProps {
  records: { record: TenonRecord; schema: SchemaDefinition }[];
  onSelect: (recordId: string) => void;
  onClose: () => void;
}

function getRecordName(record: TenonRecord, schema: SchemaDefinition): string {
  const nameField = schema.fields.find((f) => f.type === "string");
  if (nameField) {
    const val = record[nameField.id];
    if (typeof val === "string" && val.length > 0) return val;
  }
  return "";
}

function fuzzyMatch(query: string, target: string): boolean {
  const q = query.toLowerCase();
  const t = target.toLowerCase();
  if (t.includes(q)) return true;
  let qi = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) qi++;
  }
  return qi === q.length;
}

function fuzzyScore(query: string, target: string): number {
  const q = query.toLowerCase();
  const t = target.toLowerCase();
  if (t === q) return 3;
  if (t.startsWith(q)) return 2;
  if (t.includes(q)) return 1;
  return 0;
}

export function SearchOverlay({ records, onSelect, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const results = useMemo((): SearchResult[] => {
    if (!query.trim()) {
      return records
        .map((r) => ({ record: r.record, schema: r.schema, name: getRecordName(r.record, r.schema) || "Untitled" }))
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 50);
    }
    return records
      .map((r) => {
        const name = getRecordName(r.record, r.schema) || "Untitled";
        return { record: r.record, schema: r.schema, name };
      })
      .filter((r) => fuzzyMatch(query, r.name))
      .sort((a, b) => fuzzyScore(query, b.name) - fuzzyScore(query, a.name) || a.name.localeCompare(b.name))
      .slice(0, 50);
  }, [records, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const el = listRef.current?.children[selectedIndex] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  const handleSelect = useCallback(
    (id: string) => {
      onSelect(id);
      onClose();
    },
    [onSelect, onClose],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        const r = results[selectedIndex];
        if (r) handleSelect(r.record.$id);
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    },
    [results, selectedIndex, handleSelect, onClose],
  );

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 75,
        background: "rgba(0,0,0,0.3)",
      }}
      onClick={onClose}
    >
      <div
        style={{
          position: "absolute",
          top: 60,
          left: "50%",
          transform: "translateX(-50%)",
          width: 400,
          maxHeight: 420,
          background: "#1a1a1a",
          border: "1px solid #444",
          borderRadius: 10,
          overflow: "hidden",
          boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          display: "flex",
          flexDirection: "column",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", padding: "10px 14px", gap: 8, borderBottom: "1px solid #333" }}>
          <SearchIcon size={16} style={{ color: "#888", flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search nodes…"
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              color: "#eee",
              fontSize: 14,
            }}
          />
          {query && (
            <span style={{ fontSize: 11, color: "#666", flexShrink: 0 }}>
              {results.length} result{results.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        <div
          ref={listRef}
          style={{
            overflowY: "auto",
            maxHeight: 340,
            padding: "4px 0",
          }}
        >
          {results.length === 0 && query.trim() && (
            <div style={{ padding: "16px 14px", color: "#666", fontSize: 13, textAlign: "center" }}>
              No matches
            </div>
          )}
          {results.map((r, i) => {
            const color = r.record.$type === "__sketch"
              ? (r.record.color as string) || r.schema.color
              : r.schema.color;
            const typeName = r.schema.label;
            return (
              <button
                key={r.record.$id}
                onClick={() => handleSelect(r.record.$id)}
                onMouseEnter={() => setSelectedIndex(i)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  padding: "8px 14px",
                  background: i === selectedIndex ? "#2a2a2a" : "transparent",
                  border: "none",
                  color: "#ddd",
                  fontSize: 13,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: color,
                    flexShrink: 0,
                  }}
                />
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {r.name}
                </span>
                <span style={{ fontSize: 11, color: "#666", flexShrink: 0 }}>
                  {typeName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
