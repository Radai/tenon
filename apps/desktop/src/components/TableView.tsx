import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type { SchemaDefinition, TenonRecord } from "@tenon/core";
import { SKETCH_SCHEMA_ID, recordsToJson, recordsToCsv } from "@tenon/core";
import { RecordTable, SchemaEditor } from "@tenon/ui";
import { save } from "@tauri-apps/plugin-dialog";
import { invoke } from "@tauri-apps/api/core";
import { RecordDialog } from "./RecordDialog";
import { DeleteSchemaDialog } from "./DeleteSchemaDialog";
import { useProject } from "../context/ProjectContext";

interface TableViewProps {
  schema: SchemaDefinition;
}

export function TableView({ schema }: TableViewProps) {
  const { state, reloadProject, setActiveSchema } = useProject();
  const [records, setRecords] = useState<TenonRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingRecord, setEditingRecord] = useState<TenonRecord | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showSchemaEditor, setShowSchemaEditor] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [tableSearch, setTableSearch] = useState("");
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  const filteredRecords = useMemo(() => {
    if (!tableSearch.trim()) return records;
    const q = tableSearch.toLowerCase();
    return records.filter((rec) =>
      schema.fields.some((f) => {
        const val = rec[f.id];
        return typeof val === "string" && val.toLowerCase().includes(q);
      }),
    );
  }, [records, tableSearch, schema.fields]);

  const loadRecords = useCallback(async () => {
    if (!state) return;
    setLoading(true);
    try {
      const recs = await state.project.listRecords(schema.id);
      setRecords(recs);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [state, schema.id]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  async function handleCreate(data: Record<string, unknown>) {
    if (!state) return;
    await state.project.createRecord(schema.id, data);
    setShowCreate(false);
    await loadRecords();
  }

  async function handleUpdate(data: Record<string, unknown>) {
    if (!state || !editingRecord) return;
    await state.project.updateRecord(schema.id, editingRecord.$id, data);
    setEditingRecord(null);
    await loadRecords();
  }

  async function handleDelete(record: TenonRecord) {
    if (!state) return;
    await state.project.deleteRecord(schema.id, record.$id);
    await loadRecords();
  }

  async function handleDeleteSchemaAll() {
    if (!state) return;
    await state.project.deleteSchema(schema.id);
    await reloadProject();
    setActiveSchema(null);
    setShowDeleteConfirm(false);
    setShowSchemaEditor(false);
  }

  async function handleDeleteSchemaConvert() {
    if (!state) return;
    for (const record of records) {
      await state.project.convertRecord(schema.id, SKETCH_SCHEMA_ID, record.$id);
    }
    await state.project.deleteSchema(schema.id);
    await reloadProject();
    setActiveSchema(null);
    setShowDeleteConfirm(false);
    setShowSchemaEditor(false);
  }

  async function handleUpdateSchema(updated: SchemaDefinition) {
    if (!state) return;
    await state.project.updateSchema(updated);
    await reloadProject();
  }

  async function handleExport(format: "json" | "csv") {
    setShowExportMenu(false);
    const ext = format === "json" ? "json" : "csv";
    const path = await save({
      defaultPath: `${schema.id}.${ext}`,
      filters: [{ name: format.toUpperCase(), extensions: [ext] }],
    });
    if (!path) return;
    const data = format === "json"
      ? recordsToJson(filteredRecords, schema)
      : recordsToCsv(filteredRecords, schema);
    await invoke("atomic_write", { path, contents: data });
  }

  if (showSchemaEditor) {
    return (
      <>
        <SchemaEditor
          schema={schema}
          existingSchemaIds={state?.schemas.map((s) => s.id) ?? []}
          onSave={async (s) => {
            await handleUpdateSchema(s);
            setShowSchemaEditor(false);
          }}
          onCancel={() => setShowSchemaEditor(false)}
          onDelete={async () => setShowDeleteConfirm(true)}
        />
        {showDeleteConfirm && (
          <DeleteSchemaDialog
            schema={schema}
            recordCount={records.length}
            onConvertToSketch={handleDeleteSchemaConvert}
            onDeleteAll={handleDeleteSchemaAll}
            onCancel={() => setShowDeleteConfirm(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className="inline-block h-3 w-3 rounded-sm"
            style={{ backgroundColor: schema.color }}
          />
          <h2 className="text-sm font-semibold">{schema.pluralLabel}</h2>
          <span className="text-xs text-neutral-500">
            {records.length} record{records.length !== 1 ? "s" : ""}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={tableSearch}
            onChange={(e) => setTableSearch(e.target.value)}
            placeholder="Search…"
            className="rounded border border-neutral-700 bg-transparent px-2 py-1 text-xs text-neutral-300 outline-none placeholder:text-neutral-600 focus:border-neutral-500"
            style={{ width: 140 }}
          />
          <div className="relative" ref={exportRef}>
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="rounded border border-neutral-700 px-2 py-1 text-xs hover:bg-neutral-800"
            >
              Export
            </button>
            {showExportMenu && (
              <div className="absolute right-0 top-full mt-1 z-20 rounded border border-neutral-700 bg-neutral-900 py-1 shadow-lg">
                <button
                  onClick={() => handleExport("json")}
                  className="block w-full px-4 py-1.5 text-left text-xs text-neutral-300 hover:bg-neutral-800"
                >
                  Export JSON
                </button>
                <button
                  onClick={() => handleExport("csv")}
                  className="block w-full px-4 py-1.5 text-left text-xs text-neutral-300 hover:bg-neutral-800"
                >
                  Export CSV
                </button>
              </div>
            )}
          </div>
          <button
            onClick={() => setShowSchemaEditor(true)}
            className="rounded border border-neutral-700 px-2 py-1 text-xs hover:bg-neutral-800"
          >
            Edit Schema
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="rounded bg-blue-700 px-2 py-1 text-xs font-medium hover:bg-blue-600"
          >
            + New Record
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-neutral-500">
            Loading...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-neutral-500">
            <p className="text-sm">{tableSearch.trim() ? "No matching records" : "No records yet"}</p>
            {!tableSearch.trim() && (
              <button
                onClick={() => setShowCreate(true)}
                className="rounded bg-neutral-800 px-3 py-1.5 text-xs hover:bg-neutral-700"
              >
                Create first record
              </button>
            )}
          </div>
        ) : (
          <RecordTable
            schema={schema}
            records={filteredRecords}
            onEdit={setEditingRecord}
            onDelete={handleDelete}
          />
        )}
      </div>

      {showCreate && (
        <RecordDialog
          schema={schema}
          onSave={handleCreate}
          onClose={() => setShowCreate(false)}
        />
      )}

      {editingRecord && (
        <RecordDialog
          schema={schema}
          record={editingRecord}
          onSave={handleUpdate}
          onClose={() => setEditingRecord(null)}
        />
      )}

      {showDeleteConfirm && (
        <DeleteSchemaDialog
          schema={schema}
          recordCount={records.length}
          onConvertToSketch={handleDeleteSchemaConvert}
          onDeleteAll={handleDeleteSchemaAll}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
