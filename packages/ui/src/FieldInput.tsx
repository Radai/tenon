import type { FieldDefinition } from "@tenon/core";
import { MarkdownToolbar } from "./MarkdownToolbar";

interface FieldInputProps {
  field: FieldDefinition;
  value: unknown;
  onChange: (value: unknown) => void;
}

export function FieldInput({ field, value, onChange }: FieldInputProps) {
  switch (field.type) {
    case "string":
      return (
        <input
          type="text"
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value || null)}
          maxLength={field.maxLength}
          className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm focus:border-neutral-500 focus:outline-none"
        />
      );

    case "number":
      return (
        <input
          type="number"
          value={value !== null && value !== undefined ? String(value) : ""}
          onChange={(e) =>
            onChange(e.target.value ? Number(e.target.value) : null)
          }
          min={field.min}
          max={field.max}
          step={field.integer ? 1 : "any"}
          className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm focus:border-neutral-500 focus:outline-none"
        />
      );

    case "boolean":
      return (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={(value as boolean) ?? false}
            onChange={(e) => onChange(e.target.checked)}
          />
          <span className="text-sm text-neutral-400">{field.label}</span>
        </label>
      );

    case "enum":
      return (
        <select
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value || null)}
          className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm focus:border-neutral-500 focus:outline-none"
        >
          <option value="">— none —</option>
          {(field.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );

    case "reference":
      return (
        <input
          type="text"
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value || null)}
          placeholder="Record ULID"
          className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 font-mono text-sm focus:border-neutral-500 focus:outline-none"
        />
      );

    case "rich-text":
      return (
        <MarkdownToolbar
          value={(value as string) ?? ""}
          onChange={(v) => onChange(v || null)}
          rows={4}
        />
      );

    case "date":
      return (
        <input
          type="date"
          value={(value as string)?.slice(0, 10) ?? ""}
          onChange={(e) => onChange(e.target.value || null)}
          className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm focus:border-neutral-500 focus:outline-none"
        />
      );

    case "tags":
      return (
        <input
          type="text"
          value={Array.isArray(value) ? (value as string[]).join(", ") : ""}
          onChange={(e) => {
            const raw = e.target.value;
            if (!raw.trim()) {
              onChange([]);
            } else {
              onChange(
                raw
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              );
            }
          }}
          placeholder="tag1, tag2, tag3"
          className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm focus:border-neutral-500 focus:outline-none"
        />
      );

    default:
      return (
        <input
          type="text"
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value || null)}
          className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm focus:border-neutral-500 focus:outline-none"
        />
      );
  }
}
