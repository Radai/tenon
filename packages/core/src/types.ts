export type FieldType =
  | "string"
  | "number"
  | "boolean"
  | "enum"
  | "reference"
  | "rich-text"
  | "date"
  | "tags";

export interface FieldDefinition {
  id: string;
  type: FieldType;
  label: string;
  required?: boolean;
  // string, rich-text
  maxLength?: number;
  // number
  min?: number;
  max?: number;
  integer?: boolean;
  // enum
  options?: string[];
  // reference
  target?: string;
}

export interface SchemaDefinition {
  id: string;
  label: string;
  pluralLabel: string;
  color: string;
  icon: string;
  exportable: boolean;
  fields: FieldDefinition[];
}

export interface RecordMeta {
  $id: string;
  $type: string;
  $template?: boolean;
  $space?: string;
  $createdAt: string;
  $updatedAt: string;
}

export type TenonRecord = RecordMeta & Record<string, unknown>;

export type RecordData = Record<string, unknown>;

export type EdgePropertyValue = string | number | boolean | null | readonly (string | number | boolean | null)[];

export type EdgeRouting = "bezier" | "straight" | "step" | "smoothstep";
export type EdgeLineStyle = "solid" | "dashed" | "dotted";
export type EdgeMarker = "none" | "arrow" | "arrowclosed";

export interface Edge {
  target: string;
  type: string;
  label?: string;
  routing?: EdgeRouting;
  lineStyle?: EdgeLineStyle;
  color?: string;
  markerStart?: EdgeMarker;
  markerEnd?: EdgeMarker;
  properties?: Record<string, EdgePropertyValue>;
}

export interface EdgeFile {
  $source: string;
  $edges: Edge[];
}

export interface ProjectManifest {
  name: string;
  formatVersion: number;
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface ViewPosition {
  x: number;
  y: number;
  width?: number;
  height?: number;
  group?: string;
  z?: number;
}

export interface ViewViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface ViewFile {
  $id: string;
  name: string;
  viewType: "canvas" | "table" | "kanban" | "all-records";
  schemaId: string | null;
  spaceId: string | null;
  positions: Record<string, ViewPosition>;
  viewport: ViewViewport;
  filters: unknown[];
  groupBy: string | null;
  sortBy: string | null;
}

export const SKETCH_SCHEMA_ID = "__sketch";
export const SPACE_SCHEMA_ID = "__space";
export const TEXT_SCHEMA_ID = "__text";
export const IMAGE_SCHEMA_ID = "__image";
export const LINK_SCHEMA_ID = "__link";
export const GROUP_SCHEMA_ID = "__group";
export const PAGE_SCHEMA_ID = "__page";

export interface RollupConfig {
  type: "count" | "count-by-type" | "field-aggregate";
  fieldId?: string;
  aggregation?: "sum" | "count" | "latest";
}

export type DocumentKind = "project" | "schema" | "record" | "edge" | "view" | "settings";

export interface CanvasSettings {
  defaultNodeWidth: number;
  defaultNodeHeight: number;
  snapToGridDefault: boolean;
  gridSize: number;
  showMinimap: boolean;
  lodDotThreshold: number;
  lodBadgeThreshold: number;
}

export interface AppearanceSettings {
  theme: "dark" | "light";
  accentColor: string;
  fontSize: number;
}

export interface ProjectSettings {
  fileWatcherEnabled: boolean;
}

export interface TenonSettings {
  canvas: CanvasSettings;
  appearance: AppearanceSettings;
  project: ProjectSettings;
}

export const DEFAULT_SETTINGS: TenonSettings = {
  canvas: {
    defaultNodeWidth: 140,
    defaultNodeHeight: 50,
    snapToGridDefault: false,
    gridSize: 20,
    showMinimap: true,
    lodDotThreshold: 0.35,
    lodBadgeThreshold: 0.7,
  },
  appearance: {
    theme: "dark",
    accentColor: "#3b82f6",
    fontSize: 13,
  },
  project: {
    fileWatcherEnabled: true,
  },
};

export type Severity = "error" | "warning";

export interface ValidationIssue {
  path: string;
  code: string;
  message: string;
  severity: Severity;
}
