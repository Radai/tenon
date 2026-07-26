import { describe, it, expect } from "vitest";
import { validateSchema, assertSchemaValid } from "../validate-schema";
import type { SchemaDefinition } from "../types";

function validSchema(overrides?: Partial<SchemaDefinition>): SchemaDefinition {
  return {
    id: "enemy",
    label: "Enemy",
    pluralLabel: "Enemies",
    color: "#c0392b",
    icon: "skull",
    exportable: true,
    fields: [
      { id: "name", type: "string", label: "Name", required: true },
    ],
    ...overrides,
  };
}

describe("validateSchema", () => {
  it("accepts valid schema", () => {
    expect(validateSchema(validSchema())).toEqual([]);
  });

  it("rejects non-object", () => {
    const issues = validateSchema("not an object");
    expect(issues).toHaveLength(1);
    expect(issues[0]!.code).toBe("SCHEMA_NOT_OBJECT");
  });

  it("rejects invalid schema ID — uppercase", () => {
    const issues = validateSchema(validSchema({ id: "Enemy" }));
    expect(issues.some((i) => i.code === "SCHEMA_INVALID_ID")).toBe(true);
  });

  it("rejects invalid schema ID — special chars", () => {
    const issues = validateSchema(validSchema({ id: "my_enemy" }));
    expect(issues.some((i) => i.code === "SCHEMA_INVALID_ID")).toBe(true);
  });

  it("rejects schema ID starting with number", () => {
    const issues = validateSchema(validSchema({ id: "1enemy" }));
    expect(issues.some((i) => i.code === "SCHEMA_INVALID_ID")).toBe(true);
  });

  it("rejects empty label", () => {
    const issues = validateSchema(validSchema({ label: "" }));
    expect(issues.some((i) => i.code === "SCHEMA_MISSING_LABEL")).toBe(true);
  });

  it("rejects empty pluralLabel", () => {
    const issues = validateSchema(validSchema({ pluralLabel: "" }));
    expect(issues.some((i) => i.code === "SCHEMA_MISSING_PLURAL_LABEL")).toBe(true);
  });

  it("rejects invalid hex color", () => {
    const issues = validateSchema(validSchema({ color: "red" }));
    expect(issues.some((i) => i.code === "SCHEMA_INVALID_COLOR")).toBe(true);
  });

  it("rejects empty icon", () => {
    const issues = validateSchema(validSchema({ icon: "" }));
    expect(issues.some((i) => i.code === "SCHEMA_MISSING_ICON")).toBe(true);
  });

  it("rejects empty fields array", () => {
    const issues = validateSchema(validSchema({ fields: [] }));
    expect(issues.some((i) => i.code === "SCHEMA_FIELDS_EMPTY")).toBe(true);
  });

  it("rejects non-array fields", () => {
    const issues = validateSchema({ ...validSchema(), fields: "nope" });
    expect(issues.some((i) => i.code === "SCHEMA_FIELDS_NOT_ARRAY")).toBe(true);
  });

  it("rejects duplicate field IDs", () => {
    const issues = validateSchema(
      validSchema({
        fields: [
          { id: "name", type: "string", label: "Name" },
          { id: "name", type: "string", label: "Name Again" },
        ],
      }),
    );
    expect(issues.some((i) => i.code === "FIELD_DUPLICATE_ID")).toBe(true);
  });

  it("rejects invalid field type", () => {
    const issues = validateSchema(
      validSchema({
        fields: [{ id: "x", type: "invalid" as never, label: "X" }],
      }),
    );
    expect(issues.some((i) => i.code === "FIELD_INVALID_TYPE")).toBe(true);
  });

  it("rejects enum without options", () => {
    const issues = validateSchema(
      validSchema({
        fields: [{ id: "x", type: "enum", label: "X" }],
      }),
    );
    expect(issues.some((i) => i.code === "FIELD_ENUM_MISSING_OPTIONS")).toBe(true);
  });

  it("rejects enum with empty options", () => {
    const issues = validateSchema(
      validSchema({
        fields: [{ id: "x", type: "enum", label: "X", options: [] }],
      }),
    );
    expect(issues.some((i) => i.code === "FIELD_ENUM_MISSING_OPTIONS")).toBe(true);
  });

  it("rejects reference without target", () => {
    const issues = validateSchema(
      validSchema({
        fields: [{ id: "x", type: "reference", label: "X" }],
      }),
    );
    expect(issues.some((i) => i.code === "FIELD_REFERENCE_MISSING_TARGET")).toBe(true);
  });

  it("rejects number with min > max", () => {
    const issues = validateSchema(
      validSchema({
        fields: [
          { id: "x", type: "number", label: "X", min: 10, max: 5 },
        ],
      }),
    );
    expect(issues.some((i) => i.code === "FIELD_NUMBER_MIN_GT_MAX")).toBe(true);
  });

  it("rejects field ID with $ prefix", () => {
    const issues = validateSchema(
      validSchema({
        fields: [{ id: "$system", type: "string", label: "Bad" }],
      }),
    );
    // $ fails the regex, so FIELD_INVALID_ID fires
    expect(issues.some((i) => i.code === "FIELD_INVALID_ID")).toBe(true);
  });
});

describe("assertSchemaValid", () => {
  it("does not throw for valid schema", () => {
    expect(() => assertSchemaValid(validSchema())).not.toThrow();
  });

  it("throws for invalid schema", () => {
    expect(() => assertSchemaValid({ id: 123 })).toThrow("Invalid schema");
  });
});
