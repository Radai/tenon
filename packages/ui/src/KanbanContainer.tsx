import { useCallback, useEffect, useState } from "react";
import type {
  SchemaDefinition,
  TenonRecord,
  ViewFile,
  FieldDefinition,
} from "@tenon/core";
import { KanbanView } from "./KanbanView";
import { RecordInspector } from "./RecordInspector";
import type { KanbanColumn, KanbanRecord } from "./KanbanView";
import { useProject } from "./ProjectContext";

interface KanbanContainerProps {
  view: ViewFile;
}

function buildColumns(
  records: KanbanRecord[],
  field: FieldDefinition,
  referenceNames: Map<string, string>,
): KanbanColumn[] {
  if (field.type === "enum" && field.options) {
    const columns: KanbanColumn[] = field.options.map((opt) => ({
      value: opt,
      label: opt,
      records: [],
    }));
    const unsetColumn: KanbanColumn = { value: null, label: "Unset", records: [] };

    for (const item of records) {
      const val = item.record[field.id];
      if (val === null || val === undefined) {
        unsetColumn.records.push(item);
      } else {
        const col = columns.find((c) => c.value === val);
        if (col) col.records.push(item);
        else unsetColumn.records.push(item);
      }
    }

    if (unsetColumn.records.length > 0) columns.push(unsetColumn);
    return columns;
  }

  if (field.type === "reference") {
    const valueSet = new Map<string | null, KanbanRecord[]>();
    for (const item of records) {
      const val = item.record[field.id] as string | null;
      const key = val ?? null;
      const list = valueSet.get(key);
      if (list) list.push(item);
      else valueSet.set(key, [item]);
    }

    const columns: KanbanColumn[] = [];
    for (const [key, recs] of valueSet) {
      if (key === null) continue;
      columns.push({
        value: key,
        label: referenceNames.get(key) ?? key.slice(0, 10),
        records: recs,
      });
    }
    columns.sort((a, b) => a.label.localeCompare(b.label));

    const nullRecs = valueSet.get(null);
    if (nullRecs && nullRecs.length > 0) {
      columns.push({ value: null, label: "Unset", records: nullRecs });
    }

    return columns;
  }

  return [{ value: null, label: "All", records }];
}

export function KanbanContainer({ view }: KanbanContainerProps) {
  const { state, reloadProject } = useProject();
  const [records, setRecords] = useState<KanbanRecord[]>([]);
  const [referenceNames, setReferenceNames] = useState<Map<string, string>>(new Map());
  const [inspecting, setInspecting] = useState<{
    record: TenonRecord;
    schema: SchemaDefinition;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const schema = state?.schemas.find((s) => s.id === view.schemaId) ?? null;
  const groupByField = schema?.fields.find((f) => f.id === view.groupBy) ?? null;

  useEffect(() => {
    if (!state || !schema) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const recs = await state.project.listRecords(schema.id);
        if (cancelled) return;

        const items: KanbanRecord[] = recs.map((r) => ({ record: r, schema }));

        if (groupByField?.type === "reference" && groupByField.target) {
          const targetSchema = state.schemas.find((s) => s.id === groupByField.target);
          if (targetSchema) {
            const targetRecs = await state.project.listRecords(targetSchema.id);
            if (cancelled) return;
            const names = new Map<string, string>();
            const nameField = targetSchema.fields.find((f) => f.type === "string");
            for (const tr of targetRecs) {
              const name = nameField ? String(tr[nameField.id] ?? "") : tr.$id.slice(0, 10);
              names.set(tr.$id, name || tr.$id.slice(0, 10));
            }
            setReferenceNames(names);
          }
        }

        setRecords(items);
      } catch (e) {
        console.error("Kanban load failed:", e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [state, view.$id, schema?.id, groupByField?.id]);

  const handleCardMove = useCallback(
    async (recordId: string, newValue: string | null) => {
      if (!state || !schema || !groupByField) return;
      try {
        const updated = await state.project.updateRecord(schema.id, recordId, {
          [groupByField.id]: newValue,
        });
        setRecords((prev) =>
          prev.map((r) =>
            r.record.$id === recordId ? { record: updated, schema: r.schema } : r,
          ),
        );
      } catch (e) {
        console.error("Card move failed:", e);
      }
    },
    [state, schema, groupByField],
  );

  const handleCardClick = useCallback(
    (recordId: string) => {
      const found = records.find((r) => r.record.$id === recordId);
      if (found) {
        setInspecting({ record: found.record, schema: found.schema });
      }
    },
    [records],
  );

  const handleInspectorSave = useCallback(
    async (data: Record<string, unknown>) => {
      if (!state || !inspecting) return;
      const updated = await state.project.updateRecord(
        inspecting.schema.id,
        inspecting.record.$id,
        data,
      );
      setRecords((prev) =>
        prev.map((r) =>
          r.record.$id === updated.$id ? { record: updated, schema: r.schema } : r,
        ),
      );
      setInspecting({ record: updated, schema: inspecting.schema });
    },
    [state, inspecting],
  );

  const handleInspectorDelete = useCallback(async () => {
    if (!state || !inspecting) return;
    await state.project.deleteRecord(inspecting.schema.id, inspecting.record.$id);
    setRecords((prev) => prev.filter((r) => r.record.$id !== inspecting.record.$id));
    setInspecting(null);
    await reloadProject();
  }, [state, inspecting, reloadProject]);

  if (!schema || !groupByField) {
    return (
      <div className="flex h-full items-center justify-center text-neutral-500">
        <p className="text-sm">
          {!schema ? "Schema not found for this view" : "GroupBy field not configured"}
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-neutral-500">
        Loading…
      </div>
    );
  }

  const columns = buildColumns(records, groupByField, referenceNames);

  return (
    <>
      <KanbanView
        columns={columns}
        groupByField={groupByField}
        schemaColor={schema.color}
        onCardMove={handleCardMove}
        onCardClick={handleCardClick}
      />
      {inspecting && (
        <RecordInspector
          record={inspecting.record}
          schema={inspecting.schema}
          onSave={handleInspectorSave}
          onDelete={handleInspectorDelete}
          onClose={() => setInspecting(null)}
        />
      )}
    </>
  );
}
