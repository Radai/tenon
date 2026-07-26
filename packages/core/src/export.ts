import type { SchemaDefinition, TenonRecord } from "./types";

export function recordsToJson(
  records: TenonRecord[],
  schema: SchemaDefinition,
): string {
  const rows = records.map((rec) => {
    const obj: Record<string, unknown> = {};
    for (const field of schema.fields) {
      obj[field.label] = rec[field.id] ?? null;
    }
    return obj;
  });
  return JSON.stringify(rows, null, 2);
}

function escapeCsvField(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return escapeCsvField(value.join("; "));
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

export function recordsToCsv(
  records: TenonRecord[],
  schema: SchemaDefinition,
): string {
  const header = schema.fields.map((f) => escapeCsvField(f.label)).join(",");
  const rows = records.map((rec) =>
    schema.fields.map((f) => escapeCsvField(rec[f.id])).join(","),
  );
  return [header, ...rows].join("\n") + "\n";
}
