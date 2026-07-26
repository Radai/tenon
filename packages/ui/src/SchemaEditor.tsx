import { useState } from "react";
import type { SchemaDefinition, FieldDefinition, FieldType } from "@tenon/core";
import { FieldEditor } from "./FieldEditor";

const FIELD_TYPES: FieldType[] = [
  "string",
  "number",
  "boolean",
  "enum",
  "reference",
  "rich-text",
  "date",
  "tags",
];

interface SchemaEditorProps {
  schema?: SchemaDefinition;
  existingSchemaIds: string[];
  onSave: (schema: SchemaDefinition) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => Promise<void>;
}

export function SchemaEditor({
  schema,
  existingSchemaIds,
  onSave,
  onCancel,
  onDelete,
}: SchemaEditorProps) {
  const isEdit = !!schema;
  const [id, setId] = useState(schema?.id ?? "");
  const [label, setLabel] = useState(schema?.label ?? "");
  const [pluralLabel, setPluralLabel] = useState(schema?.pluralLabel ?? "");
  const [color, setColor] = useState(schema?.color ?? "#3b82f6");
  const [icon, setIcon] = useState(schema?.icon ?? "box");
  const [exportable, setExportable] = useState(schema?.exportable ?? true);
  const [fields, setFields] = useState<FieldDefinition[]>(
    schema?.fields ?? [{ id: "name", type: "string", label: "Name", required: true }],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleLabelChange(val: string) {
    setLabel(val);
    if (!isEdit) {
      const derived = val
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "");
      setId(derived);
      if (!pluralLabel || pluralLabel === label + "s") {
        setPluralLabel(val + "s");
      }
    }
  }

  function addField() {
    setFields([
      ...fields,
      { id: "", type: "string", label: "", required: false },
    ]);
  }

  function updateField(index: number, field: FieldDefinition) {
    const next = [...fields];
    next[index] = field;
    setFields(next);
  }

  function removeField(index: number) {
    setFields(fields.filter((_, i) => i !== index));
  }

  function moveField(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[index], next[target]] = [next[target]!, next[index]!];
    setFields(next);
  }

  async function handleSave() {
    setError(null);

    if (!id.match(/^[a-z][a-z0-9-]{0,63}$/)) {
      setError("Schema ID must be lowercase letters, numbers, and hyphens");
      return;
    }
    if (!isEdit && existingSchemaIds.includes(id)) {
      setError(`Schema "${id}" already exists`);
      return;
    }
    if (!label.trim()) {
      setError("Label is required");
      return;
    }
    if (!pluralLabel.trim()) {
      setError("Plural label is required");
      return;
    }
    if (!color.match(/^#[0-9a-fA-F]{6}$/)) {
      setError("Color must be a 6-digit hex code");
      return;
    }
    if (fields.length === 0) {
      setError("At least one field is required");
      return;
    }

    for (const f of fields) {
      if (!f.id || !f.label) {
        setError("All fields must have an ID and label");
        return;
      }
    }

    const schemaDef: SchemaDefinition = {
      id,
      label: label.trim(),
      pluralLabel: pluralLabel.trim(),
      color,
      icon: icon.trim() || "box",
      exportable,
      fields,
    };

    setSaving(true);
    try {
      await onSave(schemaDef);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          {isEdit ? `Edit Schema: ${schema.label}` : "New Schema"}
        </h2>
        <div className="flex gap-2">
          {onDelete && (
            <button
              onClick={onDelete}
              style={{
                borderRadius: 4,
                border: "1px solid #991b1b",
                padding: "4px 12px",
                fontSize: 14,
                color: "#f87171",
                background: "transparent",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#7f1d1d";
                e.currentTarget.style.borderColor = "#b91c1c";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.borderColor = "#991b1b";
              }}
            >
              Delete
            </button>
          )}
          <button
            onClick={onCancel}
            className="rounded border border-neutral-700 px-3 py-1 text-sm hover:bg-neutral-800"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded bg-blue-700 px-3 py-1 text-sm font-medium hover:bg-blue-600 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded border border-red-800 bg-red-950 px-3 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs text-neutral-400">Label</label>
            <input
              type="text"
              value={label}
              onChange={(e) => handleLabelChange(e.target.value)}
              placeholder="e.g. Enemy"
              className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm focus:border-neutral-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-neutral-400">Plural Label</label>
            <input
              type="text"
              value={pluralLabel}
              onChange={(e) => setPluralLabel(e.target.value)}
              placeholder="e.g. Enemies"
              className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm focus:border-neutral-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-neutral-400">
            ID{isEdit && " (read-only)"}
          </label>
          <input
            type="text"
            value={id}
            onChange={(e) => !isEdit && setId(e.target.value)}
            readOnly={isEdit}
            className={`w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 font-mono text-sm focus:border-neutral-500 focus:outline-none ${
              isEdit ? "text-neutral-500" : ""
            }`}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-neutral-400">Color</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              style={{ width: 40, height: 40, padding: 0, border: "none", borderRadius: 6, cursor: "pointer", background: "transparent" }}
            />
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-28 rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 font-mono text-sm focus:border-neutral-500 focus:outline-none"
            />
            <div
              className="rounded"
              style={{ width: 40, height: 40, background: color, borderRadius: 6, border: "1px solid rgba(255,255,255,0.1)", flexShrink: 0 }}
            />
          </div>
        </div>

        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={exportable}
              onChange={(e) => setExportable(e.target.checked)}
              className="rounded"
            />
            Exportable
          </label>
          <div className="flex items-center gap-2">
            <label className="text-xs text-neutral-500">Icon</label>
            <input
              type="text"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="box"
              className="w-24 rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm text-neutral-400 focus:border-neutral-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Fields</h3>
          <button
            onClick={addField}
            className="rounded bg-neutral-800 px-2 py-1 text-xs hover:bg-neutral-700"
          >
            + Add Field
          </button>
        </div>

        {fields.length === 0 && (
          <div className="rounded border border-dashed border-neutral-700 py-6 text-center text-sm text-neutral-500">
            No fields. Click "Add Field" to start.
          </div>
        )}

        <div className="space-y-2">
          {fields.map((field, i) => (
            <FieldEditor
              key={i}
              field={field}
              index={i}
              total={fields.length}
              fieldTypes={FIELD_TYPES}
              existingSchemaIds={existingSchemaIds}
              onChange={(f) => updateField(i, f)}
              onRemove={() => removeField(i)}
              onMove={(dir) => moveField(i, dir)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
