import { useCallback, useMemo, useState } from "react";
import type { SchemaDefinition, TenonRecord } from "@tenon/core";
import { SKETCH_SCHEMA_ID, SPACE_SCHEMA_ID, TEXT_SCHEMA_ID, IMAGE_SCHEMA_ID, LINK_SCHEMA_ID, GROUP_SCHEMA_ID, PAGE_SCHEMA_ID } from "@tenon/core";
import { SearchIcon, CloseIcon } from "@tenon/ui";

interface FilterBarProps {
  records: { record: TenonRecord; schema: SchemaDefinition }[];
  schemas: SchemaDefinition[];
  onFilterChange: (matchingIds: Set<string> | null) => void;
  onClose: () => void;
}

function getRecordName(record: TenonRecord, schema: SchemaDefinition): string {
  const nameField = schema.fields.find((f) => f.type === "string");
  if (!nameField) return "";
  const val = record[nameField.id];
  return typeof val === "string" ? val : "";
}

const BUILTIN_TYPES: Record<string, string> = {
  [SKETCH_SCHEMA_ID]: "Sketch",
  [SPACE_SCHEMA_ID]: "Space",
  [TEXT_SCHEMA_ID]: "Text",
  [IMAGE_SCHEMA_ID]: "Image",
  [LINK_SCHEMA_ID]: "Link",
  [GROUP_SCHEMA_ID]: "Group",
  [PAGE_SCHEMA_ID]: "Page",
};

export function FilterBar({ records, schemas, onFilterChange, onClose }: FilterBarProps) {
  const [nameQuery, setNameQuery] = useState("");
  const [excludedTypes, setExcludedTypes] = useState<Set<string>>(new Set());

  const availableTypes = useMemo(() => {
    const typesInUse = new Set(records.map((r) => r.record.$type));
    const result: { id: string; label: string; color: string; count: number }[] = [];
    for (const typeId of typesInUse) {
      const schema = schemas.find((s) => s.id === typeId);
      const builtin = BUILTIN_TYPES[typeId];
      result.push({
        id: typeId,
        label: schema?.label ?? builtin ?? typeId.slice(0, 8),
        color: schema?.color ?? "#888",
        count: records.filter((r) => r.record.$type === typeId).length,
      });
    }
    return result.sort((a, b) => a.label.localeCompare(b.label));
  }, [records, schemas]);

  const applyFilter = useCallback(
    (query: string, excluded: Set<string>) => {
      const q = query.toLowerCase().trim();
      if (!q && excluded.size === 0) {
        onFilterChange(null);
        return;
      }
      const matching = new Set<string>();
      for (const { record, schema } of records) {
        if (excluded.has(record.$type)) continue;
        if (q) {
          const name = getRecordName(record, schema).toLowerCase();
          if (!name.includes(q)) continue;
        }
        matching.add(record.$id);
      }
      onFilterChange(matching);
    },
    [records, onFilterChange],
  );

  const handleNameChange = useCallback(
    (value: string) => {
      setNameQuery(value);
      applyFilter(value, excludedTypes);
    },
    [excludedTypes, applyFilter],
  );

  const toggleType = useCallback(
    (typeId: string) => {
      setExcludedTypes((prev) => {
        const next = new Set(prev);
        if (next.has(typeId)) next.delete(typeId);
        else next.add(typeId);
        applyFilter(nameQuery, next);
        return next;
      });
    },
    [nameQuery, applyFilter],
  );

  return (
    <div
      style={{
        position: "absolute",
        top: 8,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 20,
        background: "rgba(0,0,0,0.9)",
        borderRadius: 8,
        border: "1px solid #444",
        padding: "8px 12px",
        display: "flex",
        alignItems: "center",
        gap: 8,
        maxWidth: "80%",
        flexWrap: "wrap",
      }}
    >
      <SearchIcon size={14} style={{ color: "#888", flexShrink: 0 }} />
      <input
        type="text"
        value={nameQuery}
        onChange={(e) => handleNameChange(e.target.value)}
        placeholder="Filter by name…"
        autoFocus
        style={{
          background: "transparent",
          border: "none",
          outline: "none",
          color: "#ddd",
          fontSize: 12,
          width: 120,
        }}
      />
      <div style={{ width: 1, height: 16, background: "#444" }} />
      {availableTypes.map((t) => {
        const active = !excludedTypes.has(t.id);
        return (
          <button
            key={t.id}
            onClick={() => toggleType(t.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "2px 8px",
              borderRadius: 4,
              border: "1px solid",
              borderColor: active ? t.color : "#555",
              background: active ? `${t.color}22` : "transparent",
              color: active ? "#ddd" : "#666",
              fontSize: 11,
              cursor: "pointer",
              opacity: active ? 1 : 0.5,
              whiteSpace: "nowrap",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: 2,
                background: active ? t.color : "#555",
              }}
            />
            {t.label} ({t.count})
          </button>
        );
      })}
      <button
        onClick={() => {
          onFilterChange(null);
          onClose();
        }}
        style={{
          background: "none",
          border: "none",
          color: "#888",
          cursor: "pointer",
          padding: 2,
          display: "flex",
          marginLeft: "auto",
        }}
      >
        <CloseIcon size={14} />
      </button>
    </div>
  );
}
