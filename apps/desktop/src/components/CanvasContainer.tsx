import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  SchemaDefinition,
  TenonRecord,
  Edge,
  ViewFile,
  ViewPosition,
} from "@tenon/core";
import {
  SKETCH_SCHEMA_ID, SKETCH_SCHEMA, SPACE_SCHEMA_ID, TEXT_SCHEMA_ID, TEXT_SCHEMA,
  IMAGE_SCHEMA_ID, IMAGE_SCHEMA, LINK_SCHEMA_ID, LINK_SCHEMA,
  GROUP_SCHEMA_ID, GROUP_SCHEMA, PAGE_SCHEMA_ID, PAGE_SCHEMA,
  CreateNodeCommand, DeleteNodeCommand, MoveNodeCommand, CreateEdgeCommand, DeleteEdgeCommand,
  UpdateRecordCommand,
} from "@tenon/core";
import {
  CanvasView,
  RecordInspector,
  OpenUrlContext,
  AssetUrlContext,
  type CanvasRecord,
  type CanvasEdge,
  type SpaceChildSummary,
  ChevronRightIcon,
  type DragState,
  useToast,
} from "@tenon/ui";
import { openUrl as tauriOpenUrl } from "@tauri-apps/plugin-opener";
import { open as tauriOpen } from "@tauri-apps/plugin-dialog";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import type { Viewport } from "@xyflow/react";
import { useProject } from "../context/ProjectContext";
import { SketchToolbar, SKETCH_PRESETS, type SketchShape } from "./SketchToolbar";
import { fetchLinkMeta } from "../utils/fetchLinkMeta";
import { looksLikeImageUrl, downloadImage } from "../utils/downloadImage";
import { NodeContextMenu } from "./NodeContextMenu";
import { EdgeContextMenu } from "./EdgeContextMenu";
import { ConfirmDialog } from "./ConfirmDialog";
import { EdgeInspector } from "./EdgeInspector";
import { SelectionToolbar } from "./SelectionToolbar";
import { useCanvasKeyboard } from "../hooks/useCanvasKeyboard";
import { SearchOverlay } from "./SearchOverlay";
import { FilterBar } from "./FilterBar";

interface ClipboardEntry {
  typeId: string;
  data: Record<string, unknown>;
  schema: SchemaDefinition;
  relX: number;
  relY: number;
  width?: number;
  height?: number;
  originalId: string;
}

interface ClipboardEdge {
  sourceOriginalId: string;
  targetOriginalId: string;
  type: string;
  label?: string;
}

type PlaceConfig =
  | { kind: "new"; typeId: string; data: Record<string, unknown>; schema: SchemaDefinition; defaultSize?: { width: number; height: number } }
  | { kind: "existing"; record: TenonRecord; schema: SchemaDefinition; defaultSize?: { width: number; height: number } };

type CanvasMode =
  | { type: "select" }
  | { type: "place"; config: PlaceConfig };

interface CanvasContainerProps {
  view: ViewFile;
}

export function CanvasContainer({ view: initialView }: CanvasContainerProps) {
  const { state, settings, executor, undoRedoTrigger, reloadProject, openPageTab, closeTab } = useProject();
  const { addToast } = useToast();
  const [view, setView] = useState<ViewFile>(initialView);
  const [records, setRecords] = useState<CanvasRecord[]>([]);
  const [edges, setEdges] = useState<CanvasEdge[]>([]);
  const [inspecting, setInspecting] = useState<{
    record: TenonRecord;
    schema: SchemaDefinition;
  } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedPreset, setSelectedPreset] = useState(0);
  const [selectedShape, setSelectedShape] = useState<SketchShape>("rectangle");
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    recordId: string;
    position: { x: number; y: number };
  } | null>(null);
  const [edgeContextMenu, setEdgeContextMenu] = useState<{
    edgeId: string;
    sourceId: string;
    targetId: string;
    edgeType: string;
    position: { x: number; y: number };
  } | null>(null);

  const [edgeInspecting, setEdgeInspecting] = useState<{
    sourceId: string;
    targetId: string;
    edgeType: string;
  } | null>(null);

  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [showCreateType, setShowCreateType] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [newTypeColor, setNewTypeColor] = useState("#3b82f6");
  const [spacePath, setSpacePath] = useState<{ id: string; name: string; color: string }[]>([]);
  const [spaceSummaries, setSpaceSummaries] = useState<Record<string, SpaceChildSummary>>({});
  const [dragging, setDragging] = useState(false);
  const [nearBreadcrumb, setNearBreadcrumb] = useState(false);
  const [positionVersion, setPositionVersion] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterMatchIds, setFilterMatchIds] = useState<Set<string> | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; type: string; name: string } | null>(null);
  const [canvasMode, setCanvasMode] = useState<CanvasMode>({ type: "select" });

  const viewportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewRef = useRef<ViewFile>(initialView);
  const containerRef = useRef<HTMLDivElement>(null);
  const panToNodeRef = useRef<((nodeId: string) => void) | null>(null);

  const clipboardRef = useRef<{ entries: ClipboardEntry[]; edges: ClipboardEdge[] } | null>(null);

  const getViewportCenter = useCallback((): { x: number; y: number } => {
    const { x, y, zoom } = viewRef.current.viewport;
    const rect = containerRef.current?.getBoundingClientRect();
    const w = rect?.width ?? window.innerWidth;
    const h = rect?.height ?? window.innerHeight;
    return {
      x: (-x + w / 2) / zoom,
      y: (-y + h / 2) / zoom,
    };
  }, []);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    setView(initialView);
    viewRef.current = initialView;
  }, [initialView.$id]);

  const selectAllRef = useRef<(() => void) | null>(null);

  const handleEscape = useCallback(() => {
    if (canvasMode.type === "place") {
      setCanvasMode({ type: "select" });
      return;
    }
    setInspecting(null);
    setContextMenu(null);
    setEdgeContextMenu(null);
    setEdgeInspecting(null);
    setSelectedNodeIds([]);
  }, [canvasMode]);

  const projectRef = useRef(state?.project ?? null);
  useEffect(() => {
    if (state) projectRef.current = state.project;
  }, [state]);


  const loadedViewIdRef = useRef<string | null>(null);

  const currentSpaceId = spacePath.length > 0 ? spacePath[spacePath.length - 1]!.id : null;

  const loadCanvas = useCallback(async (viewId: string, spaceId: string | null) => {
    if (!state) return;
    const { project } = state;

    try {
      const freshView = await project.getView(viewId);
      const children = await project.listSpaceChildren(spaceId);
      const canvasRecords: CanvasRecord[] = [];
      const canvasEdges: CanvasEdge[] = [];
      const summaries: Record<string, SpaceChildSummary> = {};

      for (const rec of children) {
        const schema = await project.getSchema(rec.$type);
        canvasRecords.push({ record: rec, schema });
        const recEdges = await project.getEdges(rec.$id);
        for (const edge of recEdges) {
          canvasEdges.push({ sourceId: rec.$id, edge });
        }
        if (rec.$type === SPACE_SCHEMA_ID) {
          const spaceChildren = await project.listSpaceChildren(rec.$id);
          const byTypeMap = new Map<string, { label: string; color: string; count: number }>();
          for (const child of spaceChildren) {
            const childSchema = await project.getSchema(child.$type);
            const existing = byTypeMap.get(child.$type);
            if (existing) {
              existing.count++;
            } else {
              byTypeMap.set(child.$type, { label: childSchema.label, color: childSchema.color, count: 1 });
            }
          }
          summaries[rec.$id] = {
            total: spaceChildren.length,
            byType: Array.from(byTypeMap.values()).sort((a, b) => b.count - a.count),
          };
        }
      }

      setLoadError(null);
      setView(freshView);
      viewRef.current = freshView;
      setRecords(canvasRecords);
      setEdges(canvasEdges);
      setSpaceSummaries(summaries);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error("Canvas load failed:", e);
      setLoadError(msg);
    }
  }, [state]);

  useEffect(() => {
    if (!state) return;

    const loadKey = currentSpaceId ?? initialView.$id;
    if (loadedViewIdRef.current === loadKey) return;

    if (viewportTimerRef.current) {
      clearTimeout(viewportTimerRef.current);
      viewportTimerRef.current = null;
    }

    (async () => {
      let viewId = initialView.$id;
      if (currentSpaceId) {
        const views = await state.project.listViews();
        const spaceView = views.find((v) => v.spaceId === currentSpaceId);
        if (spaceView) viewId = spaceView.$id;
      }
      loadedViewIdRef.current = loadKey;
      await loadCanvas(viewId, currentSpaceId);
    })();
  }, [state, initialView.$id, currentSpaceId, loadCanvas]);

  const undoRedoTriggerRef = useRef(undoRedoTrigger);
  useEffect(() => {
    if (undoRedoTrigger > undoRedoTriggerRef.current) {
      undoRedoTriggerRef.current = undoRedoTrigger;
      loadCanvas(viewRef.current.$id, currentSpaceId).then(() => {
        setPositionVersion((v) => v + 1);
      });
    }
  }, [undoRedoTrigger, loadCanvas, currentSpaceId]);

  const handlePositionsChange = useCallback(
    async (positions: Record<string, ViewPosition>) => {
      if (!state || !viewRef.current) return;

      const oldPositions = viewRef.current.positions;
      const oldPos: Record<string, ViewPosition> = {};
      const newPos: Record<string, ViewPosition> = {};
      for (const [id, pos] of Object.entries(positions)) {
        const old = oldPositions[id];
        if (old && (old.x !== pos.x || old.y !== pos.y)) {
          oldPos[id] = { ...old };
          newPos[id] = { ...pos };
        }
      }

      const updated = { ...viewRef.current, positions };
      viewRef.current = updated;

      if (Object.keys(newPos).length > 0) {
        const movedIds = Object.keys(newPos);
        const first = records.find((r) => r.record.$id === movedIds[0]);
        const meta = first
          ? { nodeName: (first.record.name as string) || first.schema.label, nodeColor: (first.record.color as string) || first.schema.color }
          : {};
        const cmd = new MoveNodeCommand(state.project, viewRef.current.$id, oldPos, newPos, meta);
        await executor.execute(cmd);
      } else {
        try {
          await state.project.updateView(updated);
        } catch {}
      }
    },
    [state, executor, records],
  );

  const handleViewportChange = useCallback(
    (viewport: Viewport) => {
      if (!state || !viewRef.current) return;
      const updated = { ...viewRef.current, viewport };
      viewRef.current = updated;

      if (viewportTimerRef.current) clearTimeout(viewportTimerRef.current);
      viewportTimerRef.current = setTimeout(async () => {
        if (!viewRef.current) return;
        try {
          await state.project.updateView({ ...viewRef.current, viewport });
        } catch {}
      }, 1000);
    },
    [state],
  );

  const handlePaneDoubleClick = useCallback(
    async (
      canvasPosition: { x: number; y: number },
      _screenPosition: { x: number; y: number },
    ) => {
      if (!state) return;
      if (canvasMode.type !== "select") return;

      const color = SKETCH_PRESETS[selectedPreset]?.color ?? SKETCH_PRESETS[0]!.color;
      const shapeSize = selectedShape === "circle" || selectedShape === "diamond"
        ? { width: 120, height: 120 }
        : {};
      const position = { ...canvasPosition, ...shapeSize };

      const cmd = new CreateNodeCommand(
        state.project, SKETCH_SCHEMA_ID,
        { name: "", color, shape: selectedShape },
        position, viewRef.current.$id, currentSpaceId,
        { nodeName: "sketch node", nodeColor: color },
      );
      await executor.execute(cmd);

      const freshView = await state.project.getView(viewRef.current.$id);
      setView(freshView);
      viewRef.current = freshView;

      if (cmd.recordId) {
        const record = await state.project.getRecord(SKETCH_SCHEMA_ID, cmd.recordId);
        setRecords((prev) => [...prev, { record, schema: SKETCH_SCHEMA }]);
        setInspecting({ record, schema: SKETCH_SCHEMA });
      }
      addToast("Node created", "success", 2000, color);
    },
    [state, executor, selectedPreset, selectedShape, currentSpaceId, addToast, canvasMode],
  );

  const handlePaneClick = useCallback(
    async (
      canvasPosition: { x: number; y: number },
      _screenPosition: { x: number; y: number },
      drawnRect?: { x: number; y: number; width: number; height: number },
    ) => {
      if (canvasMode.type !== "place") return;
      if (!state) return;

      const config = canvasMode.config;
      let position: ViewPosition;
      if (drawnRect) {
        position = { x: drawnRect.x, y: drawnRect.y, width: drawnRect.width, height: drawnRect.height };
      } else {
        const w = config.defaultSize?.width ?? 140;
        const h = config.defaultSize?.height ?? 50;
        position = { x: canvasPosition.x - w / 2, y: canvasPosition.y - h / 2, width: w, height: h };
      }

      if (config.kind === "new") {
        let record: TenonRecord;
        let schema: SchemaDefinition;
        if (config.typeId === SPACE_SCHEMA_ID) {
          const { space } = await state.project.createSpace(
            config.data.name as string || "New Space",
            currentSpaceId,
          );
          record = space;
          schema = await state.project.getSchema(space.$type);
        } else {
          record = await state.project.createRecord(config.typeId, config.data, currentSpaceId);
          schema = config.schema;
        }
        const updatedPositions = { ...viewRef.current.positions, [record.$id]: position };
        const updatedView = { ...viewRef.current, positions: updatedPositions };
        await state.project.updateView(updatedView);
        setView(updatedView);
        viewRef.current = updatedView;
        setRecords((prev) => [...prev, { record, schema }]);
        setInspecting({ record, schema });
        setPositionVersion((v) => v + 1);
        executor.clear();
      } else {
        const updatedPositions = { ...viewRef.current.positions, [config.record.$id]: position };
        const updatedView = { ...viewRef.current, positions: updatedPositions };
        await state.project.updateView(updatedView);
        setView(updatedView);
        viewRef.current = updatedView;
        if (!records.find((r) => r.record.$id === config.record.$id)) {
          setRecords((prev) => [...prev, { record: config.record, schema: config.schema }]);
        }
        setPositionVersion((v) => v + 1);
        executor.clear();
      }

      setCanvasMode({ type: "select" });
    },
    [canvasMode, state, executor, currentSpaceId, records],
  );

  const handleConnect = useCallback(
    async (sourceId: string, targetId: string) => {
      if (!state) return;
      const edge: Edge = { target: targetId, type: "related" };
      const cmd = new CreateEdgeCommand(state.project, sourceId, edge);
      await executor.execute(cmd);
      setEdges((prev) => [...prev, { sourceId, edge }]);
    },
    [state, executor],
  );

  const handleEdgeDelete = useCallback(
    async (sourceId: string, targetId: string, edgeType: string) => {
      if (!state) return;
      const cmd = new DeleteEdgeCommand(state.project, sourceId, targetId, edgeType);
      await executor.execute(cmd);
      setEdges((prev) =>
        prev.filter(
          (e) =>
            !(
              e.sourceId === sourceId &&
              e.edge.target === targetId &&
              e.edge.type === edgeType
            ),
        ),
      );
    },
    [state, executor],
  );

  const handleEdgeReconnect = useCallback(
    async (
      oldSourceId: string,
      oldTargetId: string,
      edgeType: string,
      newSourceId: string,
      newTargetId: string,
    ) => {
      if (!state) return;
      const oldEdge = edges.find(
        (e) => e.sourceId === oldSourceId && e.edge.target === oldTargetId && e.edge.type === edgeType,
      );
      if (!oldEdge) return;
      await state.project.reconnectEdge(oldSourceId, oldTargetId, edgeType, newSourceId, newTargetId);
      setEdges((prev) => {
        const filtered = prev.filter(
          (e) =>
            !(e.sourceId === oldSourceId && e.edge.target === oldTargetId && e.edge.type === edgeType),
        );
        return [...filtered, { sourceId: newSourceId, edge: { ...oldEdge.edge, target: newTargetId } }];
      });
      executor.clear();
    },
    [state, executor, edges],
  );

  const handleNodesDelete = useCallback(
    async (nodeIds: string[]) => {
      if (!state || !viewRef.current) return;
      const idSet = new Set(nodeIds);
      let hasPages = false;

      for (const id of nodeIds) {
        const found = records.find((r) => r.record.$id === id);
        if (found) {
          if (found.record.$type === IMAGE_SCHEMA_ID && found.record.asset) {
            await state.project.deleteAsset(found.record.asset as string).catch(() => {});
          }
          if (found.record.$type === PAGE_SCHEMA_ID) {
            closeTab(`page:${id}`);
            hasPages = true;
          }
          const cmd = new DeleteNodeCommand(state.project, found.record.$type, id, viewRef.current.$id, {
            nodeName: (found.record.name as string) || found.schema.label,
            nodeColor: (found.record.color as string) || found.schema.color,
          });
          await executor.execute(cmd);
        }
      }

      const freshView = await state.project.getView(viewRef.current.$id);
      setView(freshView);
      viewRef.current = freshView;

      setRecords((prev) => prev.filter((r) => !idSet.has(r.record.$id)));
      setEdges((prev) =>
        prev.filter((e) => !idSet.has(e.sourceId) && !idSet.has(e.edge.target)),
      );
      if (inspecting && idSet.has(inspecting.record.$id)) {
        setInspecting(null);
      }
      if (hasPages) await reloadProject();
    },
    [state, executor, records, inspecting, closeTab, reloadProject],
  );

  const handleEdgeDoubleClick = useCallback(
    (sourceId: string, targetId: string, edgeType: string, _position: { x: number; y: number }) => {
      setEdgeInspecting({ sourceId, targetId, edgeType });
    },
    [],
  );

  const handleEdgeContextMenu = useCallback(
    (_edgeId: string, sourceId: string, targetId: string, edgeType: string, position: { x: number; y: number }) => {
      setEdgeContextMenu({ edgeId: _edgeId, sourceId, targetId, edgeType, position });
    },
    [],
  );

  const deleteEdge = useCallback(async (sourceId: string, targetId: string, edgeType: string) => {
    if (!state) return;
    await state.project.removeEdge(sourceId, targetId, edgeType);
    setEdges((prev) =>
      prev.filter(
        (e) =>
          !(e.sourceId === sourceId && e.edge.target === targetId && e.edge.type === edgeType),
      ),
    );
    executor.clear();
  }, [state, executor]);

  const handleEdgeContextMenuDelete = useCallback(async () => {
    if (!edgeContextMenu) return;
    const { sourceId, targetId, edgeType } = edgeContextMenu;
    await deleteEdge(sourceId, targetId, edgeType);
    setEdgeContextMenu(null);
  }, [edgeContextMenu, deleteEdge]);

  const handleNodeDoubleClick = useCallback(
    async (recordId: string) => {
      const found = records.find((r) => r.record.$id === recordId);
      if (!found) return;

      if (found.record.$type === PAGE_SCHEMA_ID) {
        openPageTab(found.record.$id, (found.record.name as string) || "Untitled");
        return;
      }

      if (found.record.$type === SPACE_SCHEMA_ID) {
        const name = (found.record.name as string) || "Untitled Space";
        const color = (found.record.color as string) || found.schema.color;
        setSpacePath((prev) => [...prev, { id: recordId, name, color }]);
        if (state) {
          const views = await state.project.listViews();
          const spaceView = views.find((v) => v.spaceId === recordId);
          if (spaceView) {
            setView(spaceView);
            viewRef.current = spaceView;
          }
        }
      } else {
        setInspecting({ record: found.record, schema: found.schema });
      }
    },
    [records, state, openPageTab],
  );

  const handleInspectorSave = useCallback(
    async (data: Record<string, unknown>) => {
      if (!state || !inspecting) return;
      const oldData: Record<string, unknown> = {};
      for (const key of Object.keys(inspecting.record)) {
        if (!key.startsWith("$")) oldData[key] = (inspecting.record as Record<string, unknown>)[key];
      }
      const nodeName = (inspecting.record.name as string) || inspecting.schema.label;
      const nodeColor = (inspecting.record.color as string) || inspecting.schema.color;
      const cmd = new UpdateRecordCommand(
        state.project, inspecting.schema.id, inspecting.record.$id,
        oldData, data, { nodeName, nodeColor },
      );
      await executor.execute(cmd);
      const updated = await state.project.getRecord(inspecting.schema.id, inspecting.record.$id);
      setRecords((prev) =>
        prev.map((r) =>
          r.record.$id === updated.$id
            ? { record: updated, schema: r.schema }
            : r,
        ),
      );
      setInspecting({ record: updated, schema: inspecting.schema });
    },
    [state, executor, inspecting],
  );

  const executeCanvasDelete = useCallback(async ($id: string, $type: string, asset?: unknown) => {
    if (!state || !viewRef.current) return;

    if ($type === IMAGE_SCHEMA_ID && asset) {
      await state.project.deleteAsset(asset as string).catch(() => {});
    }
    await state.project.deleteRecord($type, $id);

    const { [$id]: _, ...remainingPositions } = viewRef.current.positions;
    const updatedView = { ...viewRef.current, positions: remainingPositions };
    await state.project.updateView(updatedView);
    setView(updatedView);
    viewRef.current = updatedView;

    setRecords((prev) => prev.filter((r) => r.record.$id !== $id));
    setEdges((prev) =>
      prev.filter((e) => e.sourceId !== $id && e.edge.target !== $id),
    );
    if (inspecting?.record.$id === $id) setInspecting(null);
    if ($type === PAGE_SCHEMA_ID) {
      closeTab(`page:${$id}`);
      await reloadProject();
    }
    executor.clear();
  }, [state, executor, inspecting, closeTab, reloadProject]);

  const handleInspectorDelete = useCallback(async () => {
    if (!state || !inspecting || !viewRef.current) return;
    const { $id, $type } = inspecting.record;

    if ($type === PAGE_SCHEMA_ID) {
      setPendingDelete({ id: $id, type: $type, name: (inspecting.record.name as string) || "Untitled" });
      setInspecting(null);
      return;
    }

    await executeCanvasDelete($id, $type, inspecting.record.asset);
    setInspecting(null);
  }, [state, inspecting, executeCanvasDelete]);

  const handleNodeResize = useCallback(
    async (recordId: string, width: number, height: number, x: number, y: number) => {
      if (!state || !viewRef.current) return;
      const existing = viewRef.current.positions[recordId];
      if (!existing) return;
      const oldPos = { [recordId]: { ...existing } };
      const newPos = { [recordId]: { ...existing, x, y, width, height } };
      viewRef.current = { ...viewRef.current, positions: { ...viewRef.current.positions, ...newPos } };

      const found = records.find((r) => r.record.$id === recordId);
      const meta = found
        ? { nodeName: (found.record.name as string) || found.schema.label, nodeColor: (found.record.color as string) || found.schema.color }
        : {};
      const cmd = new MoveNodeCommand(state.project, viewRef.current.$id, oldPos, newPos, meta, `Resize ${meta.nodeName || "node"}`);
      await executor.execute(cmd);
    },
    [state, executor, records],
  );

  const handleNodeContextMenu = useCallback(
    (recordId: string, position: { x: number; y: number }) => {
      setContextMenu({ recordId, position });
    },
    [],
  );

  const handleConvertRecord = useCallback(
    async (targetSchemaId: string) => {
      if (!state || !contextMenu) return;
      const found = records.find((r) => r.record.$id === contextMenu.recordId);
      if (!found) return;

      const converted = await state.project.convertRecord(
        found.record.$type,
        targetSchemaId,
        found.record.$id,
      );
      const targetSchema = await state.project.getSchema(targetSchemaId);

      setRecords((prev) =>
        prev.map((r) =>
          r.record.$id === converted.$id
            ? { record: converted, schema: targetSchema }
            : r,
        ),
      );
      if (inspecting?.record.$id === converted.$id) {
        setInspecting({ record: converted, schema: targetSchema });
      }
      setContextMenu(null);
      executor.clear();
    },
    [state, executor, contextMenu, records, inspecting],
  );

  const handleContextMenuDelete = useCallback(async () => {
    if (!state || !contextMenu || !viewRef.current) return;
    const found = records.find((r) => r.record.$id === contextMenu.recordId);
    if (!found) return;
    const { $id, $type } = found.record;

    if ($type === PAGE_SCHEMA_ID) {
      setPendingDelete({ id: $id, type: $type, name: (found.record.name as string) || "Untitled" });
      setContextMenu(null);
      return;
    }

    await executeCanvasDelete($id, $type, found.record.asset);
    setContextMenu(null);
  }, [state, contextMenu, records, executeCanvasDelete]);


  const handleRename = useCallback(
    async (recordId: string, newName: string) => {
      if (!state) return;
      const found = records.find((r) => r.record.$id === recordId);
      if (!found) return;
      const nameField = found.schema.fields.find((f) => f.type === "string");
      if (!nameField) return;
      const updated = await state.project.updateRecord(found.record.$type, recordId, {
        [nameField.id]: newName,
      });
      setRecords((prev) =>
        prev.map((r) =>
          r.record.$id === recordId ? { ...r, record: updated } : r,
        ),
      );
      if (inspecting?.record.$id === recordId) {
        setInspecting({ record: updated, schema: found.schema });
      }
      executor.clear();
    },
    [state, records, inspecting, executor],
  );

  const handleSelectionChange = useCallback(
    (ids: string[]) => {
      setSelectedNodeIds(ids);
    },
    [],
  );

  const handleDuplicateSelected = useCallback(
    async (ids: string[]) => {
      if (!state || !viewRef.current) return;
      for (const id of ids) {
        const found = records.find((r) => r.record.$id === id);
        if (!found) continue;
        const pos = viewRef.current.positions[id];
        if (!pos) continue;

        const data: Record<string, unknown> = {};
        for (const key of Object.keys(found.record)) {
          if (!key.startsWith("$")) data[key] = (found.record as Record<string, unknown>)[key];
        }

        const record = await state.project.createRecord(found.record.$type, data, found.record.$space ?? null);
        const newPos = { ...pos, x: pos.x + 20, y: pos.y + 20 };
        const updatedPositions = { ...viewRef.current.positions, [record.$id]: newPos };
        const updatedView = { ...viewRef.current, positions: updatedPositions };
        await state.project.updateView(updatedView);
        viewRef.current = updatedView;
        setView(updatedView);
        setRecords((prev) => [...prev, { record, schema: found.schema }]);
      }
      executor.clear();
    },
    [state, executor, records],
  );

  const handleNudge = useCallback(
    async (ids: string[], dx: number, dy: number) => {
      if (!state || !viewRef.current) return;

      const oldPos: Record<string, ViewPosition> = {};
      const newPos: Record<string, ViewPosition> = {};
      const updatedPositions = { ...viewRef.current.positions };

      for (const id of ids) {
        const pos = updatedPositions[id];
        if (!pos) continue;
        oldPos[id] = { ...pos };
        const nudged = { ...pos, x: pos.x + dx, y: pos.y + dy };
        newPos[id] = nudged;
        updatedPositions[id] = nudged;
      }

      const updated = { ...viewRef.current, positions: updatedPositions };
      viewRef.current = updated;

      if (Object.keys(newPos).length > 0) {
        const first = records.find((r) => ids.includes(r.record.$id));
        const meta = first
          ? { nodeName: (first.record.name as string) || first.schema.label, nodeColor: (first.record.color as string) || first.schema.color }
          : {};
        const cmd = new MoveNodeCommand(state.project, viewRef.current.$id, oldPos, newPos, meta);
        await executor.execute(cmd);
      }
    },
    [state, executor, records],
  );

  const handleCreateGroup = useCallback(
    async (ids: string[]) => {
      if (!state || !viewRef.current || ids.length < 2) return;
      const PADDING = 30;
      const LABEL_HEIGHT = 24;

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const id of ids) {
        const pos = viewRef.current.positions[id];
        if (!pos) continue;
        const w = pos.width ?? 140;
        const h = pos.height ?? 50;
        if (pos.x < minX) minX = pos.x;
        if (pos.y < minY) minY = pos.y;
        if (pos.x + w > maxX) maxX = pos.x + w;
        if (pos.y + h > maxY) maxY = pos.y + h;
      }

      const groupX = minX - PADDING;
      const groupY = minY - PADDING - LABEL_HEIGHT;
      const groupW = maxX - minX + PADDING * 2;
      const groupH = maxY - minY + PADDING * 2 + LABEL_HEIGHT;

      const record = await state.project.createRecord(GROUP_SCHEMA_ID, {
        name: "Group",
        color: "#a3a3a3",
        borderStyle: "dashed",
      }, currentSpaceId);

      const updatedPositions = { ...viewRef.current.positions };
      updatedPositions[record.$id] = { x: groupX, y: groupY, width: groupW, height: groupH };

      for (const id of ids) {
        const pos = updatedPositions[id];
        if (!pos) continue;
        updatedPositions[id] = {
          ...pos,
          x: pos.x - groupX,
          y: pos.y - groupY,
          group: record.$id,
        };
      }

      const updatedView = { ...viewRef.current, positions: updatedPositions };
      await state.project.updateView(updatedView);
      setView(updatedView);
      viewRef.current = updatedView;
      setRecords((prev) => [...prev, { record, schema: GROUP_SCHEMA }]);
      setSelectedNodeIds([]);
      executor.clear();
    },
    [state, executor, currentSpaceId],
  );

  const handleUngroup = useCallback(
    async (groupId: string) => {
      if (!state || !viewRef.current) return;
      const groupPos = viewRef.current.positions[groupId];
      if (!groupPos) return;

      const updatedPositions = { ...viewRef.current.positions };

      for (const [id, pos] of Object.entries(updatedPositions)) {
        if (pos.group === groupId) {
          const { group: _, ...rest } = pos;
          updatedPositions[id] = {
            ...rest,
            x: pos.x + groupPos.x,
            y: pos.y + groupPos.y,
          };
        }
      }

      delete updatedPositions[groupId];

      const found = records.find((r) => r.record.$id === groupId);
      if (found) {
        await state.project.deleteRecord(found.record.$type, groupId);
      }

      const updatedView = { ...viewRef.current, positions: updatedPositions };
      await state.project.updateView(updatedView);
      setView(updatedView);
      viewRef.current = updatedView;
      setRecords((prev) => prev.filter((r) => r.record.$id !== groupId));
      setContextMenu(null);
      executor.clear();
    },
    [state, executor, records],
  );

  const handleCopy = useCallback(
    (ids: string[]) => {
      if (!viewRef.current) return;
      const copiedIds = new Set(ids);
      const items: ClipboardEntry[] = [];
      for (const id of ids) {
        const found = records.find((r) => r.record.$id === id);
        const pos = viewRef.current.positions[id];
        if (!found || !pos) continue;
        const data: Record<string, unknown> = {};
        for (const key of Object.keys(found.record)) {
          if (!key.startsWith("$")) data[key] = (found.record as Record<string, unknown>)[key];
        }
        items.push({
          typeId: found.record.$type,
          data,
          schema: found.schema,
          relX: pos.x,
          relY: pos.y,
          width: pos.width,
          height: pos.height,
          originalId: id,
        });
      }

      if (items.length === 0) return;

      const minX = Math.min(...items.map((e) => e.relX));
      const minY = Math.min(...items.map((e) => e.relY));
      for (const item of items) {
        item.relX -= minX;
        item.relY -= minY;
      }

      const clipEdges: ClipboardEdge[] = [];
      for (const e of edges) {
        if (copiedIds.has(e.sourceId) && copiedIds.has(e.edge.target)) {
          clipEdges.push({
            sourceOriginalId: e.sourceId,
            targetOriginalId: e.edge.target,
            type: e.edge.type,
            label: e.edge.label ?? undefined,
          });
        }
      }

      clipboardRef.current = { entries: items, edges: clipEdges };
      addToast(`Copied ${items.length} node${items.length !== 1 ? "s" : ""}`, "info", 1500);
    },
    [records, edges, addToast],
  );

  const handlePaste = useCallback(
    async () => {
      if (!state || !clipboardRef.current) return;
      const { entries, edges: clipEdges } = clipboardRef.current;
      const center = getViewportCenter();
      const idMap = new Map<string, string>();
      const currentSpaceId = spacePath.length > 0 ? spacePath[spacePath.length - 1]!.id : null;

      for (const entry of entries) {
        const record = await state.project.createRecord(entry.typeId, { ...entry.data }, currentSpaceId);
        idMap.set(entry.originalId, record.$id);

        const newPos: ViewPosition = {
          x: center.x + entry.relX,
          y: center.y + entry.relY,
          ...(entry.width != null ? { width: entry.width } : {}),
          ...(entry.height != null ? { height: entry.height } : {}),
        };
        const updatedPositions = { ...viewRef.current.positions, [record.$id]: newPos };
        const updatedView = { ...viewRef.current, positions: updatedPositions };
        await state.project.updateView(updatedView);
        viewRef.current = updatedView;
        setView(updatedView);
        setRecords((prev) => [...prev, { record, schema: entry.schema }]);
      }

      for (const ce of clipEdges) {
        const newSource = idMap.get(ce.sourceOriginalId);
        const newTarget = idMap.get(ce.targetOriginalId);
        if (newSource && newTarget) {
          const newEdge: Edge = { target: newTarget, type: ce.type };
          await state.project.addEdge(newSource, newEdge);
          if (ce.label) {
            const updated = await state.project.updateEdge(newSource, newTarget, ce.type, { label: ce.label });
            setEdges((prev) => [...prev, { sourceId: newSource, edge: updated }]);
          } else {
            setEdges((prev) => [...prev, { sourceId: newSource, edge: newEdge }]);
          }
        }
      }

      executor.clear();
      addToast(`Pasted ${entries.length} node${entries.length !== 1 ? "s" : ""}`, "info", 1500);
    },
    [state, executor, spacePath, getViewportCenter, addToast],
  );

  const { canUndo, canRedo, undo, redo } = useProject();

  const undoWithToast = useCallback(async () => {
    const desc = executor.undoDescription;
    const meta = executor.undoMeta;
    await undo();
    if (desc) addToast(`Undo: ${desc}`, "info", 2000, meta?.nodeColor);
  }, [undo, executor, addToast]);

  const redoWithToast = useCallback(async () => {
    const desc = executor.redoDescription;
    const meta = executor.redoMeta;
    await redo();
    if (desc) addToast(`Redo: ${desc}`, "info", 2000, meta?.nodeColor);
  }, [redo, executor, addToast]);

  const handleDropOnSpace = useCallback(
    async (draggedNodeId: string, spaceNodeId: string) => {
      if (!state || !viewRef.current) return;
      const found = records.find((r) => r.record.$id === draggedNodeId);
      if (!found) return;

      setRecords((prev) => prev.filter((r) => r.record.$id !== draggedNodeId));
      setEdges((prev) =>
        prev.filter((e) => e.sourceId !== draggedNodeId && e.edge.target !== draggedNodeId),
      );
      if (inspecting?.record.$id === draggedNodeId) setInspecting(null);

      await state.project.moveRecord(found.record.$type, found.record.$id, spaceNodeId);
      const { [draggedNodeId]: _, ...remainingPositions } = viewRef.current.positions;
      const updatedView = { ...viewRef.current, positions: remainingPositions };
      await state.project.updateView(updatedView);
      setView(updatedView);
      viewRef.current = updatedView;
      setSpaceSummaries((prev) => {
        const existing = prev[spaceNodeId] ?? { total: 0, byType: [] };
        return { ...prev, [spaceNodeId]: { ...existing, total: existing.total + 1 } };
      });
      executor.clear();
    },
    [state, executor, records, inspecting],
  );

  const handleDropOnBreadcrumbSpace = useCallback(
    async (draggedNodeId: string, _targetSpaceId: string | null) => {
      if (!state || !viewRef.current || spacePath.length === 0) return;
      const found = records.find((r) => r.record.$id === draggedNodeId);
      if (!found) return;

      setRecords((prev) => prev.filter((r) => r.record.$id !== draggedNodeId));
      setEdges((prev) =>
        prev.filter((e) => e.sourceId !== draggedNodeId && e.edge.target !== draggedNodeId),
      );
      if (inspecting?.record.$id === draggedNodeId) setInspecting(null);

      const parentSpaceId = spacePath.length >= 2 ? spacePath[spacePath.length - 2]!.id : null;
      await state.project.moveRecord(found.record.$type, found.record.$id, parentSpaceId);
      const { [draggedNodeId]: _, ...remainingPositions } = viewRef.current.positions;
      const updatedView = { ...viewRef.current, positions: remainingPositions };
      await state.project.updateView(updatedView);
      setView(updatedView);
      viewRef.current = updatedView;
      executor.clear();
    },
    [state, executor, records, inspecting, spacePath],
  );

  const importImageAtPosition = useCallback(
    async (data: Uint8Array, filename: string, position: { x: number; y: number }) => {
      if (!state) return;
      const assetPath = await state.project.importAsset(data, filename);
      const ext = filename.split(".").pop()?.toLowerCase() ?? "";
      const mimeMap: Record<string, string> = {
        png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
        gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp",
      };
      const tempBlob = new Blob([data], { type: mimeMap[ext] ?? "image/png" });
      const tempUrl = URL.createObjectURL(tempBlob);
      const dims = await new Promise<{ width: number; height: number }>((resolve) => {
        const img = new Image();
        img.onload = () => { resolve({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(tempUrl); };
        img.onerror = () => { resolve({ width: 200, height: 160 }); URL.revokeObjectURL(tempUrl); };
        img.src = tempUrl;
      });
      const record = await state.project.createRecord(IMAGE_SCHEMA_ID, {
        asset: assetPath,
        caption: null,
        width: dims.width,
        height: dims.height,
      }, currentSpaceId);

      const aspect = dims.width / dims.height;
      const nodeW = 240;
      const nodeH = Math.round(nodeW / aspect);

      const updatedPositions = {
        ...viewRef.current.positions,
        [record.$id]: { ...position, width: nodeW, height: nodeH },
      };
      const updatedView = { ...viewRef.current, positions: updatedPositions };
      await state.project.updateView(updatedView);
      setView(updatedView);
      viewRef.current = updatedView;

      setRecords((prev) => [...prev, { record, schema: IMAGE_SCHEMA }]);
      executor.clear();
      return record;
    },
    [state, executor, currentSpaceId],
  );

  useEffect(() => {
    const imageExts = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"]);
    const unlisten = getCurrentWebview().onDragDropEvent(async (event) => {
      if (event.payload.type !== "drop") return;
      const imagePaths = event.payload.paths.filter((p) => {
        const ext = p.split(".").pop()?.toLowerCase() ?? "";
        return imageExts.has(ext);
      });
      if (imagePaths.length === 0) return;
      const center = getViewportCenter();
      let offset = 0;
      for (const filePath of imagePaths) {
        const rawArr = await invoke<number[]>("read_binary_file", { path: filePath });
        const rawData = new Uint8Array(rawArr);
        const filename = filePath.split("/").pop() ?? "image.png";
        await importImageAtPosition(rawData, filename, { x: center.x + offset, y: center.y });
        offset += 260;
      }
    });
    return () => { unlisten.then((fn) => fn()); };
  }, [importImageAtPosition, getViewportCenter]);

  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      const active = document.activeElement;
      if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || (active as HTMLElement).isContentEditable)) return;
      const items = e.clipboardData?.items;
      if (!items) return;

      const imageFiles: File[] = [];
      let pastedText = "";
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) imageFiles.push(file);
        } else if (item.type === "text/plain") {
          pastedText = e.clipboardData?.getData("text/plain") ?? "";
        }
      }

      if (imageFiles.length > 0) {
        e.preventDefault();
        const center = getViewportCenter();
        (async () => {
          let offset = 0;
          for (const file of imageFiles) {
            const buffer = await file.arrayBuffer();
            await importImageAtPosition(
              new Uint8Array(buffer),
              file.name || "pasted.png",
              { x: center.x + offset, y: center.y },
            );
            offset += 260;
          }
        })();
        return;
      }

      const trimmed = pastedText.trim();
      if (trimmed && looksLikeImageUrl(trimmed)) {
        e.preventDefault();
        const center = getViewportCenter();
        (async () => {
          const result = await downloadImage(trimmed);
          if (result) {
            await importImageAtPosition(result.data, result.filename, center);
          }
        })();
      }
    }
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [importImageAtPosition, getViewportCenter]);

  const selectedRecords = records.filter((r) => selectedNodeIds.includes(r.record.$id));
  const selectedSketchRecords = selectedRecords.filter((r) => r.record.$type === SKETCH_SCHEMA_ID);

  const handleBulkDelete = useCallback(async () => {
    if (!state || !viewRef.current) return;
    const ids = selectedNodeIds;
    const idSet = new Set(ids);
    let hasPages = false;

    for (const id of ids) {
      const found = records.find((r) => r.record.$id === id);
      if (found) {
        if (found.record.$type === IMAGE_SCHEMA_ID && found.record.asset) {
          await state.project.deleteAsset(found.record.asset as string).catch(() => {});
        }
        if (found.record.$type === PAGE_SCHEMA_ID) {
          closeTab(`page:${id}`);
          hasPages = true;
        }
        await state.project.deleteRecord(found.record.$type, id);
      }
    }

    const remainingPositions = { ...viewRef.current.positions };
    for (const id of ids) delete remainingPositions[id];
    const updatedView = { ...viewRef.current, positions: remainingPositions };
    await state.project.updateView(updatedView);
    setView(updatedView);
    viewRef.current = updatedView;

    setRecords((prev) => prev.filter((r) => !idSet.has(r.record.$id)));
    setEdges((prev) =>
      prev.filter((e) => !idSet.has(e.sourceId) && !idSet.has(e.edge.target)),
    );
    if (inspecting && idSet.has(inspecting.record.$id)) setInspecting(null);
    setSelectedNodeIds([]);
    executor.clear();
    if (hasPages) await reloadProject();
  }, [state, executor, selectedNodeIds, records, inspecting, closeTab, reloadProject]);

  const handleBulkRecolor = useCallback(
    async (color: string) => {
      if (!state) return;
      for (const cr of selectedSketchRecords) {
        await state.project.updateRecord(SKETCH_SCHEMA_ID, cr.record.$id, {
          name: cr.record.name ?? "",
          color,
          shape: cr.record.shape ?? "rectangle",
        });
      }
      setRecords((prev) =>
        prev.map((r) => {
          if (r.record.$type === SKETCH_SCHEMA_ID && selectedNodeIds.includes(r.record.$id)) {
            return { ...r, record: { ...r.record, color } };
          }
          return r;
        }),
      );
      if (inspecting && selectedNodeIds.includes(inspecting.record.$id) && inspecting.record.$type === SKETCH_SCHEMA_ID) {
        setInspecting({ ...inspecting, record: { ...inspecting.record, color } });
      }
      executor.clear();
    },
    [state, executor, selectedSketchRecords, selectedNodeIds, inspecting],
  );

  const handleBulkConvert = useCallback(
    async (targetSchemaId: string) => {
      if (!state) return;
      const targetSchema = await state.project.getSchema(targetSchemaId);
      const convertedIds = new Set<string>();

      for (const cr of selectedSketchRecords) {
        const converted = await state.project.convertRecord(
          cr.record.$type,
          targetSchemaId,
          cr.record.$id,
        );
        convertedIds.add(converted.$id);
        setRecords((prev) =>
          prev.map((r) =>
            r.record.$id === converted.$id
              ? { record: converted, schema: targetSchema }
              : r,
          ),
        );
      }

      if (inspecting && convertedIds.has(inspecting.record.$id)) {
        const freshRecord = await state.project.getRecord(targetSchemaId, inspecting.record.$id);
        setInspecting({ record: freshRecord, schema: targetSchema });
      }
      executor.clear();
    },
    [state, executor, selectedSketchRecords, inspecting],
  );

  const getMaxZ = useCallback((): number => {
    let max = 0;
    for (const pos of Object.values(viewRef.current.positions)) {
      if (pos.z != null && pos.z > max) max = pos.z;
    }
    return max;
  }, []);

  const getMinZ = useCallback((): number => {
    let min = 0;
    for (const pos of Object.values(viewRef.current.positions)) {
      if (pos.z != null && pos.z < min) min = pos.z;
    }
    return min;
  }, []);

  const handleBringToFront = useCallback(
    async (ids: string[]) => {
      if (!state || !viewRef.current) return;
      const maxZ = getMaxZ();
      const newZ = maxZ + 1;
      const oldPos: Record<string, ViewPosition> = {};
      const newPos: Record<string, ViewPosition> = {};
      for (const id of ids) {
        const existing = viewRef.current.positions[id];
        if (!existing) continue;
        oldPos[id] = { ...existing };
        newPos[id] = { ...existing, z: newZ };
      }
      if (Object.keys(newPos).length === 0) return;
      const first = records.find((r) => ids.includes(r.record.$id));
      const meta = first
        ? { nodeName: (first.record.name as string) || first.schema.label, nodeColor: (first.record.color as string) || first.schema.color }
        : {};
      const cmd = new MoveNodeCommand(state.project, viewRef.current.$id, oldPos, newPos, meta, "Bring to front");
      await executor.execute(cmd);
      viewRef.current = { ...viewRef.current, positions: { ...viewRef.current.positions, ...newPos } };
      setView(viewRef.current);
      setPositionVersion((v) => v + 1);
    },
    [state, executor, records, getMaxZ],
  );

  const handleSendToBack = useCallback(
    async (ids: string[]) => {
      if (!state || !viewRef.current) return;
      const minZ = getMinZ();
      const newZ = minZ - 1;
      const oldPos: Record<string, ViewPosition> = {};
      const newPos: Record<string, ViewPosition> = {};
      for (const id of ids) {
        const existing = viewRef.current.positions[id];
        if (!existing) continue;
        oldPos[id] = { ...existing };
        newPos[id] = { ...existing, z: newZ };
      }
      if (Object.keys(newPos).length === 0) return;
      const first = records.find((r) => ids.includes(r.record.$id));
      const meta = first
        ? { nodeName: (first.record.name as string) || first.schema.label, nodeColor: (first.record.color as string) || first.schema.color }
        : {};
      const cmd = new MoveNodeCommand(state.project, viewRef.current.$id, oldPos, newPos, meta, "Send to back");
      await executor.execute(cmd);
      viewRef.current = { ...viewRef.current, positions: { ...viewRef.current.positions, ...newPos } };
      setView(viewRef.current);
      setPositionVersion((v) => v + 1);
    },
    [state, executor, records, getMinZ],
  );

  useCanvasKeyboard({
    enabled: !!state,
    onUndo: undoWithToast,
    onRedo: redoWithToast,
    canUndo,
    canRedo,
    selectedNodeIds,
    onSelectAll: useCallback(() => selectAllRef.current?.(), []),
    onDuplicateSelected: handleDuplicateSelected,
    onGroupSelected: handleCreateGroup,
    onNudge: handleNudge,
    onEscape: handleEscape,
    onSearch: useCallback(() => setSearchOpen((s) => !s), []),
    onCopy: handleCopy,
    onPaste: handlePaste,
    onBringToFront: handleBringToFront,
    onSendToBack: handleSendToBack,
    gridSize: settings.canvas.gridSize,
  });

  const handleCreateTypeFromSelection = useCallback(() => {
    setShowCreateType(true);
    setNewTypeName("");
    setNewTypeColor("#3b82f6");
  }, []);

  const handleCreateTypeConfirm = useCallback(async () => {
    if (!state || !newTypeName.trim()) return;
    const name = newTypeName.trim();
    const id = name
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");
    if (!id) return;

    const schema: SchemaDefinition = {
      id,
      label: name,
      pluralLabel: name.endsWith("s") ? name : name + "s",
      color: newTypeColor,
      icon: "box",
      exportable: true,
      fields: [{ id: "name", type: "string", label: "Name", required: true }],
    };

    await state.project.addSchema(schema);

    for (const cr of selectedSketchRecords) {
      const converted = await state.project.convertRecord(
        cr.record.$type,
        id,
        cr.record.$id,
      );
      setRecords((prev) =>
        prev.map((r) =>
          r.record.$id === converted.$id
            ? { record: converted, schema }
            : r,
        ),
      );
    }

    setShowCreateType(false);
    setSelectedNodeIds([]);
    await reloadProject();
    executor.clear();
  }, [state, executor, newTypeName, newTypeColor, selectedSketchRecords, reloadProject]);

  const offCanvasRecords = records.filter(
    (cr) => !view?.positions[cr.record.$id],
  );

  const blobCacheRef = useRef(new Map<string, string>());
  const assetUrlFn = useMemo(() => {
    if (!state) return null;
    const cache = blobCacheRef.current;
    return async (relativePath: string): Promise<string> => {
      const cached = cache.get(relativePath);
      if (cached) return cached;
      const fullPath = `${state.projectPath}/${relativePath}`;
      const arr = await invoke<number[]>("read_binary_file", { path: fullPath });
      const ext = relativePath.split(".").pop()?.toLowerCase() ?? "";
      const mimeMap: Record<string, string> = {
        png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
        gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp",
      };
      const blob = new Blob([new Uint8Array(arr)], { type: mimeMap[ext] ?? "image/png" });
      const url = URL.createObjectURL(blob);
      cache.set(relativePath, url);
      return url;
    };
  }, [state]);

  if (loadError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-red-400">
        <p className="text-sm font-semibold">Canvas failed to load</p>
        <pre className="max-w-lg whitespace-pre-wrap rounded bg-neutral-800 p-3 text-xs text-red-300">
          {loadError}
        </pre>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex h-full items-center justify-center text-neutral-500">
        Loading canvas…
      </div>
    );
  }

  return (
    <OpenUrlContext.Provider value={tauriOpenUrl}>
    <AssetUrlContext.Provider value={assetUrlFn}>
    <div ref={containerRef} style={{
      position: "relative",
      width: "100%",
      height: "100%",
    }}>

      {spacePath.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            boxShadow: `inset 0 0 12px 2px ${spacePath[spacePath.length - 1]!.color}30`,
            pointerEvents: "none",
            zIndex: 9999,
          }}
        />
      )}

      {spacePath.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 10,
            padding: "8px 8px",
            display: "flex",
            alignItems: "center",
            gap: 2,
            ...(dragging ? {
              background: nearBreadcrumb ? "rgba(139, 92, 246, 0.3)" : "rgba(139, 92, 246, 0.08)",
              borderBottom: nearBreadcrumb ? "2px solid #8b5cf6" : "2px solid rgba(139, 92, 246, 0.3)",
              minHeight: 44,
            } : {}),
            transition: "background 0.15s, border-bottom 0.15s, min-height 0.15s",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              background: "rgba(0,0,0,0.85)",
              borderRadius: 6,
              padding: "6px 10px",
              fontSize: 12,
            }}
          >
            <button
              onClick={() => setSpacePath([])}
              style={{
                background: "none",
                border: "none",
                color: "#888",
                cursor: "pointer",
                fontSize: 12,
                padding: "2px 4px",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "#ddd"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "#888"; }}
            >
              Root
            </button>
            {spacePath.map((entry, i) => (
              <span key={entry.id} style={{ display: "flex", alignItems: "center", gap: 2 }}>
                <ChevronRightIcon size={10} style={{ color: "#555" }} />
                <button
                  onClick={() => setSpacePath((prev) => prev.slice(0, i + 1))}
                  style={{
                    background: "none",
                    border: "none",
                    color: i === spacePath.length - 1 ? "#ddd" : "#888",
                    cursor: "pointer",
                    fontSize: 12,
                    padding: "2px 4px",
                    fontWeight: i === spacePath.length - 1 ? 600 : 400,
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "#ddd"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = i === spacePath.length - 1 ? "#ddd" : "#888"; }}
                >
                  {entry.name}
                </button>
              </span>
            ))}
          </div>
          {dragging && (
            <span style={{ marginLeft: 8, fontSize: 11, color: nearBreadcrumb ? "#c4b5fd" : "#8b5cf688", fontWeight: 500, transition: "color 0.15s" }}>
              {nearBreadcrumb ? "Release to move out" : "Drag here to move out"}
            </span>
          )}
        </div>
      )}

      {filterOpen && (
        <FilterBar
          records={records}
          schemas={state.schemas}
          onFilterChange={setFilterMatchIds}
          onClose={() => {
            setFilterOpen(false);
            setFilterMatchIds(null);
          }}
        />
      )}

      <CanvasView
        records={records}
        edges={edges}
        view={view}
        snapToGrid={snapToGrid}
        selectAllRef={selectAllRef}
        panToNodeRef={panToNodeRef}
        dimmedNodeIds={filterMatchIds ? new Set(records.filter((r) => !filterMatchIds.has(r.record.$id)).map((r) => r.record.$id)) : undefined}
        positionVersion={positionVersion}
        spaceSummaries={spaceSummaries}
        onPositionsChange={handlePositionsChange}
        onViewportChange={handleViewportChange}
        onNodeDoubleClick={handleNodeDoubleClick}
        onPaneDoubleClick={handlePaneDoubleClick}
        onPaneClick={handlePaneClick}
        cursorStyle={canvasMode.type === "place" ? "crosshair" : undefined}
        onConnect={handleConnect}
        onNodesDelete={handleNodesDelete}
        onEdgeDelete={handleEdgeDelete}
        onNodeContextMenu={handleNodeContextMenu}
        onNodeResize={handleNodeResize}
        onEdgeDoubleClick={handleEdgeDoubleClick}
        onEdgeContextMenu={handleEdgeContextMenu}
        onEdgeReconnect={handleEdgeReconnect}
        onSelectionChange={handleSelectionChange}
        onRename={handleRename}
        onDropOnSpace={handleDropOnSpace}
        onDropOnBreadcrumbSpace={spacePath.length > 0 ? handleDropOnBreadcrumbSpace : undefined}
        lodThresholds={{ dot: settings.canvas.lodDotThreshold, badge: settings.canvas.lodBadgeThreshold }}
        onDragStateChange={(s: DragState, near?: boolean) => {
          const isDragging = s === "dragging";
          setDragging(isDragging);
          setNearBreadcrumb(isDragging && (near ?? false));
        }}
      />

      <SketchToolbar
        selectedColorIndex={selectedPreset}
        selectedShape={selectedShape}
        onSelectColor={setSelectedPreset}
        onSelectShape={setSelectedShape}
        snapToGrid={snapToGrid}
        onSnapToggle={() => setSnapToGrid((s) => !s)}
        filterActive={filterOpen}
        onFilterToggle={() => {
          setFilterOpen((s) => {
            if (s) setFilterMatchIds(null);
            return !s;
          });
        }}
        onCreateText={() => {
          const color = SKETCH_PRESETS[selectedPreset]?.color ?? "#eab308";
          setCanvasMode({ type: "place", config: { kind: "new", typeId: TEXT_SCHEMA_ID, data: { body: null, color }, schema: TEXT_SCHEMA, defaultSize: { width: 200, height: 100 } } });
        }}
        onCreateSpace={() => {
          setCanvasMode({ type: "place", config: { kind: "new", typeId: SPACE_SCHEMA_ID, data: { name: "New Space" }, schema: { id: SPACE_SCHEMA_ID, label: "Space", pluralLabel: "Spaces", color: "#8b5cf6", icon: "space", exportable: false, fields: [] }, defaultSize: { width: 180, height: 80 } } });
        }}
        onCreatePage={() => {
          setCanvasMode({ type: "place", config: { kind: "new", typeId: PAGE_SCHEMA_ID, data: { name: "Untitled", body: null }, schema: PAGE_SCHEMA, defaultSize: { width: 180, height: 100 } } });
        }}
        onCreateImage={async () => {
          if (!state) return;
          const selected = await tauriOpen({
            title: "Choose an image",
            filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"] }],
            multiple: false,
          });
          if (!selected) return;
          const filePath = typeof selected === "string" ? selected : selected;
          const rawArr = await invoke<number[]>("read_binary_file", { path: filePath });
          const rawData = new Uint8Array(rawArr);
          const filename = filePath.split("/").pop() ?? "image.png";
          const assetPath = await state.project.importAsset(rawData, filename);

          const ext = filename.split(".").pop()?.toLowerCase() ?? "";
          const mimeMap: Record<string, string> = {
            png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
            gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp",
          };
          const tempBlob = new Blob([rawData], { type: mimeMap[ext] ?? "image/png" });
          const tempUrl = URL.createObjectURL(tempBlob);
          const dims = await new Promise<{ width: number; height: number }>((resolve) => {
            const img = new Image();
            img.onload = () => { resolve({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(tempUrl); };
            img.onerror = () => { resolve({ width: 200, height: 160 }); URL.revokeObjectURL(tempUrl); };
            img.src = tempUrl;
          });

          const record = await state.project.createRecord(IMAGE_SCHEMA_ID, {
            asset: assetPath,
            caption: null,
            width: dims.width,
            height: dims.height,
          }, currentSpaceId);

          const aspect = dims.width / dims.height;
          const nodeW = 240;
          const nodeH = Math.round(nodeW / aspect);
          setCanvasMode({ type: "place", config: { kind: "existing", record, schema: IMAGE_SCHEMA, defaultSize: { width: nodeW, height: nodeH } } });
        }}
        onCreateLink={() => {
          setCanvasMode({ type: "place", config: { kind: "new", typeId: LINK_SCHEMA_ID, data: { url: "", title: null, description: null, favicon: null }, schema: LINK_SCHEMA, defaultSize: { width: 240, height: 60 } } });
        }}
        isPlaceMode={canvasMode.type === "place"}
        placingLabel={canvasMode.type === "place" ? canvasMode.config.schema.label : undefined}
        onCancelPlace={() => setCanvasMode({ type: "select" })}
      />

      {selectedNodeIds.length >= 2 && (
        <SelectionToolbar
          count={selectedNodeIds.length}
          sketchCount={selectedSketchRecords.length}
          schemas={state.schemas}
          onBulkDelete={handleBulkDelete}
          onBulkRecolor={handleBulkRecolor}
          onBulkConvert={handleBulkConvert}
          onCreateTypeFromSelection={handleCreateTypeFromSelection}
          onBringToFront={() => handleBringToFront(selectedNodeIds)}
          onSendToBack={() => handleSendToBack(selectedNodeIds)}
        />
      )}

      {showCreateType && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 30,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          onClick={() => setShowCreateType(false)}
        >
          <div
            style={{
              background: "#1e1e1e",
              border: "1px solid #444",
              borderRadius: 8,
              padding: 20,
              width: 320,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: 14, fontWeight: 600, color: "#eee", marginBottom: 12 }}>
              Create type from {selectedSketchRecords.length} node{selectedSketchRecords.length !== 1 ? "s" : ""}
            </div>
            <input
              type="text"
              value={newTypeName}
              onChange={(e) => setNewTypeName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleCreateTypeConfirm(); if (e.key === "Escape") setShowCreateType(false); }}
              placeholder="Type name (e.g. Task)"
              autoFocus
              style={{
                width: "100%",
                background: "#111",
                border: "1px solid #555",
                borderRadius: 4,
                padding: "8px 10px",
                color: "#eee",
                fontSize: 13,
                outline: "none",
                marginBottom: 10,
              }}
            />
            <div style={{ display: "flex", gap: 4, marginBottom: 12 }}>
              {["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899", "#6b7280"].map((c) => (
                <button
                  key={c}
                  onClick={() => setNewTypeColor(c)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 4,
                    background: c,
                    border: newTypeColor === c ? "2px solid #fff" : "2px solid transparent",
                    cursor: "pointer",
                  }}
                />
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button
                onClick={() => setShowCreateType(false)}
                style={{
                  padding: "6px 14px",
                  background: "transparent",
                  border: "1px solid #444",
                  borderRadius: 4,
                  color: "#999",
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateTypeConfirm}
                disabled={!newTypeName.trim()}
                style={{
                  padding: "6px 14px",
                  background: "#2563eb",
                  border: "none",
                  borderRadius: 4,
                  color: "#fff",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  opacity: newTypeName.trim() ? 1 : 0.5,
                }}
              >
                Create & Convert
              </button>
            </div>
          </div>
        </div>
      )}

      {offCanvasRecords.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            zIndex: 10,
            background: "rgba(0,0,0,0.85)",
            borderRadius: 6,
            padding: "8px 12px",
            maxHeight: 200,
            overflowY: "auto",
            minWidth: 160,
          }}
        >
          <div
            style={{
              fontSize: 10,
              color: "#888",
              textTransform: "uppercase",
              letterSpacing: 1,
              marginBottom: 4,
            }}
          >
            Off-canvas ({offCanvasRecords.length})
          </div>
          {offCanvasRecords.map((cr) => {
            const nameField = cr.schema.fields.find(
              (f) => f.type === "string",
            );
            const name = nameField
              ? String(cr.record[nameField.id] ?? "")
              : cr.record.$id.slice(0, 10);
            return (
              <button
                key={cr.record.$id}
                onClick={() => setCanvasMode({ type: "place", config: { kind: "existing", record: cr.record, schema: cr.schema } })}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  width: "100%",
                  padding: "4px 6px",
                  background: "transparent",
                  border: "none",
                  color: "#ccc",
                  fontSize: 11,
                  cursor: "pointer",
                  borderRadius: 4,
                  textAlign: "left",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "#333";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.background =
                    "transparent";
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 2,
                    background: cr.schema.color,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {name || "Unnamed"}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {contextMenu && (() => {
        const found = records.find((r) => r.record.$id === contextMenu.recordId);
        if (!found) return null;
        const isSketch = found.record.$type === SKETCH_SCHEMA_ID;
        const isSpace = found.record.$type === SPACE_SCHEMA_ID;
        const isGroup = found.record.$type === GROUP_SCHEMA_ID;
        const spaceTargets = records
          .filter((r) => r.record.$type === SPACE_SCHEMA_ID && r.record.$id !== contextMenu.recordId)
          .map((r) => ({ id: r.record.$id, name: (r.record.name as string) || "Untitled" }));
        return (
          <NodeContextMenu
            position={contextMenu.position}
            isSketch={isSketch}
            isSpace={isSpace}
            isGroup={isGroup}
            currentTypeId={found.record.$type}
            currentSpaceId={currentSpaceId}
            schemas={state.schemas}
            spaceTargets={spaceTargets}
            onEdit={() => {
              setInspecting({ record: found.record, schema: found.schema });
              setContextMenu(null);
            }}
            onConvert={handleConvertRecord}
            onMoveToSpace={async (targetSpaceId) => {
              if (!state) return;
              await state.project.moveRecord(found.record.$type, found.record.$id, targetSpaceId);
              const { [found.record.$id]: _, ...remainingPositions } = viewRef.current.positions;
              const updatedView = { ...viewRef.current, positions: remainingPositions };
              await state.project.updateView(updatedView);
              setView(updatedView);
              viewRef.current = updatedView;
              setRecords((prev) => prev.filter((r) => r.record.$id !== found.record.$id));
              setEdges((prev) =>
                prev.filter((e) => e.sourceId !== found.record.$id && e.edge.target !== found.record.$id),
              );
              if (targetSpaceId) {
                setSpaceSummaries((prev) => {
                  const existing = prev[targetSpaceId] ?? { total: 0, byType: [] };
                  return { ...prev, [targetSpaceId]: { ...existing, total: existing.total + 1 } };
                });
              }
              setContextMenu(null);
              executor.clear();
            }}
            onUngroup={isGroup ? () => handleUngroup(contextMenu.recordId) : undefined}
            onBringToFront={() => handleBringToFront([contextMenu.recordId])}
            onSendToBack={() => handleSendToBack([contextMenu.recordId])}
            onDelete={handleContextMenuDelete}
            onClose={() => setContextMenu(null)}
          />
        );
      })()}

      {edgeContextMenu && (() => {
        const sourceRec = records.find((r) => r.record.$id === edgeContextMenu.sourceId);
        const targetRec = records.find((r) => r.record.$id === edgeContextMenu.targetId);
        const getName = (rec?: { record: TenonRecord; schema: SchemaDefinition }) => {
          if (!rec) return "Untitled";
          const f = rec.schema.fields.find((ff) => ff.type === "string");
          return f ? (String(rec.record[f.id] ?? "") || "Untitled") : "Untitled";
        };
        return (
          <EdgeContextMenu
            position={edgeContextMenu.position}
            sourceName={getName(sourceRec)}
            targetName={getName(targetRec)}
            onEdit={() => {
              setEdgeInspecting({
                sourceId: edgeContextMenu.sourceId,
                targetId: edgeContextMenu.targetId,
                edgeType: edgeContextMenu.edgeType,
              });
              setEdgeContextMenu(null);
            }}
            onGoToSource={() => {
              panToNodeRef.current?.(edgeContextMenu.sourceId);
              if (sourceRec) setInspecting({ record: sourceRec.record, schema: sourceRec.schema });
            }}
            onGoToTarget={() => {
              panToNodeRef.current?.(edgeContextMenu.targetId);
              if (targetRec) setInspecting({ record: targetRec.record, schema: targetRec.schema });
            }}
            onDelete={handleEdgeContextMenuDelete}
            onClose={() => setEdgeContextMenu(null)}
          />
        );
      })()}

      {edgeInspecting && (() => {
        const match = edges.find(
          (e) =>
            e.sourceId === edgeInspecting.sourceId &&
            e.edge.target === edgeInspecting.targetId &&
            e.edge.type === edgeInspecting.edgeType,
        );
        if (!match) return null;
        return (
          <EdgeInspector
            edge={match.edge}
            sourceId={match.sourceId}
            onUpdate={async (updates) => {
              if (!state) return;
              const { sourceId, targetId, edgeType } = edgeInspecting;
              const updated = await state.project.updateEdge(sourceId, targetId, edgeType, updates);
              setEdges((prev) =>
                prev.map((e) =>
                  e.sourceId === sourceId && e.edge.target === targetId && e.edge.type === edgeType
                    ? { ...e, edge: updated }
                    : e,
                ),
              );
              executor.clear();
            }}
            onDelete={async () => {
              const { sourceId, targetId, edgeType } = edgeInspecting;
              await deleteEdge(sourceId, targetId, edgeType);
              setEdgeInspecting(null);
            }}
            onClose={() => setEdgeInspecting(null)}
          />
        );
      })()}

      {searchOpen && (
        <SearchOverlay
          records={records}
          onSelect={(id) => {
            panToNodeRef.current?.(id);
            const found = records.find((r) => r.record.$id === id);
            if (found) setInspecting({ record: found.record, schema: found.schema });
          }}
          onClose={() => setSearchOpen(false)}
        />
      )}

      {inspecting && (
        <RecordInspector
          record={inspecting.record}
          schema={inspecting.schema}
          schemas={state.schemas}
          onSave={handleInspectorSave}
          onDelete={handleInspectorDelete}
          onConvert={async (targetSchemaId) => {
            if (!state || !inspecting) return;
            const converted = await state.project.convertRecord(
              inspecting.record.$type,
              targetSchemaId,
              inspecting.record.$id,
            );
            const targetSchema = await state.project.getSchema(targetSchemaId);
            setRecords((prev) =>
              prev.map((r) =>
                r.record.$id === converted.$id
                  ? { record: converted, schema: targetSchema }
                  : r,
              ),
            );
            setInspecting({ record: converted, schema: targetSchema });
            executor.clear();
          }}
          onFetchLinkMeta={inspecting.record.$type === LINK_SCHEMA_ID ? fetchLinkMeta : undefined}
          onReplaceImage={inspecting.record.$type === IMAGE_SCHEMA_ID ? async () => {
            if (!state || !inspecting) return;
            const selected = await tauriOpen({
              title: "Choose an image",
              filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"] }],
              multiple: false,
            });
            if (!selected) return;
            const filePath = typeof selected === "string" ? selected : selected;
            const oldAsset = inspecting.record.asset as string | null;
            if (oldAsset) {
              await state.project.deleteAsset(oldAsset);
              blobCacheRef.current.delete(oldAsset);
            }
            const rawData = await invoke<number[]>("read_binary_file", { path: filePath }).then((arr) => new Uint8Array(arr));
            const newAsset = await state.project.importAsset(rawData, filePath.split("/").pop() ?? "image.png");
            const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
            const mimeMap: Record<string, string> = {
              png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
              gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp",
            };
            const tempBlob = new Blob([rawData], { type: mimeMap[ext] ?? "image/png" });
            const tempUrl = URL.createObjectURL(tempBlob);
            const dims = await new Promise<{ width: number; height: number }>((resolve) => {
              const img = new Image();
              img.onload = () => { resolve({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(tempUrl); };
              img.onerror = () => { resolve({ width: 200, height: 160 }); URL.revokeObjectURL(tempUrl); };
              img.src = tempUrl;
            });
            const updated = await state.project.updateRecord(IMAGE_SCHEMA_ID, inspecting.record.$id, {
              asset: newAsset, width: dims.width, height: dims.height,
            });
            setRecords((prev) => prev.map((r) => r.record.$id === updated.$id ? { ...r, record: updated } : r));
            setInspecting({ record: updated, schema: inspecting.schema });
            executor.clear();
          } : undefined}
          onImportImageUrl={inspecting.record.$type === IMAGE_SCHEMA_ID ? async (imageUrl: string) => {
            if (!state || !inspecting) return;
            const result = await downloadImage(imageUrl);
            if (!result) return;
            const oldAsset = inspecting.record.asset as string | null;
            if (oldAsset) {
              await state.project.deleteAsset(oldAsset);
              blobCacheRef.current.delete(oldAsset);
            }
            const newAsset = await state.project.importAsset(result.data, result.filename);
            const ext = result.filename.split(".").pop()?.toLowerCase() ?? "";
            const mimeMap: Record<string, string> = {
              png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
              gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp",
            };
            const tempBlob = new Blob([result.data], { type: mimeMap[ext] ?? "image/png" });
            const tempUrl = URL.createObjectURL(tempBlob);
            const dims = await new Promise<{ width: number; height: number }>((resolve) => {
              const img = new Image();
              img.onload = () => { resolve({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(tempUrl); };
              img.onerror = () => { resolve({ width: 200, height: 160 }); URL.revokeObjectURL(tempUrl); };
              img.src = tempUrl;
            });
            const updated = await state.project.updateRecord(IMAGE_SCHEMA_ID, inspecting.record.$id, {
              asset: newAsset, width: dims.width, height: dims.height,
            });
            setRecords((prev) => prev.map((r) => r.record.$id === updated.$id ? { ...r, record: updated } : r));
            setInspecting({ record: updated, schema: inspecting.schema });
            executor.clear();
          } : undefined}
          onClose={() => setInspecting(null)}
        />
      )}
      {pendingDelete && (
        <ConfirmDialog
          title="Delete Page"
          message={`Delete "${pendingDelete.name}"? This cannot be undone.`}
          onConfirm={async () => {
            const { id, type } = pendingDelete;
            setPendingDelete(null);
            await executeCanvasDelete(id, type);
          }}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
    </AssetUrlContext.Provider>
    </OpenUrlContext.Provider>
  );
}
