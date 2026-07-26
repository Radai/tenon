import type { SchemaDefinition, ValidationIssue } from "./types";
import { isValidUlid } from "./ulid";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

export function validateRecord(
  data: Record<string, unknown>,
  schema: SchemaDefinition,
  filePath = "record",
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const field of schema.fields) {
    const value = data[field.id];
    const fieldPath = `${filePath}.${field.id}`;

    if (value === null || value === undefined) {
      if (field.required) {
        issues.push({
          path: fieldPath,
          code: "REQUIRED_FIELD_NULL",
          message: `Required field "${field.id}" must not be null`,
          severity: "error",
        });
      }
      continue;
    }

    switch (field.type) {
      case "string":
      case "rich-text": {
        if (typeof value !== "string") {
          issues.push({
            path: fieldPath,
            code: "WRONG_TYPE",
            message: `Expected string for "${field.id}", got ${typeof value}`,
            severity: "error",
          });
          break;
        }
        if (
          field.maxLength !== undefined &&
          value.length > field.maxLength
        ) {
          issues.push({
            path: fieldPath,
            code: "STRING_TOO_LONG",
            message: `"${field.id}" exceeds maxLength of ${field.maxLength}`,
            severity: "error",
          });
        }
        break;
      }

      case "number": {
        if (typeof value !== "number") {
          issues.push({
            path: fieldPath,
            code: "WRONG_TYPE",
            message: `Expected number for "${field.id}", got ${typeof value}`,
            severity: "error",
          });
          break;
        }
        if (field.integer && !Number.isInteger(value)) {
          issues.push({
            path: fieldPath,
            code: "NOT_INTEGER",
            message: `"${field.id}" must be an integer`,
            severity: "error",
          });
        }
        if (field.min !== undefined && value < field.min) {
          issues.push({
            path: fieldPath,
            code: "NUMBER_BELOW_MIN",
            message: `"${field.id}" is below min of ${field.min}`,
            severity: "error",
          });
        }
        if (field.max !== undefined && value > field.max) {
          issues.push({
            path: fieldPath,
            code: "NUMBER_ABOVE_MAX",
            message: `"${field.id}" exceeds max of ${field.max}`,
            severity: "error",
          });
        }
        break;
      }

      case "boolean": {
        if (typeof value !== "boolean") {
          issues.push({
            path: fieldPath,
            code: "WRONG_TYPE",
            message: `Expected boolean for "${field.id}", got ${typeof value}`,
            severity: "error",
          });
        }
        break;
      }

      case "enum": {
        if (typeof value !== "string") {
          issues.push({
            path: fieldPath,
            code: "WRONG_TYPE",
            message: `Expected string for enum "${field.id}", got ${typeof value}`,
            severity: "error",
          });
          break;
        }
        if (field.options && !field.options.includes(value)) {
          issues.push({
            path: fieldPath,
            code: "ENUM_INVALID_OPTION",
            message: `"${value}" is not a valid option for "${field.id}"`,
            severity: "error",
          });
        }
        break;
      }

      case "reference": {
        if (typeof value !== "string") {
          issues.push({
            path: fieldPath,
            code: "WRONG_TYPE",
            message: `Expected ULID string for reference "${field.id}", got ${typeof value}`,
            severity: "error",
          });
          break;
        }
        if (!isValidUlid(value)) {
          issues.push({
            path: fieldPath,
            code: "INVALID_ULID",
            message: `"${field.id}" must be a valid ULID`,
            severity: "error",
          });
        }
        break;
      }

      case "date": {
        if (typeof value !== "string") {
          issues.push({
            path: fieldPath,
            code: "WRONG_TYPE",
            message: `Expected date string for "${field.id}", got ${typeof value}`,
            severity: "error",
          });
          break;
        }
        if (!ISO_DATE_RE.test(value) && !ISO_DATETIME_RE.test(value)) {
          issues.push({
            path: fieldPath,
            code: "INVALID_DATE",
            message: `"${field.id}" must be a valid ISO 8601 date`,
            severity: "error",
          });
        }
        break;
      }

      case "tags": {
        if (!Array.isArray(value)) {
          issues.push({
            path: fieldPath,
            code: "WRONG_TYPE",
            message: `Expected array for tags "${field.id}", got ${typeof value}`,
            severity: "error",
          });
          break;
        }
        for (let i = 0; i < value.length; i++) {
          if (typeof value[i] !== "string") {
            issues.push({
              path: `${fieldPath}[${i}]`,
              code: "TAGS_NOT_STRINGS",
              message: `All tags in "${field.id}" must be strings`,
              severity: "error",
            });
            break;
          }
        }
        break;
      }
    }
  }

  return issues;
}
