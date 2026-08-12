import type { StorageAdapter } from "./storage-adapter";
import type {
  Edge,
  ProjectManifest,
  RecordData,
  SchemaDefinition,
  TenonRecord,
  TenonSettings,
  ValidationIssue,
  ViewFile,
} from "./types";
import { SKETCH_SCHEMA_ID, SPACE_SCHEMA_ID, TEXT_SCHEMA_ID, IMAGE_SCHEMA_ID, LINK_SCHEMA_ID, GROUP_SCHEMA_ID, PAGE_SCHEMA_ID } from "./types";
import { initProject, loadProject } from "./project-ops";
import * as schemaOps from "./schema-ops";
import * as recordOps from "./record-ops";
import * as edgeOps from "./edge-ops";
import * as viewOps from "./view-ops";
import * as settingsOps from "./settings-ops";
import { ulid, isValidUlid } from "./ulid";
import { validateRecord } from "./validate-record";
import { canonicalSerialize } from "./canonical";

export const SKETCH_SCHEMA: SchemaDefinition = {
  id: SKETCH_SCHEMA_ID,
  label: "Sketch",
  pluralLabel: "Sketches",
  color: "#6b7280",
  icon: "circle",
  exportable: false,
  fields: [
    { id: "name", type: "string", label: "Name" },
    { id: "color", type: "string", label: "Color" },
    { id: "shape", type: "string", label: "Shape" },
    { id: "body", type: "rich-text", label: "Body" },
  ],
};

export const SPACE_SCHEMA: SchemaDefinition = {
  id: SPACE_SCHEMA_ID,
  label: "Space",
  pluralLabel: "Spaces",
  color: "#8b5cf6",
  icon: "space",
  exportable: false,
  fields: [
    { id: "name", type: "string", label: "Name", required: true },
    { id: "color", type: "string", label: "Color" },
    { id: "description", type: "rich-text", label: "Description" },
  ],
};

export const TEXT_SCHEMA: SchemaDefinition = {
  id: TEXT_SCHEMA_ID,
  label: "Text",
  pluralLabel: "Text Nodes",
  color: "#eab308",
  icon: "text",
  exportable: false,
  fields: [
    { id: "body", type: "rich-text", label: "Body" },
    { id: "color", type: "string", label: "Color" },
  ],
};

export const IMAGE_SCHEMA: SchemaDefinition = {
  id: IMAGE_SCHEMA_ID,
  label: "Image",
  pluralLabel: "Images",
  color: "#10b981",
  icon: "image",
  exportable: false,
  fields: [
    { id: "asset", type: "string", label: "Asset" },
    { id: "caption", type: "rich-text", label: "Caption" },
    { id: "width", type: "number", label: "Width" },
    { id: "height", type: "number", label: "Height" },
  ],
};

export const LINK_SCHEMA: SchemaDefinition = {
  id: LINK_SCHEMA_ID,
  label: "Link",
  pluralLabel: "Links",
  color: "#6366f1",
  icon: "link",
  exportable: false,
  fields: [
    { id: "url", type: "string", label: "URL", required: true },
    { id: "title", type: "string", label: "Title" },
    { id: "description", type: "rich-text", label: "Description" },
    { id: "favicon", type: "string", label: "Favicon" },
  ],
};

export const GROUP_SCHEMA: SchemaDefinition = {
  id: GROUP_SCHEMA_ID,
  label: "Group",
  pluralLabel: "Groups",
  color: "#a3a3a3",
  icon: "group",
  exportable: false,
  fields: [
    { id: "name", type: "string", label: "Name" },
    { id: "color", type: "string", label: "Color" },
    { id: "borderStyle", type: "enum", label: "Border Style", options: ["solid", "dashed", "dotted"] },
  ],
};

export const PAGE_SCHEMA: SchemaDefinition = {
  id: PAGE_SCHEMA_ID,
  label: "Page",
  pluralLabel: "Pages",
  color: "#60a5fa",
  icon: "page",
  exportable: false,
  fields: [
    { id: "name", type: "string", label: "Name", required: true },
    { id: "body", type: "rich-text", label: "Body" },
  ],
};

export class Project {
  private schemas = new Map<string, SchemaDefinition>();

  private constructor(
    private readonly adapter: StorageAdapter,
    private readonly root: string,
    public readonly manifest: ProjectManifest,
  ) {}

  static async init(
    adapter: StorageAdapter,
    root: string,
    name: string,
  ): Promise<Project> {
    const manifest = await initProject(adapter, root, name);
    const project = new Project(adapter, root, manifest);
    project.schemas.set(SKETCH_SCHEMA_ID, SKETCH_SCHEMA);
    project.schemas.set(SPACE_SCHEMA_ID, SPACE_SCHEMA);
    project.schemas.set(TEXT_SCHEMA_ID, TEXT_SCHEMA);
    project.schemas.set(IMAGE_SCHEMA_ID, IMAGE_SCHEMA);
    project.schemas.set(LINK_SCHEMA_ID, LINK_SCHEMA);
    project.schemas.set(GROUP_SCHEMA_ID, GROUP_SCHEMA);
    project.schemas.set(PAGE_SCHEMA_ID, PAGE_SCHEMA);
    return project;
  }

  static async load(adapter: StorageAdapter, root: string): Promise<Project> {
    const manifest = await loadProject(adapter, root);
    const project = new Project(adapter, root, manifest);
    project.schemas.set(SKETCH_SCHEMA_ID, SKETCH_SCHEMA);
    project.schemas.set(SPACE_SCHEMA_ID, SPACE_SCHEMA);
    project.schemas.set(TEXT_SCHEMA_ID, TEXT_SCHEMA);
    project.schemas.set(IMAGE_SCHEMA_ID, IMAGE_SCHEMA);
    project.schemas.set(LINK_SCHEMA_ID, LINK_SCHEMA);
    project.schemas.set(GROUP_SCHEMA_ID, GROUP_SCHEMA);
    project.schemas.set(PAGE_SCHEMA_ID, PAGE_SCHEMA);
    const schemas = await schemaOps.listSchemas(adapter, root);
    for (const schema of schemas) {
      project.schemas.set(schema.id, schema);
    }
    return project;
  }

  async addSchema(schema: SchemaDefinition): Promise<void> {
    await schemaOps.addSchema(this.adapter, this.root, schema);
    this.schemas.set(schema.id, schema);
  }

  async updateSchema(schema: SchemaDefinition): Promise<void> {
    await schemaOps.updateSchema(this.adapter, this.root, schema);
    this.schemas.set(schema.id, schema);
  }

  async deleteSchema(id: string): Promise<void> {
    await schemaOps.deleteSchema(this.adapter, this.root, id);
    this.schemas.delete(id);
  }

  async getSchema(id: string): Promise<SchemaDefinition> {
    const cached = this.schemas.get(id);
    if (cached) return cached;
    const schema = await schemaOps.getSchema(this.adapter, this.root, id);
    this.schemas.set(id, schema);
    return schema;
  }

  async listSchemas(): Promise<SchemaDefinition[]> {
    return schemaOps.listSchemas(this.adapter, this.root);
  }

  listAllTypeIds(): string[] {
    return Array.from(this.schemas.keys());
  }

  get projectRoot(): string {
    return this.root;
  }

  async importAsset(data: Uint8Array, originalFilename: string): Promise<string> {
    const ext = originalFilename.includes(".")
      ? originalFilename.slice(originalFilename.lastIndexOf(".")).toLowerCase()
      : "";
    const assetName = `${ulid()}${ext}`;
    const relativePath = `assets/${assetName}`;
    const fullPath = this.adapter.joinPath(this.root, relativePath);
    await this.adapter.ensureDir(this.adapter.joinPath(this.root, "assets"));
    await this.adapter.writeBinaryFile(fullPath, data);
    return relativePath;
  }

  async readAsset(relativePath: string): Promise<Uint8Array> {
    const fullPath = this.adapter.joinPath(this.root, relativePath);
    return this.adapter.readBinaryFile(fullPath);
  }

  async deleteAsset(relativePath: string): Promise<void> {
    const fullPath = this.adapter.joinPath(this.root, relativePath);
    try {
      await this.adapter.deleteFile(fullPath);
    } catch {
      // asset already gone — not an error
    }
  }

  async createRecord(
    typeId: string,
    data: RecordData,
    spaceId?: string | null,
    explicitId?: string,
  ): Promise<TenonRecord> {
    const schema = await this.getSchema(typeId);
    return recordOps.createRecord(this.adapter, this.root, schema, data, spaceId, explicitId);
  }

  async getRecord(typeId: string, id: string): Promise<TenonRecord> {
    return recordOps.getRecord(this.adapter, this.root, typeId, id);
  }

  async updateRecord(
    typeId: string,
    id: string,
    data: Partial<RecordData>,
  ): Promise<TenonRecord> {
    const schema = await this.getSchema(typeId);
    return recordOps.updateRecord(this.adapter, this.root, schema, id, data);
  }

  async deleteRecord(typeId: string, id: string): Promise<void> {
    return recordOps.deleteRecord(this.adapter, this.root, typeId, id);
  }

  async convertRecord(
    sourceTypeId: string,
    targetTypeId: string,
    id: string,
  ): Promise<TenonRecord> {
    const sourceSchema = await this.getSchema(sourceTypeId);
    const targetSchema = await this.getSchema(targetTypeId);
    return recordOps.convertRecord(
      this.adapter, this.root, sourceSchema, targetSchema, id,
    );
  }

  async listRecords(typeId: string): Promise<TenonRecord[]> {
    return recordOps.listRecords(this.adapter, this.root, typeId);
  }

  async listSpaceChildren(spaceId: string | null): Promise<TenonRecord[]> {
    const allTypes = this.listAllTypeIds();
    const children: TenonRecord[] = [];
    for (const typeId of allTypes) {
      const records = await this.listRecords(typeId);
      for (const record of records) {
        const recordSpace = (record.$space as string | undefined) ?? null;
        if (recordSpace === spaceId) {
          children.push(record);
        }
      }
    }
    return children.sort((a, b) => (a.$id < b.$id ? -1 : a.$id > b.$id ? 1 : 0));
  }

  async createSpace(
    name: string,
    spaceId?: string | null,
    color?: string,
  ): Promise<{ space: TenonRecord; view: ViewFile }> {
    const space = await this.createRecord(SPACE_SCHEMA_ID, {
      name,
      color: color ?? SPACE_SCHEMA.color,
      description: null,
    }, spaceId);
    const view = await this.createView(name, "canvas", null, null, space.$id);
    return { space, view };
  }

  async deleteSpace(id: string): Promise<void> {
    const space = await this.getRecord(SPACE_SCHEMA_ID, id);
    const parentSpaceId = (space.$space as string | undefined) ?? null;

    const children = await this.listSpaceChildren(id);
    for (const child of children) {
      if (child.$type === SPACE_SCHEMA_ID) {
        await this.deleteSpace(child.$id);
      }
    }

    const remaining = await this.listSpaceChildren(id);
    for (const child of remaining) {
      await this.moveRecord(child.$type, child.$id, parentSpaceId);
    }

    const views = await this.listViews();
    for (const view of views) {
      if (view.spaceId === id) {
        await this.deleteView(view.$id);
      }
    }

    await this.deleteRecord(SPACE_SCHEMA_ID, id);
  }

  async moveRecord(
    typeId: string,
    id: string,
    targetSpaceId: string | null,
  ): Promise<TenonRecord> {
    const schema = await this.getSchema(typeId);
    const existing = await recordOps.getRecord(this.adapter, this.root, typeId, id);
    const updated: TenonRecord = {
      ...existing,
      $space: targetSpaceId ?? undefined,
      $updatedAt: new Date().toISOString(),
    };
    if (!targetSpaceId) {
      delete updated.$space;
    }
    const content = canonicalSerialize(
      updated as Record<string, unknown>,
      "record",
      schema,
    );
    const path = this.adapter.joinPath(this.root, "objects", typeId, `${id}.json`);
    await this.adapter.writeFile(path, content);
    return updated;
  }

  async addEdge(sourceId: string, edge: Edge): Promise<void> {
    return edgeOps.addEdge(this.adapter, this.root, sourceId, edge);
  }

  async updateEdge(
    sourceId: string,
    targetId: string,
    type: string,
    updates: Partial<Pick<Edge, "label" | "routing" | "lineStyle" | "color" | "markerStart" | "markerEnd" | "properties">>,
  ): Promise<Edge> {
    return edgeOps.updateEdge(this.adapter, this.root, sourceId, targetId, type, updates);
  }

  async reconnectEdge(
    oldSourceId: string,
    oldTargetId: string,
    type: string,
    newSourceId: string,
    newTargetId: string,
  ): Promise<void> {
    return edgeOps.reconnectEdge(
      this.adapter, this.root, oldSourceId, oldTargetId, type, newSourceId, newTargetId,
    );
  }

  async removeEdge(
    sourceId: string,
    targetId: string,
    type: string,
  ): Promise<void> {
    return edgeOps.removeEdge(this.adapter, this.root, sourceId, targetId, type);
  }

  async getEdges(sourceId: string): Promise<Edge[]> {
    return edgeOps.getEdges(this.adapter, this.root, sourceId);
  }

  async createView(
    name: string,
    viewType: ViewFile["viewType"],
    schemaId?: string | null,
    groupBy?: string | null,
    spaceId?: string | null,
  ): Promise<ViewFile> {
    return viewOps.createView(this.adapter, this.root, name, viewType, schemaId, groupBy, spaceId);
  }

  async getView(id: string): Promise<ViewFile> {
    return viewOps.getView(this.adapter, this.root, id);
  }

  async updateView(view: ViewFile): Promise<void> {
    return viewOps.updateView(this.adapter, this.root, view);
  }

  async listViews(): Promise<ViewFile[]> {
    return viewOps.listViews(this.adapter, this.root);
  }

  async deleteView(id: string): Promise<void> {
    return viewOps.deleteView(this.adapter, this.root, id);
  }

  async getDefaultCanvasView(): Promise<ViewFile> {
    const views = await this.listViews();
    const canvas = views.find((v) => v.viewType === "canvas");
    if (canvas) return canvas;
    return this.createView("Main Canvas", "canvas");
  }

  async validate(): Promise<ValidationIssue[]> {
    const issues: ValidationIssue[] = [];
    const allRecordIds = new Set<string>();

    const schemaList = await this.listSchemas();
    const schemaMap = new Map<string, SchemaDefinition>();
    for (const schema of schemaList) {
      schemaMap.set(schema.id, schema);
    }

    for (const schema of schemaList) {
      const records = await this.listRecords(schema.id);
      for (const record of records) {
        allRecordIds.add(record.$id);

        const recordIssues = validateRecord(
          record as Record<string, unknown>,
          schema,
          `objects/${schema.id}/${record.$id}.json`,
        );
        issues.push(...recordIssues);

        for (const field of schema.fields) {
          if (field.type === "reference" && record[field.id] !== null) {
            const refId = record[field.id] as string;
            if (isValidUlid(refId)) {
              const targetSchema = field.target;
              if (targetSchema) {
                const targetDir = this.adapter.joinPath(
                  this.root,
                  "objects",
                  targetSchema,
                  `${refId}.json`,
                );
                const exists = await this.adapter.fileExists(targetDir);
                if (!exists) {
                  issues.push({
                    path: `objects/${schema.id}/${record.$id}.json.${field.id}`,
                    code: "DANGLING_REFERENCE",
                    message: `Reference "${field.id}" points to nonexistent record ${refId}`,
                    severity: "error",
                  });
                }
              }
            }
          }
        }
      }
    }

    const edgeFiles = await this.adapter.listFiles(
      this.adapter.joinPath(this.root, "edges"),
    );
    for (const file of edgeFiles) {
      if (!file.endsWith(".json")) continue;
      const sourceId = file.slice(0, -5);

      if (!allRecordIds.has(sourceId)) {
        issues.push({
          path: `edges/${file}`,
          code: "ORPHANED_EDGE_FILE",
          message: `Edge file for nonexistent source record ${sourceId}`,
          severity: "error",
        });
        continue;
      }

      const edges = await this.getEdges(sourceId);
      for (const edge of edges) {
        if (!allRecordIds.has(edge.target)) {
          issues.push({
            path: `edges/${file}`,
            code: "DANGLING_EDGE_TARGET",
            message: `Edge target ${edge.target} does not exist`,
            severity: "error",
          });
        }
      }
    }

    return issues;
  }

  async getSettings(): Promise<TenonSettings> {
    return settingsOps.loadSettings(this.adapter, this.root);
  }

  async updateSettings(settings: TenonSettings): Promise<void> {
    return settingsOps.saveSettings(this.adapter, this.root, settings);
  }
}
