import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canonicalSerialize, canonicalParse } from "../canonical";
import type { SchemaDefinition } from "../types";

const GOLDEN_DIR = join(import.meta.dirname, "golden");

function readGolden(name: string): string {
  return readFileSync(join(GOLDEN_DIR, name), "utf-8");
}

const enemySchema: SchemaDefinition = {
  id: "enemy",
  label: "Enemy",
  pluralLabel: "Enemies",
  color: "#c0392b",
  icon: "skull",
  exportable: true,
  fields: [
    { id: "name", type: "string", label: "Name", required: true, maxLength: 100 },
    { id: "hp", type: "number", label: "Hit Points", required: true, integer: true, min: 0 },
    { id: "description", type: "rich-text", label: "Description" },
    { id: "difficulty", type: "enum", label: "Difficulty", options: ["easy", "medium", "hard", "boss"] },
    { id: "zone", type: "reference", label: "Zone", target: "zone" },
    { id: "tags", type: "tags", label: "Tags" },
  ],
};

const itemSchema: SchemaDefinition = {
  id: "item",
  label: "Item",
  pluralLabel: "Items",
  color: "#27ae60",
  icon: "package",
  exportable: true,
  fields: [
    { id: "name", type: "string", label: "Name", required: true },
    { id: "effect", type: "string", label: "Effect" },
    { id: "cost", type: "number", label: "Cost", integer: true, min: 0 },
    { id: "rarity", type: "enum", label: "Rarity", options: ["common", "uncommon", "rare", "legendary"] },
  ],
};

describe("canonicalSerialize", () => {
  it("serializes project with correct key order", () => {
    const data = {
      updatedAt: "2026-07-07T12:00:00.000Z",
      id: "01JXKA3B2C4D5E6F7G8H9J0K0",
      name: "Test RPG",
      createdAt: "2026-07-07T12:00:00.000Z",
      formatVersion: 1,
    };
    const result = canonicalSerialize(data, "project");
    expect(result).toBe(readGolden("project.json"));
  });

  it("serializes schema with correct key order", () => {
    const data = { ...enemySchema };
    const result = canonicalSerialize(data as unknown as Record<string, unknown>, "schema");
    expect(result).toBe(readGolden("schema-enemy.json"));
  });

  it("serializes record with schema-declared field order", () => {
    const data = {
      tags: ["combat", "boss"],
      name: "Dark Knight",
      $updatedAt: "2026-07-07T12:00:00.000Z",
      hp: 500,
      $id: "01JXKA3B2C4D5E6F7G8H9J0K1",
      zone: "01JXKA3B2C4D5E6F7G8H9J0K4",
      difficulty: "hard",
      $type: "enemy",
      description: "A fearsome warrior clad in **black armor**.",
      $createdAt: "2026-07-07T12:00:00.000Z",
    };
    const result = canonicalSerialize(data, "record", enemySchema);
    expect(result).toBe(readGolden("record-enemy.json"));
  });

  it("serializes record with null optional fields", () => {
    const data = {
      $id: "01JXKA3B2C4D5E6F7G8H9J0K3",
      $type: "item",
      $createdAt: "2026-07-07T12:00:00.000Z",
      $updatedAt: "2026-07-07T12:00:00.000Z",
      name: "Health Potion",
      effect: null,
      cost: 50,
      rarity: "common",
    };
    const result = canonicalSerialize(data, "record", itemSchema);
    expect(result).toBe(readGolden("record-item.json"));
  });

  it("serializes view with positions sorted by ULID", () => {
    const data = {
      $id: "01JXKA3B2C4D5E6F7G8H9J0K5",
      name: "Main Canvas",
      viewType: "canvas",
      schemaId: null,
      spaceId: null,
      positions: {
        "01JXKA3B2C4D5E6F7G8H9J0K3": { x: 400, y: 150 },
        "01JXKA3B2C4D5E6F7G8H9J0K1": { x: 100, y: 200 },
      },
      viewport: { x: 0, y: 0, zoom: 1 },
      filters: [],
      groupBy: null,
      sortBy: null,
    };
    const result = canonicalSerialize(data, "view");
    expect(result).toBe(readGolden("view-canvas.json"));
  });

  it("serializes position fields in canonical key order including z", () => {
    const data = {
      $id: "01JXKA3B2C4D5E6F7G8H9J0K5",
      name: "Z Canvas",
      viewType: "canvas",
      schemaId: null,
      spaceId: null,
      positions: {
        "01JXKA3B2C4D5E6F7G8H9J0K1": { z: 5, x: 100, y: 200, width: 180 },
      },
      viewport: { x: 0, y: 0, zoom: 1 },
      filters: [],
      groupBy: null,
      sortBy: null,
    };
    const result = canonicalSerialize(data, "view");
    const xIdx = result.indexOf('"x"');
    const yIdx = result.indexOf('"y"');
    const wIdx = result.indexOf('"width"');
    const zIdx = result.indexOf('"z"');
    expect(xIdx).toBeLessThan(yIdx);
    expect(yIdx).toBeLessThan(wIdx);
    expect(wIdx).toBeLessThan(zIdx);
  });

  it("omits z field when undefined", () => {
    const data = {
      $id: "01JXKA3B2C4D5E6F7G8H9J0K5",
      name: "No Z",
      viewType: "canvas",
      schemaId: null,
      spaceId: null,
      positions: {
        "01JXKA3B2C4D5E6F7G8H9J0K1": { x: 100, y: 200 },
      },
      viewport: { x: 0, y: 0, zoom: 1 },
      filters: [],
      groupBy: null,
      sortBy: null,
    };
    const result = canonicalSerialize(data, "view");
    expect(result).not.toContain('"z"');
  });

  it("serializes edge file with edges sorted by target", () => {
    const data = {
      $source: "01JXKA3B2C4D5E6F7G8H9J0K1",
      $edges: [
        { target: "01JXKA3B2C4D5E6F7G8H9J0K4", type: "spawnsIn", label: "Spawns In", color: "#ef4444" },
        { target: "01JXKA3B2C4D5E6F7G8H9J0K3", type: "drops", properties: { chance: 0.15, minQuantity: 1, maxQuantity: 3 } },
      ],
    };
    const result = canonicalSerialize(data as unknown as Record<string, unknown>, "edge");
    expect(result).toBe(readGolden("edge-source.json"));
  });

  it("throws when serializing record without schema", () => {
    expect(() => canonicalSerialize({}, "record")).toThrow(
      "Schema required for record serialization",
    );
  });

  it("uses LF line endings", () => {
    const result = canonicalSerialize({ name: "test", formatVersion: 1, id: "X", createdAt: "", updatedAt: "" }, "project");
    expect(result).not.toContain("\r\n");
    expect(result).toContain("\n");
  });

  it("ends with trailing newline", () => {
    const result = canonicalSerialize({ name: "test", formatVersion: 1, id: "X", createdAt: "", updatedAt: "" }, "project");
    expect(result.endsWith("\n")).toBe(true);
    expect(result.endsWith("\n\n")).toBe(false);
  });
});

describe("golden file round-trips", () => {
  const cases: Array<{
    name: string;
    file: string;
    kind: "project" | "schema" | "record" | "edge" | "view";
    schema?: SchemaDefinition;
  }> = [
    { name: "project", file: "project.json", kind: "project" },
    { name: "enemy schema", file: "schema-enemy.json", kind: "schema" },
    { name: "item schema", file: "schema-item.json", kind: "schema" },
    { name: "enemy record", file: "record-enemy.json", kind: "record", schema: enemySchema },
    { name: "item record", file: "record-item.json", kind: "record", schema: itemSchema },
    { name: "edge file", file: "edge-source.json", kind: "edge" },
    { name: "canvas view", file: "view-canvas.json", kind: "view" },
  ];

  for (const { name, file, kind, schema } of cases) {
    it(`round-trips ${name} byte-identically`, () => {
      const original = readGolden(file);
      const parsed = canonicalParse(original);
      const reserialized = canonicalSerialize(parsed, kind, schema);
      expect(reserialized).toBe(original);
    });
  }
});
