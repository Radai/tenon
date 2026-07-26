import type { FieldType, SchemaDefinition, ValidationIssue } from "./types";

const SCHEMA_ID_RE = /^[a-z][a-z0-9-]{0,63}$/;
const FIELD_ID_RE = /^[a-z][a-zA-Z0-9_]{0,63}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_FIELD_TYPES: FieldType[] = [
  "string",
  "number",
  "boolean",
  "enum",
  "reference",
  "rich-text",
  "date",
  "tags",
];

export function validateSchema(
  schema: unknown,
  filePath = "schema",
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (typeof schema !== "object" || schema === null || Array.isArray(schema)) {
    issues.push({
      path: filePath,
      code: "SCHEMA_NOT_OBJECT",
      message: "Schema must be a JSON object",
      severity: "error",
    });
    return issues;
  }

  const s = schema as Record<string, unknown>;

  if (typeof s["id"] !== "string" || !SCHEMA_ID_RE.test(s["id"])) {
    issues.push({
      path: filePath,
      code: "SCHEMA_INVALID_ID",
      message: `Schema id must match ${SCHEMA_ID_RE.source}`,
      severity: "error",
    });
  }

  if (typeof s["label"] !== "string" || s["label"].length === 0) {
    issues.push({
      path: filePath,
      code: "SCHEMA_MISSING_LABEL",
      message: "Schema label must be a non-empty string",
      severity: "error",
    });
  }

  if (typeof s["pluralLabel"] !== "string" || s["pluralLabel"].length === 0) {
    issues.push({
      path: filePath,
      code: "SCHEMA_MISSING_PLURAL_LABEL",
      message: "Schema pluralLabel must be a non-empty string",
      severity: "error",
    });
  }

  if (typeof s["color"] !== "string" || !HEX_COLOR_RE.test(s["color"])) {
    issues.push({
      path: filePath,
      code: "SCHEMA_INVALID_COLOR",
      message: "Schema color must be a hex color (#rrggbb)",
      severity: "error",
    });
  }

  if (typeof s["exportable"] !== "boolean") {
    issues.push({
      path: filePath,
      code: "SCHEMA_MISSING_EXPORTABLE",
      message: "Schema exportable must be a boolean",
      severity: "error",
    });
  }

  if (typeof s["icon"] !== "string" || s["icon"].length === 0) {
    issues.push({
      path: filePath,
      code: "SCHEMA_MISSING_ICON",
      message: "Schema icon must be a non-empty string",
      severity: "error",
    });
  }

  if (!Array.isArray(s["fields"])) {
    issues.push({
      path: filePath,
      code: "SCHEMA_FIELDS_NOT_ARRAY",
      message: "Schema fields must be an array",
      severity: "error",
    });
    return issues;
  }

  if (s["fields"].length === 0) {
    issues.push({
      path: filePath,
      code: "SCHEMA_FIELDS_EMPTY",
      message: "Schema must have at least one field",
      severity: "error",
    });
  }

  const fieldIds = new Set<string>();

  for (let i = 0; i < s["fields"].length; i++) {
    const field = s["fields"][i] as Record<string, unknown>;
    const fieldPath = `${filePath}.fields[${i}]`;

    if (typeof field !== "object" || field === null || Array.isArray(field)) {
      issues.push({
        path: fieldPath,
        code: "FIELD_NOT_OBJECT",
        message: "Field must be a JSON object",
        severity: "error",
      });
      continue;
    }

    if (typeof field["id"] !== "string" || !FIELD_ID_RE.test(field["id"])) {
      issues.push({
        path: fieldPath,
        code: "FIELD_INVALID_ID",
        message: `Field id must match ${FIELD_ID_RE.source}`,
        severity: "error",
      });
    } else if (field["id"].startsWith("$")) {
      issues.push({
        path: fieldPath,
        code: "FIELD_RESERVED_PREFIX",
        message: "Field id must not start with $",
        severity: "error",
      });
    } else if (fieldIds.has(field["id"])) {
      issues.push({
        path: fieldPath,
        code: "FIELD_DUPLICATE_ID",
        message: `Duplicate field id: ${field["id"]}`,
        severity: "error",
      });
    } else {
      fieldIds.add(field["id"]);
    }

    if (
      typeof field["type"] !== "string" ||
      !VALID_FIELD_TYPES.includes(field["type"] as FieldType)
    ) {
      issues.push({
        path: fieldPath,
        code: "FIELD_INVALID_TYPE",
        message: `Field type must be one of: ${VALID_FIELD_TYPES.join(", ")}`,
        severity: "error",
      });
    }

    if (typeof field["label"] !== "string" || field["label"].length === 0) {
      issues.push({
        path: fieldPath,
        code: "FIELD_MISSING_LABEL",
        message: "Field label must be a non-empty string",
        severity: "error",
      });
    }

    if (field["type"] === "enum") {
      if (
        !Array.isArray(field["options"]) ||
        field["options"].length === 0 ||
        !field["options"].every((o: unknown) => typeof o === "string")
      ) {
        issues.push({
          path: fieldPath,
          code: "FIELD_ENUM_MISSING_OPTIONS",
          message: "Enum field must have a non-empty options array of strings",
          severity: "error",
        });
      }
    }

    if (field["type"] === "reference") {
      if (typeof field["target"] !== "string" || field["target"].length === 0) {
        issues.push({
          path: fieldPath,
          code: "FIELD_REFERENCE_MISSING_TARGET",
          message: "Reference field must have a non-empty target schema ID",
          severity: "error",
        });
      }
    }

    if (field["type"] === "number") {
      if (
        field["min"] !== undefined &&
        field["max"] !== undefined &&
        typeof field["min"] === "number" &&
        typeof field["max"] === "number" &&
        field["min"] > field["max"]
      ) {
        issues.push({
          path: fieldPath,
          code: "FIELD_NUMBER_MIN_GT_MAX",
          message: "Number field min must not exceed max",
          severity: "error",
        });
      }
    }
  }

  return issues;
}

export function assertSchemaValid(schema: unknown, filePath?: string): asserts schema is SchemaDefinition {
  const issues = validateSchema(schema, filePath);
  const errors = issues.filter((i) => i.severity === "error");
  if (errors.length > 0) {
    const msgs = errors.map((i) => `${i.path}: ${i.message}`).join("; ");
    throw new Error(`Invalid schema: ${msgs}`);
  }
}
