import { useState } from "react";
import type { FieldDefinition, FieldType } from "@tenon/core";
import { ChevronRightIcon, MoveUpIcon, MoveDownIcon, CloseIcon } from "./Icons";

interface FieldEditorProps {
  field: FieldDefinition;
  index: number;
  total: number;
  fieldTypes: FieldType[];
  existingSchemaIds: string[];
  onChange: (field: FieldDefinition) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}

export function FieldEditor({
  field,
  index,
  total,
  fieldTypes,
  existingSchemaIds,
  onChange,
  onRemove,
  onMove,
}: FieldEditorProps) {
  const [expanded, setExpanded] = useState(!field.id);

  function update(patch: Partial<FieldDefinition>) {
    onChange({ ...field, ...patch });
  }

  function handleLabelChange(label: string) {
    const patch: Partial<FieldDefinition> = { label };
    if (!field.id || field.id === deriveId(field.label)) {
      patch.id = deriveId(label);
    }
    update(patch);
  }

  function handleTypeChange(type: FieldType) {
    const clean: FieldDefinition = {
      id: field.id,
      type,
      label: field.label,
      required: field.required,
    };
    if (type === "enum") clean.options = field.options ?? ["option1"];
    if (type === "reference") clean.target = field.target ?? "";
    if (type === "string" || type === "rich-text")
      clean.maxLength = field.maxLength;
    if (type === "number") {
      clean.min = field.min;
      clean.max = field.max;
      clean.integer = field.integer;
    }
    onChange(clean);
  }

  return (
    <div className="rounded border border-neutral-800 bg-neutral-950">
      <div
        className="flex cursor-pointer items-center gap-2 px-3 py-2"
        onClick={() => setExpanded(!expanded)}
      >
        <span className="text-neutral-500" style={{ transition: "transform 0.15s", transform: expanded ? "rotate(90deg)" : "rotate(0deg)" }}>
          <ChevronRightIcon size={12} />
        </span>
        <span className="flex-1 text-sm font-medium">
          {field.label || <span className="text-neutral-600">Untitled field</span>}
        </span>
        <span className="text-xs text-neutral-600">{field.type}</span>
        {field.required && (
          <span className="text-xs text-amber-600">required</span>
        )}
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => onMove(-1)}
            disabled={index === 0}
            className="px-1 text-neutral-600 hover:text-neutral-300 disabled:opacity-30"
          >
            <MoveUpIcon size={12} />
          </button>
          <button
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            className="px-1 text-neutral-600 hover:text-neutral-300 disabled:opacity-30"
          >
            <MoveDownIcon size={12} />
          </button>
          <button
            onClick={onRemove}
            className="px-1 text-red-600 hover:text-red-400"
          >
            <CloseIcon size={12} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3 border-t border-neutral-800 px-3 py-3">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Label</label>
              <input
                type="text"
                value={field.label}
                onChange={(e) => handleLabelChange(e.target.value)}
                placeholder="Field label"
                className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm focus:border-neutral-500 focus:outline-none"
                autoFocus={!field.id}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">ID</label>
              <input
                type="text"
                value={field.id}
                onChange={(e) => update({ id: e.target.value })}
                placeholder="fieldId"
                className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 font-mono text-sm focus:border-neutral-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Type</label>
              <select
                value={field.type}
                onChange={(e) => handleTypeChange(e.target.value as FieldType)}
                className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm focus:border-neutral-500 focus:outline-none"
              >
                {fieldTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={field.required ?? false}
              onChange={(e) => update({ required: e.target.checked || undefined })}
            />
            Required
          </label>

          {(field.type === "string" || field.type === "rich-text") && (
            <div>
              <label className="mb-1 block text-xs text-neutral-500">
                Max Length
              </label>
              <input
                type="number"
                value={field.maxLength ?? ""}
                onChange={(e) =>
                  update({
                    maxLength: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                placeholder="No limit"
                className="w-32 rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm focus:border-neutral-500 focus:outline-none"
              />
            </div>
          )}

          {field.type === "number" && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs text-neutral-500">Min</label>
                <input
                  type="number"
                  value={field.min ?? ""}
                  onChange={(e) =>
                    update({
                      min: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm focus:border-neutral-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-neutral-500">Max</label>
                <input
                  type="number"
                  value={field.max ?? ""}
                  onChange={(e) =>
                    update({
                      max: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm focus:border-neutral-500 focus:outline-none"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={field.integer ?? false}
                    onChange={(e) =>
                      update({ integer: e.target.checked || undefined })
                    }
                  />
                  Integer
                </label>
              </div>
            </div>
          )}

          {field.type === "enum" && (
            <div>
              <label className="mb-1 block text-xs text-neutral-500">
                Options (one per line)
              </label>
              <textarea
                value={(field.options ?? []).join("\n")}
                onChange={(e) =>
                  update({
                    options: e.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                rows={3}
                className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 font-mono text-sm focus:border-neutral-500 focus:outline-none"
              />
            </div>
          )}

          {field.type === "reference" && (
            <div>
              <label className="mb-1 block text-xs text-neutral-500">
                Target Schema
              </label>
              <select
                value={field.target ?? ""}
                onChange={(e) => update({ target: e.target.value || undefined })}
                className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm focus:border-neutral-500 focus:outline-none"
              >
                <option value="">Select target...</option>
                {existingSchemaIds.map((sid) => (
                  <option key={sid} value={sid}>
                    {sid}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function deriveId(label: string): string {
  return label
    .trim()
    .replace(/\s+(.)/g, (_, c: string) => c.toUpperCase())
    .replace(/^(.)/, (_, c: string) => c.toLowerCase())
    .replace(/[^a-zA-Z0-9_]/g, "");
}
