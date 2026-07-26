import { describe, it, expect } from "vitest";
import { recordsToJson, recordsToCsv } from "../export";
import type { SchemaDefinition, TenonRecord } from "../types";

const schema: SchemaDefinition = {
  id: "enemy",
  label: "Enemy",
  pluralLabel: "Enemies",
  color: "#ef4444",
  icon: "box",
  exportable: true,
  fields: [
    { id: "name", type: "string", label: "Name", required: true },
    { id: "hp", type: "number", label: "Hit Points", required: false },
    { id: "tags", type: "tags", label: "Tags", required: false },
    { id: "active", type: "boolean", label: "Active", required: false },
    { id: "notes", type: "rich-text", label: "Notes", required: false },
  ],
};

function rec(overrides: Record<string, unknown>): TenonRecord {
  return {
    $id: "01TEST",
    $type: "enemy",
    $createdAt: "2025-01-01T00:00:00Z",
    $updatedAt: "2025-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("recordsToJson", () => {
  it("maps field labels to values", () => {
    const records = [rec({ name: "Goblin", hp: 10, tags: ["melee"], active: true, notes: null })];
    const result = JSON.parse(recordsToJson(records, schema));
    expect(result).toEqual([
      { Name: "Goblin", "Hit Points": 10, Tags: ["melee"], Active: true, Notes: null },
    ]);
  });

  it("outputs null for missing fields", () => {
    const records = [rec({ name: "Orc" })];
    const result = JSON.parse(recordsToJson(records, schema));
    expect(result[0]["Hit Points"]).toBeNull();
    expect(result[0]["Tags"]).toBeNull();
  });

  it("handles empty array", () => {
    expect(recordsToJson([], schema)).toBe("[]");
  });
});

describe("recordsToCsv", () => {
  it("generates header row from field labels", () => {
    const csv = recordsToCsv([], schema);
    expect(csv.split("\n")[0]).toBe("Name,Hit Points,Tags,Active,Notes");
  });

  it("outputs values in field order", () => {
    const records = [rec({ name: "Goblin", hp: 10, tags: ["fast", "melee"], active: true, notes: null })];
    const csv = recordsToCsv(records, schema);
    const lines = csv.trimEnd().split("\n");
    expect(lines[1]).toBe("Goblin,10,fast; melee,true,");
  });

  it("escapes fields containing commas", () => {
    const records = [rec({ name: "Goblin, the Great", hp: 5 })];
    const csv = recordsToCsv(records, schema);
    expect(csv).toContain('"Goblin, the Great"');
  });

  it("escapes fields containing double quotes", () => {
    const records = [rec({ name: 'He said "hello"' })];
    const csv = recordsToCsv(records, schema);
    expect(csv).toContain('"He said ""hello"""');
  });

  it("escapes fields containing newlines", () => {
    const records = [rec({ notes: "line1\nline2" })];
    const csv = recordsToCsv(records, schema);
    expect(csv).toContain('"line1\nline2"');
  });

  it("handles booleans", () => {
    const records = [rec({ name: "A", active: false })];
    const csv = recordsToCsv(records, schema);
    const lines = csv.trimEnd().split("\n");
    expect(lines[1]).toContain("false");
  });

  it("handles null as empty string", () => {
    const records = [rec({ name: "A", hp: null })];
    const csv = recordsToCsv(records, schema);
    const lines = csv.trimEnd().split("\n");
    expect(lines[1]!.split(",")[1]).toBe("");
  });
});
