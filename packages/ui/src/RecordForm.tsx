import { useState } from "react";
import type { SchemaDefinition, TenonRecord } from "@tenon/core";
import { FieldInput } from "./FieldInput";

interface RecordFormProps {
  schema: SchemaDefinition;
  record?: TenonRecord;
  onSave: (data: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
}

export function RecordForm({ schema, record, onSave, onCancel }: RecordFormProps) {
  const isEdit = !!record;

  const initialData: Record<string, unknown> = {};
  for (const field of schema.fields) {
    if (record) {
      initialData[field.id] = record[field.id];
    } else {
      initialData[field.id] = field.type === "tags" ? [] : field.type === "boolean" ? false : null;
    }
  }

  const [data, setData] = useState(initialData);
  const [template, setTemplate] = useState(record?.$template ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateField(id: string, value: unknown) {
    setData((prev) => ({ ...prev, [id]: value }));
  }

  async function handleSave() {
    setError(null);
    setSaving(true);
    try {
      const payload = { ...data };
      if (template) {
        (payload as Record<string, unknown>)["$template"] = true;
      }
      await onSave(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">
          {isEdit ? "Edit Record" : `New ${schema.label}`}
        </h3>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="rounded border border-neutral-700 px-3 py-1 text-xs hover:bg-neutral-800"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded bg-blue-700 px-3 py-1 text-xs font-medium hover:bg-blue-600 disabled:opacity-50"
          >
            {saving ? "Saving..." : isEdit ? "Update" : "Create"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-800 bg-red-950 px-3 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      {isEdit && (
        <div className="text-xs text-neutral-600">
          <span className="font-mono">{record.$id}</span>
          <span className="mx-2">&middot;</span>
          Created {record.$createdAt.slice(0, 10)}
        </div>
      )}

      <div className="space-y-3">
        {schema.fields.map((field) => (
          <div key={field.id}>
            <label className="mb-1 flex items-center gap-1 text-xs text-neutral-400">
              {field.label}
              {field.required && <span className="text-amber-600">*</span>}
            </label>
            <FieldInput
              field={field}
              value={data[field.id]}
              onChange={(val) => updateField(field.id, val)}
            />
          </div>
        ))}
      </div>

      <label className="flex items-center gap-2 pt-2 text-sm text-neutral-500">
        <input
          type="checkbox"
          checked={template}
          onChange={(e) => setTemplate(e.target.checked)}
        />
        Template record
      </label>
    </div>
  );
}
