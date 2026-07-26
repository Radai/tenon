import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  useReactFlow,
  applyNodeChanges,
  type Node,
  type NodeChange,
  type Edge as XYEdge,
  type Viewport,
  type Connection,
  ReactFlowProvider,
  MarkerType,
  MiniMap,
  SelectionMode,
  ConnectionMode,
  type OnSelectionChangeParams,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type {
  SchemaDefinition,
  TenonRecord,
  Edge as DomainEdge,
  ViewFile,
  ViewPosition,
} from "@tenon/core";
import { SPACE_SCHEMA_ID, GROUP_SCHEMA_ID } from "@tenon/core";
import { RecordNode, ZoomLevelContext, LodThresholdsContext, type RecordNodeData, type SpaceChildSummary, type LodThresholds } from "./RecordNode";

const nodeTypes = { record: RecordNode };

const handleVisibilityCSS = `
.react-flow {
  position: relative;
  z-index: 0;
}
.react-flow__handle {
  width: 8px !important;
  height: 8px !important;
  background: #555 !important;
  border: 1.5px solid #999 !important;
  opacity: 0;
  transition: opacity 0.15s;
}
.react-flow__node:hover .react-flow__handle,
.react-flow.connecting .react-flow__handle {
  opacity: 1;
}
.tenon-near-breadcrumb .react-flow__node.dragging {
  filter: drop-shadow(0 0 8px rgba(139, 92, 246, 0.8));
  opacity: 0.7;
}
.react-flow.tenon-place-mode,
.react-flow.tenon-place-mode .react-flow__pane {
  cursor: crosshair !important;
}
`;

export interface CanvasRecord {
  record: TenonRecord;
  schema: SchemaDefinition;
}

export interface CanvasEdge {
  sourceId: string;
  edge: DomainEdge;
}

export type DragState = "idle" | "dragging";

export interface CanvasViewProps {
  records: CanvasRecord[];
  edges: CanvasEdge[];
  view: ViewFile;
  snapToGrid?: boolean;
  spaceChildCounts?: Record<string, number>;
  spaceSummaries?: Record<string, SpaceChildSummary>;
  onPositionsChange?: (positions: Record<string, ViewPosition>) => void;
  onViewportChange?: (viewport: Viewport) => void;
  onNodeDoubleClick?: (recordId: string) => void;
  onPaneDoubleClick?: (
    canvasPosition: { x: number; y: number },
    screenPosition: { x: number; y: number },
  ) => void;
  onConnect?: (sourceId: string, targetId: string) => void;
  onNodesDelete?: (nodeIds: string[]) => void;
  onEdgeDelete?: (sourceId: string, targetId: string, edgeType: string) => void;
  onNodeContextMenu?: (
    recordId: string,
    position: { x: number; y: number },
  ) => void;
  onNodeResize?: (
    recordId: string,
    width: number,
    height: number,
    x: number,
    y: number,
  ) => void;
  onEdgeContextMenu?: (
    edgeId: string,
    sourceId: string,
    targetId: string,
    edgeType: string,
    position: { x: number; y: number },
  ) => void;
  onEdgeDoubleClick?: (
    sourceId: string,
    targetId: string,
    edgeType: string,
    position: { x: number; y: number },
  ) => void;
  onEdgeReconnect?: (
    oldSourceId: string,
    oldTargetId: string,
    edgeType: string,
    newSourceId: string,
    newTargetId: string,
  ) => void;
  onSelectionChange?: (selectedNodeIds: string[]) => void;
  onDropOnSpace?: (draggedNodeId: string, spaceNodeId: string) => void;
  onDropOnBreadcrumbSpace?: (draggedNodeId: string, targetSpaceId: string | null) => void;
  onDragStateChange?: (state: DragState, nearBreadcrumb?: boolean) => void;
  onRename?: (recordId: string, newName: string) => void;
  onPaneClick?: (
    canvasPosition: { x: number; y: number },
    screenPosition: { x: number; y: number },
    drawnRect?: { x: number; y: number; width: number; height: number },
  ) => void;
  cursorStyle?: string;
  dimmedNodeIds?: Set<string>;
  lodThresholds?: LodThresholds;
  selectAllRef?: React.MutableRefObject<(() => void) | null>;
  panToNodeRef?: React.MutableRefObject<((nodeId: string) => void) | null>;
  positionVersion?: number;
}

const SNAP_GRID: [number, number] = [20, 20];

function CanvasViewInner({
  records,
  edges,
  view,
  snapToGrid = false,
  spaceChildCounts,
  spaceSummaries,
  onPositionsChange,
  onViewportChange: onViewportChangeProp,
  onNodeDoubleClick,
  onPaneDoubleClick,
  onConnect: onConnectProp,
  onNodesDelete: onNodesDeleteProp,
  onEdgeDelete,
  onNodeContextMenu: onNodeContextMenuProp,
  onNodeResize: onNodeResizeProp,
  onEdgeContextMenu: onEdgeContextMenuProp,
  onEdgeDoubleClick: onEdgeDoubleClickProp,
  onEdgeReconnect: onEdgeReconnectProp,
  onSelectionChange: onSelectionChangeProp,
  onDropOnSpace: onDropOnSpaceProp,
  onDropOnBreadcrumbSpace: onDropOnBreadcrumbSpaceProp,
  onDragStateChange: onDragStateChangeProp,
  onRename: onRenameProp,
  onPaneClick: onPaneClickProp,
  cursorStyle,
  dimmedNodeIds,
  lodThresholds: lodThresholdsProp,
  selectAllRef,
  panToNodeRef,
  positionVersion,
}: CanvasViewProps) {
  const lodT = lodThresholdsProp ?? { dot: 0.35, badge: 0.7 };
  const [zoom, setZoom] = useState(view.viewport.zoom);
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<Set<string>>(new Set());
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const dragOverSpaceIdRef = useRef<string | null>(null);
  const [nearBreadcrumb, setNearBreadcrumb] = useState(false);
  const nearBreadcrumbRef = useRef(false);
  const lastLodRef = useRef(
    view.viewport.zoom < lodT.dot ? 0 : view.viewport.zoom < lodT.badge ? 1 : 2,
  );
  const lastPaneClickRef = useRef(0);
  const hasSavedViewport = view.viewport.x !== 0 || view.viewport.y !== 0 || view.viewport.zoom !== 1;
  const { screenToFlowPosition, fitView } = useReactFlow();

  const onNodeResizeRef = useRef(onNodeResizeProp);
  onNodeResizeRef.current = onNodeResizeProp;
  const onRenameRef = useRef(onRenameProp);
  onRenameRef.current = onRenameProp;

  const positionsRef = useRef(view.positions);
  const viewIdRef = useRef(view.$id);
  const posVersionRef = useRef(positionVersion ?? 0);

  if (view.$id !== viewIdRef.current) {
    viewIdRef.current = view.$id;
    positionsRef.current = view.positions;
  } else if ((positionVersion ?? 0) !== posVersionRef.current) {
    posVersionRef.current = positionVersion ?? 0;
    positionsRef.current = view.positions;
  } else {
    const currentKeys = Object.keys(positionsRef.current);
    const viewKeys = Object.keys(view.positions);
    if (viewKeys.length !== currentKeys.length) {
      positionsRef.current = { ...positionsRef.current, ...view.positions };
    }
  }

  const buildNodes = useCallback((): Node[] => {
    const positions = positionsRef.current;
    const nodes = records
      .filter((cr) => positions[cr.record.$id])
      .map((cr) => {
        const pos = positions[cr.record.$id]!;
        const id = cr.record.$id;
        const style: Record<string, unknown> = {};
        if (pos.width != null) style.width = pos.width;
        if (pos.height != null) style.height = pos.height;
        const isSpace = cr.record.$type === SPACE_SCHEMA_ID;
        const isGroup = cr.record.$type === GROUP_SCHEMA_ID;
        if (isGroup && !pos.width) style.width = 300;
        if (isGroup && !pos.height) style.height = 200;
        if (dimmedNodeIds?.has(id)) {
          style.opacity = 0.15;
          style.transition = "opacity 0.2s";
        }
        if (highlightedNodeIds.has(id)) {
          style.filter = "brightness(1.3)";
          style.boxShadow = "0 0 0 2px rgba(96, 165, 250, 0.7)";
          style.borderRadius = "6px";
          style.transition = "filter 0.15s, box-shadow 0.15s";
        }
        return {
          id,
          type: "record",
          position: { x: pos.x, y: pos.y },
          ...(pos.group ? { parentId: pos.group } : {}),
          ...(Object.keys(style).length > 0 ? { style } : {}),
          data: {
            record: cr.record,
            schema: cr.schema,
            ...(isSpace && spaceChildCounts ? { childCount: spaceChildCounts[id] ?? 0 } : {}),
            ...(isSpace && spaceSummaries?.[id] ? { childSummary: spaceSummaries[id] } : {}),
            ...(isSpace && dragOverSpaceIdRef.current === id ? { isDragTarget: true } : {}),
            onResizeEnd: (width: number, height: number) => {
              const existing = positionsRef.current[id];
              if (existing) {
                positionsRef.current = {
                  ...positionsRef.current,
                  [id]: { ...existing, width, height },
                };
              }
              const pos = positionsRef.current[id];
              onNodeResizeRef.current?.(id, width, height, pos?.x ?? 0, pos?.y ?? 0);
            },
            onRename: (nodeId: string, newName: string) => {
              onRenameRef.current?.(nodeId, newName);
            },
          } satisfies RecordNodeData,
        };
      });
    nodes.sort((a, b) => {
      const aGroup = (a.data as RecordNodeData).record.$type === GROUP_SCHEMA_ID ? 0 : 1;
      const bGroup = (b.data as RecordNodeData).record.$type === GROUP_SCHEMA_ID ? 0 : 1;
      if (aGroup !== bGroup) return aGroup - bGroup;
      const aZ = positionsRef.current[a.id]?.z ?? 0;
      const bZ = positionsRef.current[b.id]?.z ?? 0;
      return aZ - bZ;
    });
    return nodes;
  }, [records, spaceChildCounts, spaceSummaries, dimmedNodeIds, highlightedNodeIds, positionVersion]);

  const [xyNodes, setXyNodes] = useState<Node[]>(buildNodes);

  useEffect(() => {
    if (!selectAllRef) return;
    selectAllRef.current = () => {
      setXyNodes((prev) => prev.map((n) => ({ ...n, selected: true })));
    };
    return () => { selectAllRef.current = null; };
  }, [selectAllRef]);

  useEffect(() => {
    if (!panToNodeRef) return;
    panToNodeRef.current = (nodeId: string) => {
      setXyNodes((prev) => prev.map((n) => ({ ...n, selected: n.id === nodeId })));
      fitView({ nodes: [{ id: nodeId }], padding: 0.5, duration: 300 });
    };
    return () => { panToNodeRef.current = null; };
  }, [panToNodeRef, fitView]);

  useEffect(() => {
    setXyNodes((prev) => {
      const selectedIds = new Set(prev.filter((n) => n.selected).map((n) => n.id));
      const next = buildNodes();
      if (selectedIds.size === 0) return next;
      return next.map((n) => selectedIds.has(n.id) ? { ...n, selected: true } : n);
    });
  }, [buildNodes]);

  const updateDragOverSpace = useCallback((id: string | null) => {
    const prev = dragOverSpaceIdRef.current;
    if (prev === id) return;
    dragOverSpaceIdRef.current = id;
    setXyNodes((nodes) =>
      nodes.map((n) => {
        const data = n.data as RecordNodeData;
        if (data.record.$type !== SPACE_SCHEMA_ID) return n;
        const shouldTarget = n.id === id;
        const wasTarget = !!(data as Record<string, unknown>).isDragTarget;
        if (shouldTarget === wasTarget) return n;
        return { ...n, data: { ...data, isDragTarget: shouldTarget || undefined } };
      }),
    );
  }, []);

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      for (const change of changes) {
        if (change.type === "position" && change.position) {
          const existing = positionsRef.current[change.id];
          if (existing) {
            positionsRef.current = {
              ...positionsRef.current,
              [change.id]: { ...existing, x: change.position.x, y: change.position.y },
            };
          }
        }
      }
      setXyNodes((prev) => applyNodeChanges(changes, prev));
    },
    [],
  );

  const xyEdges: XYEdge[] = useMemo(() => {
    const positions = positionsRef.current;
    return edges.map((ce, i) => {
      const sourcePos = positions[ce.sourceId];
      const targetPos = positions[ce.edge.target];
      let sourceHandle: string | undefined;
      let targetHandle: string | undefined;

      if (sourcePos && targetPos) {
        const sCx = sourcePos.x + (sourcePos.width ?? 140) / 2;
        const sCy = sourcePos.y + (sourcePos.height ?? 50) / 2;
        const tCx = targetPos.x + (targetPos.width ?? 140) / 2;
        const tCy = targetPos.y + (targetPos.height ?? 50) / 2;
        const dx = tCx - sCx;
        const dy = tCy - sCy;

        if (Math.abs(dx) > Math.abs(dy)) {
          sourceHandle = dx > 0 ? "right" : "left";
          targetHandle = dx > 0 ? "left" : "right";
        } else {
          sourceHandle = dy > 0 ? "bottom" : "top";
          targetHandle = dy > 0 ? "top" : "bottom";
        }
      }

      const edgeColor = ce.edge.color ?? "#666";
      const markerEndType = ce.edge.markerEnd ?? "arrowclosed";
      const markerStartType = ce.edge.markerStart ?? "none";
      const dashMap: Record<string, string | undefined> = {
        dashed: "6 3",
        dotted: "2 2",
      };

      function toMarker(m: string) {
        if (m === "none") return undefined;
        return {
          type: m === "arrow" ? MarkerType.Arrow : MarkerType.ArrowClosed,
          width: 16, height: 16, color: edgeColor,
        };
      }

      const edgeId = `${ce.sourceId}-${ce.edge.target}-${ce.edge.type}-${i}`;
      const isSelected = selectedEdgeId === edgeId;

      return {
        id: edgeId,
        source: ce.sourceId,
        target: ce.edge.target,
        sourceHandle,
        targetHandle,
        ...(ce.edge.label ? { label: ce.edge.label } : {}),
        type: ce.edge.routing === "straight" ? "straight"
          : ce.edge.routing === "step" ? "step"
          : ce.edge.routing === "smoothstep" ? "smoothstep"
          : "default",
        reconnectable: true,
        markerEnd: toMarker(markerEndType),
        markerStart: toMarker(markerStartType),
        style: {
          stroke: edgeColor,
          strokeWidth: isSelected ? 3 : 1.5,
          ...(dashMap[ce.edge.lineStyle ?? ""] ? { strokeDasharray: dashMap[ce.edge.lineStyle!] } : {}),
          ...(isSelected ? { filter: `drop-shadow(0 0 4px ${edgeColor})` } : {}),
        },
        labelStyle: { fill: "#ccc", fontSize: 11, fontWeight: 500 },
        labelBgStyle: { fill: "#1e1e1e", fillOpacity: 0.9 },
        labelBgPadding: [4, 6] as [number, number],
        labelBgBorderRadius: 3,
      };
    });
  }, [edges, selectedEdgeId]);

  const handleNodeDragStart = useCallback(
    () => { onDragStateChangeProp?.("dragging"); },
    [onDragStateChangeProp],
  );

  const handleNodeDrag = useCallback(
    (_event: MouseEvent | TouchEvent, _draggedNode: Node, draggedNodes: Node[]) => {
      if (onDropOnBreadcrumbSpaceProp != null && draggedNodes.length === 1) {
        const dn = draggedNodes[0]!;
        const topY = dn.position.y;
        const flowY = screenToFlowPosition({ x: 0, y: 60 }).y;
        const wasNear = nearBreadcrumbRef.current;
        nearBreadcrumbRef.current = topY < flowY;
        if (nearBreadcrumbRef.current !== wasNear) {
          setNearBreadcrumb(nearBreadcrumbRef.current);
          onDragStateChangeProp?.("dragging", nearBreadcrumbRef.current);
        }
      }

      if (!onDropOnSpaceProp || draggedNodes.length !== 1) return;
      const dn = draggedNodes[0]!;
      const dnData = dn.data as RecordNodeData;
      if (dnData.record.$type === SPACE_SCHEMA_ID) { updateDragOverSpace(null); return; }

      const dnW = (dn.style?.width as number) ?? positionsRef.current[dn.id]?.width ?? 140;
      const dnH = (dn.style?.height as number) ?? positionsRef.current[dn.id]?.height ?? 50;
      const dnCx = dn.position.x + dnW / 2;
      const dnCy = dn.position.y + dnH / 2;

      let hoveredSpace: string | null = null;
      for (const cr of records) {
        if (cr.record.$type !== SPACE_SCHEMA_ID || cr.record.$id === dn.id) continue;
        const pos = positionsRef.current[cr.record.$id];
        if (!pos) continue;
        const bw = pos.width ?? 180;
        const bh = pos.height ?? 80;
        if (dnCx >= pos.x && dnCx <= pos.x + bw && dnCy >= pos.y && dnCy <= pos.y + bh) {
          hoveredSpace = cr.record.$id;
          break;
        }
      }
      updateDragOverSpace(hoveredSpace);
    },
    [onDropOnSpaceProp, onDropOnBreadcrumbSpaceProp, records],
  );

  const handleNodeDragStop = useCallback(
    (_event: MouseEvent | TouchEvent, _draggedNode: Node, draggedNodes: Node[]) => {
      const wasNearBreadcrumb = nearBreadcrumbRef.current;
      updateDragOverSpace(null);
      setNearBreadcrumb(false);
      onDragStateChangeProp?.("idle");
      nearBreadcrumbRef.current = false;

      if (wasNearBreadcrumb && onDropOnBreadcrumbSpaceProp && draggedNodes.length === 1) {
        setXyNodes((prev) => prev.filter((n) => n.id !== draggedNodes[0]!.id));
        onDropOnBreadcrumbSpaceProp(draggedNodes[0]!.id, null);
        return;
      }

      if (onDropOnSpaceProp && draggedNodes.length === 1) {
        const dn = draggedNodes[0]!;
        const dnData = dn.data as RecordNodeData;
        if (dnData.record.$type !== SPACE_SCHEMA_ID) {
          const dnW = (dn.style?.width as number) ?? positionsRef.current[dn.id]?.width ?? 140;
          const dnH = (dn.style?.height as number) ?? positionsRef.current[dn.id]?.height ?? 50;
          const dnCx = dn.position.x + dnW / 2;
          const dnCy = dn.position.y + dnH / 2;

          for (const cr of records) {
            if (cr.record.$type !== SPACE_SCHEMA_ID) continue;
            if (cr.record.$id === dn.id) continue;
            const pos = positionsRef.current[cr.record.$id];
            if (!pos) continue;
            const bw = pos.width ?? 180;
            const bh = pos.height ?? 80;
            if (dnCx >= pos.x && dnCx <= pos.x + bw && dnCy >= pos.y && dnCy <= pos.y + bh) {
              setXyNodes((prev) => prev.filter((n) => n.id !== dn.id));
              onDropOnSpaceProp(dn.id, cr.record.$id);
              return;
            }
          }
        }
      }

      if (!onPositionsChange) return;
      const updated = { ...positionsRef.current };
      for (const n of draggedNodes) {
        const existing = updated[n.id];
        updated[n.id] = {
          ...existing,
          x: n.position.x,
          y: n.position.y,
        };
      }
      positionsRef.current = updated;
      onPositionsChange(updated);
    },
    [onPositionsChange, onDropOnSpaceProp, onDropOnBreadcrumbSpaceProp, records],
  );

  const handleViewportChange = useCallback(
    (vp: Viewport) => {
      const newLod = vp.zoom < lodT.dot ? 0 : vp.zoom < lodT.badge ? 1 : 2;
      if (newLod !== lastLodRef.current) {
        lastLodRef.current = newLod;
        setZoom(vp.zoom);
      }
      onViewportChangeProp?.(vp);
    },
    [onViewportChangeProp],
  );

  const handleNodeDoubleClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      onNodeDoubleClick?.(node.id);
    },
    [onNodeDoubleClick],
  );

  const handlePaneClick = useCallback(
    (event: React.MouseEvent) => {
      setHighlightedNodeIds(new Set());
      setSelectedEdgeId(null);

      const flowPos = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const screenPos = { x: event.clientX, y: event.clientY };

      if (onPaneClickProp) {
        onPaneClickProp(flowPos, screenPos);
      }

      if (!onPaneDoubleClick) return;
      const now = Date.now();
      if (now - lastPaneClickRef.current < 400) {
        lastPaneClickRef.current = 0;
        onPaneDoubleClick(flowPos, screenPos);
      } else {
        lastPaneClickRef.current = now;
      }
    },
    [onPaneClickProp, onPaneDoubleClick, screenToFlowPosition],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (connection.source && connection.target && onConnectProp) {
        onConnectProp(connection.source, connection.target);
      }
    },
    [onConnectProp],
  );

  const handleNodeContextMenu = useCallback(
    (event: React.MouseEvent, node: Node) => {
      event.preventDefault();
      onNodeContextMenuProp?.(node.id, { x: event.clientX, y: event.clientY });
    },
    [onNodeContextMenuProp],
  );

  const handleEdgeDoubleClick = useCallback(
    (event: React.MouseEvent, edge: XYEdge) => {
      if (!onEdgeDoubleClickProp) return;
      const parts = edge.id.split("-");
      const edgeType = parts.length >= 3 ? parts.slice(2, -1).join("-") : "related";
      onEdgeDoubleClickProp(edge.source, edge.target, edgeType, {
        x: event.clientX,
        y: event.clientY,
      });
    },
    [onEdgeDoubleClickProp],
  );

  const handleEdgeContextMenu = useCallback(
    (event: React.MouseEvent, edge: XYEdge) => {
      event.preventDefault();
      if (!onEdgeContextMenuProp) return;
      const parts = edge.id.split("-");
      const edgeType = parts.length >= 3 ? parts.slice(2, -1).join("-") : "related";
      onEdgeContextMenuProp(edge.id, edge.source, edge.target, edgeType, {
        x: event.clientX,
        y: event.clientY,
      });
    },
    [onEdgeContextMenuProp],
  );

  const handleReconnect = useCallback(
    (oldEdge: XYEdge, newConnection: Connection) => {
      if (!onEdgeReconnectProp || !newConnection.source || !newConnection.target) return;
      const parts = oldEdge.id.split("-");
      const edgeType = parts.length >= 3 ? parts.slice(2, -1).join("-") : "related";
      setXyNodes((prev) => prev);
      onEdgeReconnectProp(
        oldEdge.source,
        oldEdge.target,
        edgeType,
        newConnection.source,
        newConnection.target,
      );
    },
    [onEdgeReconnectProp],
  );

  const handleNodesDelete = useCallback(
    (deletedNodes: Node[]) => {
      if (!onNodesDeleteProp) return;
      onNodesDeleteProp(deletedNodes.map((n) => n.id));
    },
    [onNodesDeleteProp],
  );

  const handleEdgesDelete = useCallback(
    (deletedEdges: XYEdge[]) => {
      if (!onEdgeDelete) return;
      for (const e of deletedEdges) {
        const parts = e.id.split("-");
        const edgeType = parts.length >= 3 ? parts.slice(2, -1).join("-") : "related";
        onEdgeDelete(e.source, e.target, edgeType);
      }
    },
    [onEdgeDelete],
  );

  const handleEdgeClick = useCallback(
    (_event: React.MouseEvent, edge: XYEdge) => {
      setHighlightedNodeIds(new Set([edge.source, edge.target]));
      setSelectedEdgeId(edge.id);
    },
    [],
  );

  const handleSelectionChange = useCallback(
    ({ nodes }: OnSelectionChangeParams) => {
      if (nodes.length > 0) {
        setHighlightedNodeIds(new Set());
        setSelectedEdgeId(null);
      }
      onSelectionChangeProp?.(nodes.map((n) => n.id));
    },
    [onSelectionChangeProp],
  );


  const isPlaceMode = cursorStyle === "crosshair";
  const wrapperRef = useRef<HTMLDivElement>(null);
  const placeDragRef = useRef<{ startX: number; startY: number } | null>(null);
  const [placeDragRect, setPlaceDragRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  useEffect(() => {
    if (!isPlaceMode) {
      placeDragRef.current = null;
      setPlaceDragRect(null);
      return;
    }
    const el = wrapperRef.current;
    if (!el) return;

    function handleMouseDown(e: MouseEvent) {
      if ((e.target as HTMLElement).closest(".react-flow__node")) return;
      placeDragRef.current = { startX: e.clientX, startY: e.clientY };
      setPlaceDragRect(null);
    }

    function handleMouseMove(e: MouseEvent) {
      const start = placeDragRef.current;
      if (!start) return;
      const x = Math.min(start.startX, e.clientX);
      const y = Math.min(start.startY, e.clientY);
      const w = Math.abs(e.clientX - start.startX);
      const h = Math.abs(e.clientY - start.startY);
      if (w > 4 || h > 4) {
        const rect = el!.getBoundingClientRect();
        setPlaceDragRect({ left: x - rect.left, top: y - rect.top, width: w, height: h });
      }
    }

    function handleMouseUp(e: MouseEvent) {
      const start = placeDragRef.current;
      placeDragRef.current = null;
      if (!start) return;
      const dx = Math.abs(e.clientX - start.startX);
      const dy = Math.abs(e.clientY - start.startY);

      setPlaceDragRect(null);

      if (dx > 8 || dy > 8) {
        const flowStart = screenToFlowPosition({ x: start.startX, y: start.startY });
        const flowEnd = screenToFlowPosition({ x: e.clientX, y: e.clientY });
        const rx = Math.min(flowStart.x, flowEnd.x);
        const ry = Math.min(flowStart.y, flowEnd.y);
        const rw = Math.abs(flowEnd.x - flowStart.x);
        const rh = Math.abs(flowEnd.y - flowStart.y);
        const center = { x: rx + rw / 2, y: ry + rh / 2 };
        onPaneClickProp?.(center, { x: e.clientX, y: e.clientY }, { x: rx, y: ry, width: rw, height: rh });
      } else {
        const flowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
        onPaneClickProp?.(flowPos, { x: e.clientX, y: e.clientY });
      }

      lastPaneClickRef.current = 0;
    }

    el.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      el.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isPlaceMode, screenToFlowPosition, onPaneClickProp]);

  return (
    <LodThresholdsContext.Provider value={lodT}>
    <ZoomLevelContext.Provider value={zoom}>
      <style>{handleVisibilityCSS}</style>
      <div ref={wrapperRef} style={{ width: "100%", height: "100%", position: "relative" }}>
      <ReactFlow
        className={[nearBreadcrumb ? "tenon-near-breadcrumb" : "", isPlaceMode ? "tenon-place-mode" : ""].filter(Boolean).join(" ") || undefined}
        connectionMode={ConnectionMode.Loose}
        panOnDrag={!isPlaceMode}
        zoomOnScroll={!isPlaceMode || !placeDragRef.current}
        nodes={xyNodes}
        edges={xyEdges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onNodeDragStart={handleNodeDragStart}
        onNodeDrag={handleNodeDrag}
        onNodeDragStop={handleNodeDragStop}
        onViewportChange={handleViewportChange}
        onNodeDoubleClick={handleNodeDoubleClick}
        onNodeContextMenu={handleNodeContextMenu}
        onPaneClick={isPlaceMode ? undefined : handlePaneClick}
        onConnect={handleConnect}
        onEdgeClick={handleEdgeClick}
        onEdgeDoubleClick={handleEdgeDoubleClick}
        onEdgeContextMenu={handleEdgeContextMenu}
        onReconnect={handleReconnect}
        edgesReconnectable
        onNodesDelete={handleNodesDelete}
        onEdgesDelete={handleEdgesDelete}
        onSelectionChange={handleSelectionChange}
        deleteKeyCode={["Backspace", "Delete"]}
        multiSelectionKeyCode="Meta"
        selectionKeyCode="Shift"
        selectionMode={SelectionMode.Partial}
        defaultViewport={view.viewport}
        zoomOnDoubleClick={false}
        minZoom={0.05}
        maxZoom={2}
        snapToGrid={snapToGrid}
        snapGrid={SNAP_GRID}
        onlyRenderVisibleElements
        fitView={!hasSavedViewport && Object.keys(view.positions).length > 0}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Cross}
          gap={SNAP_GRID}
          size={snapToGrid ? 3 : 2}
          color={snapToGrid ? "#444" : "#282828"}
        />
        <Controls
          style={{ background: "#1e1e1e", borderColor: "#444" }}
          fitViewOptions={{ padding: 0.2, duration: 300 }}
          showFitView
        />
        <MiniMap
          position="top-right"
          style={{ background: "#111", borderColor: "#333" }}
          maskColor="rgba(0,0,0,0.7)"
          nodeColor={(node) => {
            const data = node.data as RecordNodeData;
            if (!data?.record || !data?.schema) return "#555";
            if (data.record.$type === SPACE_SCHEMA_ID) {
              return (data.record.color as string) || data.schema.color;
            }
            return (data.record.$type === "__sketch"
              ? (data.record.color as string) || data.schema.color
              : data.schema.color) || "#555";
          }}
          nodeBorderRadius={3}
          pannable
          zoomable
        />
      </ReactFlow>
      {placeDragRect && (
        <div style={{
          position: "absolute",
          left: placeDragRect.left,
          top: placeDragRect.top,
          width: placeDragRect.width,
          height: placeDragRect.height,
          border: "2px dashed rgba(34, 197, 94, 0.8)",
          background: "rgba(34, 197, 94, 0.08)",
          borderRadius: 4,
          pointerEvents: "none",
          zIndex: 50,
        }} />
      )}
      </div>
    </ZoomLevelContext.Provider>
    </LodThresholdsContext.Provider>
  );
}

export function CanvasView(props: CanvasViewProps) {
  return (
    <ReactFlowProvider>
      <CanvasViewInner {...props} />
    </ReactFlowProvider>
  );
}
