import { useState, useEffect, useCallback, useMemo } from "react";
import type { TenonRecord, FieldType } from "@tenon/core";
import { CellRenderer } from "@tenon/ui";
import { useProject } from "../context/ProjectContext";

interface EnrichedRecord extends TenonRecord {
  $schemaLabel: string;
  $schemaColor: string;
}

interface UnionField {
  id: string;
  type: FieldType;
  label: string;
  disambiguated: boolean;
  schemas: string[];
}

export function AllRecordsView() {
  const { state } = useProject();
  const [records, setRecords] = useState<EnrichedRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const userSchemas = useMemo(
    () => (state?.schemas ?? []).filter((s) => s.exportable),
    [state?.schemas],
  );

  const loadAll = useCallback(async () => {
    if (!state) return;
    setLoading(true);
    const all: EnrichedRecord[] = [];
    for (const schema of userSchemas) {
      const recs = await state.project.listRecords(schema.id);
      for (const rec of recs) {
        all.push({
          ...rec,
          $schemaLabel: schema.label,
          $schemaColor: schema.color,
        });
      }
    }
    setRecords(all);
    setLoading(false);
  }, [state, userSchemas]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const unionFields = useMemo((): UnionField[] => {
    const seen = new Map<string, { id: string; type: FieldType; label: string; schemas: string[] }>();
    for (const schema of userSchemas) {
      for (const field of schema.fields) {
        const key = `${field.id}:${field.type}`;
        const existing = seen.get(key);
        if (existing) {
          existing.schemas.push(schema.label);
        } else {
          seen.set(key, {
            id: field.id,
            type: field.type as FieldType,
            label: field.label,
            schemas: [schema.label],
          });
        }
      }
    }
    const idCounts = new Map<string, number>();
    for (const entry of seen.values()) {
      idCounts.set(entry.id, (idCounts.get(entry.id) ?? 0) + 1);
    }
    return Array.from(seen.values()).map((entry) => ({
      ...entry,
      disambiguated: (idCounts.get(entry.id) ?? 0) > 1,
    }));
  }, [userSchemas]);

  const filteredRecords = useMemo(() => {
    let result = records;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((rec) => {
        const schema = userSchemas.find((s) => s.id === rec.$type);
        if (!schema) return false;
        return schema.fields.some((f) => {
          const val = rec[f.id];
          return typeof val === "string" && val.toLowerCase().includes(q);
        });
      });
    }
    if (sortCol) {
      result = [...result].sort((a, b) => {
        const av = sortCol === "_type" ? a.$schemaLabel : a[sortCol];
        const bv = sortCol === "_type" ? b.$schemaLabel : b[sortCol];
        const cmp = String(av ?? "").localeCompare(String(bv ?? ""));
        return sortDir === "asc" ? cmp : -cmp;
      });
    }
    return result;
  }, [records, search, userSchemas, sortCol, sortDir]);

  function handleSort(col: string) {
    if (sortCol === col) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold">All Records</h2>
          <span className="text-xs text-neutral-500">
            {records.length} record{records.length !== 1 ? "s" : ""}
          </span>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search…"
          className="rounded border border-neutral-700 bg-transparent px-2 py-1 text-xs text-neutral-300 outline-none placeholder:text-neutral-600 focus:border-neutral-500"
          style={{ width: 180 }}
        />
      </div>

      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-neutral-500">
            Loading...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-neutral-500">
            {search.trim() ? "No matching records" : "No records yet"}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-neutral-900">
              <tr>
                <th
                  className="border-b border-neutral-800 px-3 py-2 text-left text-xs font-medium text-neutral-400"
                  style={{ width: 120 }}
                  onClick={() => handleSort("_type")}
                  role="button"
                >
                  <span className="flex items-center gap-1">
                    Type
                    {sortCol === "_type" && (sortDir === "asc" ? " ↑" : " ↓")}
                  </span>
                </th>
                {unionFields.map((uf) => {
                  const colId = uf.disambiguated ? `${uf.id}__${uf.schemas[0]}` : uf.id;
                  return (
                    <th
                      key={colId}
                      className="border-b border-neutral-800 px-3 py-2 text-left text-xs font-medium text-neutral-400"
                      style={{ width: columnSize(uf.type) }}
                      onClick={() => handleSort(uf.id)}
                      role="button"
                    >
                      <span className="flex items-center gap-1">
                        {uf.disambiguated ? `${uf.label} (${uf.schemas.join(", ")})` : uf.label}
                        {sortCol === uf.id && (sortDir === "asc" ? " ↑" : " ↓")}
                      </span>
                    </th>
                  );
                })}
                <th
                  className="border-b border-neutral-800 px-3 py-2 text-left text-xs font-medium text-neutral-400"
                  style={{ width: 100 }}
                >
                  ID
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((rec) => (
                <tr key={rec.$id} className="border-b border-neutral-800/50 hover:bg-neutral-800/30">
                  <td className="px-3 py-1.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: rec.$schemaColor }}
                      />
                      <span className="text-xs">{rec.$schemaLabel}</span>
                    </div>
                  </td>
                  {unionFields.map((uf) => {
                    const colId = uf.disambiguated ? `${uf.id}__${uf.schemas[0]}` : uf.id;
                    const val = rec[uf.id];
                    return (
                      <td key={colId} className="px-3 py-1.5">
                        {val === null || val === undefined ? (
                          <span className="text-neutral-700">—</span>
                        ) : (
                          <CellRenderer value={val} fieldType={uf.type} />
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-1.5">
                    <span className="font-mono text-xs text-neutral-600">
                      {rec.$id.slice(-8)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function columnSize(type: string): number {
  switch (type) {
    case "boolean": return 80;
    case "number": return 100;
    case "date": return 120;
    case "enum": return 120;
    case "tags": return 180;
    case "reference": return 140;
    case "rich-text": return 250;
    default: return 180;
  }
}
