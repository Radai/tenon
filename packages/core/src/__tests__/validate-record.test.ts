import { describe, it, expect } from "vitest";
import { validateRecord } from "../validate-record";
import type { SchemaDefinition } from "../types";

const schema: SchemaDefinition = {
  id: "test",
  label: "Test",
  pluralLabel: "Tests",
  color: "#000000",
  icon: "test",
  exportable: true,
  fields: [
    { id: "name", type: "string", label: "Name", required: true, maxLength: 10 },
    { id: "hp", type: "number", label: "HP", required: true, min: 0, max: 1000, integer: true },
    { id: "active", type: "boolean", label: "Active" },
    { id: "tier", type: "enum", label: "Tier", options: ["low", "mid", "high"] },
    { id: "parent", type: "reference", label: "Parent", target: "test" },
    { id: "bio", type: "rich-text", label: "Bio", maxLength: 200 },
    { id: "birthday", type: "date", label: "Birthday" },
    { id: "tags", type: "tags", label: "Tags" },
  ],
};

function validData(): Record<string, unknown> {
  return {
    name: "Test",
    hp: 100,
    active: true,
    tier: "mid",
    parent: "01JXKA3B2C4D5E6F7G8H9J0KMN",
    bio: "Some **text**",
    birthday: "2026-07-07",
    tags: ["a", "b"],
  };
}

describe("validateRecord", () => {
  it("accepts valid record", () => {
    expect(validateRecord(validData(), schema)).toEqual([]);
  });

  it("accepts null for optional fields", () => {
    const data = validData();
    data["active"] = null;
    data["tier"] = null;
    data["parent"] = null;
    data["bio"] = null;
    data["birthday"] = null;
    data["tags"] = null;
    expect(validateRecord(data, schema)).toEqual([]);
  });

  it("rejects null for required field", () => {
    const data = validData();
    data["name"] = null;
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "REQUIRED_FIELD_NULL")).toBe(true);
  });

  it("rejects wrong type — string field", () => {
    const data = validData();
    data["name"] = 42;
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "WRONG_TYPE")).toBe(true);
  });

  it("rejects string exceeding maxLength", () => {
    const data = validData();
    data["name"] = "A".repeat(11);
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "STRING_TOO_LONG")).toBe(true);
  });

  it("rejects wrong type — number field", () => {
    const data = validData();
    data["hp"] = "not a number";
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "WRONG_TYPE")).toBe(true);
  });

  it("rejects non-integer when integer required", () => {
    const data = validData();
    data["hp"] = 3.14;
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "NOT_INTEGER")).toBe(true);
  });

  it("rejects number below min", () => {
    const data = validData();
    data["hp"] = -1;
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "NUMBER_BELOW_MIN")).toBe(true);
  });

  it("rejects number above max", () => {
    const data = validData();
    data["hp"] = 1001;
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "NUMBER_ABOVE_MAX")).toBe(true);
  });

  it("rejects wrong type — boolean field", () => {
    const data = validData();
    data["active"] = "yes";
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "WRONG_TYPE")).toBe(true);
  });

  it("rejects invalid enum option", () => {
    const data = validData();
    data["tier"] = "ultra";
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "ENUM_INVALID_OPTION")).toBe(true);
  });

  it("rejects wrong type — enum field", () => {
    const data = validData();
    data["tier"] = 42;
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "WRONG_TYPE")).toBe(true);
  });

  it("rejects invalid ULID in reference", () => {
    const data = validData();
    data["parent"] = "not-a-ulid";
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "INVALID_ULID")).toBe(true);
  });

  it("rejects wrong type — reference field", () => {
    const data = validData();
    data["parent"] = 42;
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "WRONG_TYPE")).toBe(true);
  });

  it("rejects rich-text exceeding maxLength", () => {
    const data = validData();
    data["bio"] = "A".repeat(201);
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "STRING_TOO_LONG")).toBe(true);
  });

  it("rejects invalid date string", () => {
    const data = validData();
    data["birthday"] = "not-a-date";
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "INVALID_DATE")).toBe(true);
  });

  it("accepts ISO datetime", () => {
    const data = validData();
    data["birthday"] = "2026-07-07T12:00:00.000Z";
    expect(validateRecord(data, schema)).toEqual([]);
  });

  it("rejects tags that are not an array", () => {
    const data = validData();
    data["tags"] = "not-array";
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "WRONG_TYPE")).toBe(true);
  });

  it("rejects tags containing non-strings", () => {
    const data = validData();
    data["tags"] = ["valid", 42];
    const issues = validateRecord(data, schema);
    expect(issues.some((i) => i.code === "TAGS_NOT_STRINGS")).toBe(true);
  });
});
