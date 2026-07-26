import type { DocumentKind, SchemaDefinition } from "./types";

const PROJECT_KEY_ORDER = ["name", "formatVersion", "id", "createdAt", "updatedAt"];

const SCHEMA_KEY_ORDER = ["id", "label", "pluralLabel", "color", "icon", "exportable", "fields"];

const FIELD_DEF_FIXED_KEYS = ["id", "type", "label", "required"];

const RECORD_SYSTEM_KEYS = ["$id", "$type", "$template", "$space", "$createdAt", "$updatedAt"];

const EDGE_FILE_KEY_ORDER = ["$source", "$edges"];

const EDGE_FIXED_KEYS = ["target", "type", "label", "routing", "lineStyle", "color", "markerStart", "markerEnd", "properties"];

const SETTINGS_KEY_ORDER = ["canvas", "appearance", "project"];
const SETTINGS_CANVAS_KEY_ORDER = [
  "defaultNodeWidth", "defaultNodeHeight", "snapToGridDefault",
  "gridSize", "showMinimap", "lodDotThreshold", "lodBadgeThreshold",
];
const SETTINGS_APPEARANCE_KEY_ORDER = ["theme", "accentColor", "fontSize"];
const SETTINGS_PROJECT_KEY_ORDER = ["fileWatcherEnabled"];

const VIEW_KEY_ORDER = [
  "$id",
  "name",
  "viewType",
  "schemaId",
  "spaceId",
  "positions",
  "viewport",
  "filters",
  "groupBy",
  "sortBy",
];

const POSITION_KEY_ORDER = ["x", "y", "width", "height", "group", "z"];

function orderKeys(
  obj: Record<string, unknown>,
  keyOrder: string[],
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of keyOrder) {
    if (key in obj) {
      result[key] = obj[key];
    }
  }
  for (const key of Object.keys(obj).sort()) {
    if (!(key in result)) {
      result[key] = obj[key];
    }
  }
  return result;
}

function orderFieldDef(field: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of FIELD_DEF_FIXED_KEYS) {
    if (key in field) {
      result[key] = field[key];
    }
  }
  const remaining = Object.keys(field)
    .filter((k) => !FIELD_DEF_FIXED_KEYS.includes(k))
    .sort();
  for (const key of remaining) {
    result[key] = field[key];
  }
  return result;
}

function orderProperties(props: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(props).sort()) {
    result[key] = props[key];
  }
  return result;
}

function orderEdge(edge: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of EDGE_FIXED_KEYS) {
    if (key in edge && edge[key] !== undefined) {
      if (key === "properties" && typeof edge[key] === "object" && edge[key] !== null) {
        result[key] = orderProperties(edge[key] as Record<string, unknown>);
      } else {
        result[key] = edge[key];
      }
    }
  }
  return result;
}

function orderRecord(
  obj: Record<string, unknown>,
  schema: SchemaDefinition,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of RECORD_SYSTEM_KEYS) {
    if (key === "$template") {
      if (obj[key] === true) {
        result[key] = true;
      }
    } else if (key === "$space") {
      if (obj[key]) {
        result[key] = obj[key];
      }
    } else if (key in obj) {
      result[key] = obj[key];
    }
  }
  for (const field of schema.fields) {
    result[field.id] = obj[field.id] ?? (field.type === "tags" ? [] : null);
  }
  return result;
}

function orderView(obj: Record<string, unknown>): Record<string, unknown> {
  const result = orderKeys(obj, VIEW_KEY_ORDER);
  if (
    result["positions"] !== null &&
    typeof result["positions"] === "object" &&
    !Array.isArray(result["positions"])
  ) {
    const positions = result["positions"] as Record<string, unknown>;
    const ordered: Record<string, unknown> = {};
    for (const key of Object.keys(positions).sort()) {
      const pos = positions[key];
      if (typeof pos === "object" && pos !== null && !Array.isArray(pos)) {
        ordered[key] = orderKeys(pos as Record<string, unknown>, POSITION_KEY_ORDER);
      } else {
        ordered[key] = pos;
      }
    }
    result["positions"] = ordered;
  }
  return result;
}

function orderSchema(obj: Record<string, unknown>): Record<string, unknown> {
  const result = orderKeys(obj, SCHEMA_KEY_ORDER);
  if (Array.isArray(result["fields"])) {
    result["fields"] = (result["fields"] as Record<string, unknown>[]).map(
      orderFieldDef,
    );
  }
  return result;
}

function orderEdgeFile(obj: Record<string, unknown>): Record<string, unknown> {
  const result = orderKeys(obj, EDGE_FILE_KEY_ORDER);
  if (Array.isArray(result["$edges"])) {
    const edges = (result["$edges"] as Record<string, unknown>[])
      .map(orderEdge)
      .sort((a, b) => {
        const at = String(a["target"] ?? "");
        const bt = String(b["target"] ?? "");
        if (at !== bt) return at < bt ? -1 : 1;
        const aType = String(a["type"] ?? "");
        const bType = String(b["type"] ?? "");
        return aType < bType ? -1 : aType > bType ? 1 : 0;
      });
    result["$edges"] = edges;
  }
  return result;
}

function orderSettings(obj: Record<string, unknown>): Record<string, unknown> {
  const result = orderKeys(obj, SETTINGS_KEY_ORDER);
  if (typeof result["canvas"] === "object" && result["canvas"] !== null) {
    result["canvas"] = orderKeys(result["canvas"] as Record<string, unknown>, SETTINGS_CANVAS_KEY_ORDER);
  }
  if (typeof result["appearance"] === "object" && result["appearance"] !== null) {
    result["appearance"] = orderKeys(result["appearance"] as Record<string, unknown>, SETTINGS_APPEARANCE_KEY_ORDER);
  }
  if (typeof result["project"] === "object" && result["project"] !== null) {
    result["project"] = orderKeys(result["project"] as Record<string, unknown>, SETTINGS_PROJECT_KEY_ORDER);
  }
  return result;
}

function applyOrdering(
  data: Record<string, unknown>,
  kind: DocumentKind,
  schema?: SchemaDefinition,
): Record<string, unknown> {
  switch (kind) {
    case "project":
      return orderKeys(data, PROJECT_KEY_ORDER);
    case "schema":
      return orderSchema(data);
    case "record": {
      if (!schema) {
        throw new Error("Schema required for record serialization");
      }
      return orderRecord(data, schema);
    }
    case "edge":
      return orderEdgeFile(data);
    case "view":
      return orderView(data);
    case "settings":
      return orderSettings(data);
  }
}

export function canonicalSerialize(
  data: Record<string, unknown>,
  kind: DocumentKind,
  schema?: SchemaDefinition,
): string {
  const ordered = applyOrdering(data, kind, schema);
  const json = JSON.stringify(ordered, null, 2);
  return json.replace(/\r\n/g, "\n") + "\n";
}

export function canonicalParse(text: string): Record<string, unknown> {
  return JSON.parse(text) as Record<string, unknown>;
}
