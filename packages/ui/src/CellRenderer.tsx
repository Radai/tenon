import type { FieldType } from "@tenon/core";

interface CellRendererProps {
  value: unknown;
  fieldType: FieldType;
}

export function CellRenderer({ value, fieldType }: CellRendererProps) {
  if (value === null || value === undefined) {
    return <span className="text-neutral-700">&mdash;</span>;
  }

  switch (fieldType) {
    case "boolean":
      return (
        <input
          type="checkbox"
          checked={value as boolean}
          readOnly
          className="pointer-events-none"
        />
      );

    case "number":
      return <span className="tabular-nums">{String(value)}</span>;

    case "enum":
      return (
        <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-xs">
          {String(value)}
        </span>
      );

    case "tags": {
      const tags = value as string[];
      if (tags.length === 0) {
        return <span className="text-neutral-700">&mdash;</span>;
      }
      return (
        <div className="flex flex-wrap gap-1">
          {tags.map((tag, i) => (
            <span
              key={i}
              className="rounded bg-neutral-800 px-1.5 py-0.5 text-xs"
            >
              {tag}
            </span>
          ))}
        </div>
      );
    }

    case "reference":
      return (
        <span className="font-mono text-xs text-blue-400">
          {(value as string).slice(-8)}
        </span>
      );

    case "date":
      return <span>{String(value).slice(0, 10)}</span>;

    case "rich-text": {
      const plain = String(value)
        .replace(/[*_~`#\[\]]/g, "")
        .slice(0, 80);
      return (
        <span className="text-neutral-300">
          {plain}
          {String(value).length > 80 ? "..." : ""}
        </span>
      );
    }

    default:
      return <span>{String(value)}</span>;
  }
}
