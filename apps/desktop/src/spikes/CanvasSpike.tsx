/**
 * Session 0.2 — xyflow performance spike.
 *
 * Generates N schema-typed nodes with random edges and measures
 * pan/zoom FPS via requestAnimationFrame counter.
 *
 * Diagnostic toggles isolate cost sources:
 * - MiniMap (renders scaled copy of all nodes every frame)
 * - Edges (SVG bezier path computation)
 * - Custom nodes vs default rectangles
 *
 * Usage: navigate to ?spike=canvas
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
  type Viewport,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { SchemaNode, SchemaNodeLite, SchemaNodeLOD, ZoomLevelContext } from "./SchemaNode";

// ── Node/edge generation ──────────────────────────────────────────

interface TypeDef {
  id: string;
  label: string;
  color: string;
  fields: string[];
}

const TYPES: TypeDef[] = [
  { id: "enemy", label: "Enemy", color: "#c0392b", fields: ["name", "hp", "damage", "speed"] },
  { id: "item", label: "Item", color: "#2980b9", fields: ["name", "effect", "cost", "rarity"] },
  { id: "zone", label: "Zone", color: "#27ae60", fields: ["name", "biome", "level_range"] },
  { id: "quest", label: "Quest", color: "#8e44ad", fields: ["title", "giver", "reward_xp"] },
  { id: "npc", label: "NPC", color: "#e67e22", fields: ["name", "role", "dialogue_count"] },
];

type NodeMode = "default" | "schema" | "schemaLite" | "schemaLOD";

function generateNodes(count: number, mode: NodeMode): Node[] {
  const cols = Math.ceil(Math.sqrt(count));
  const spacing = 220;
  const nodes: Node[] = [];
  const useCustomData = mode !== "default";

  for (let i = 0; i < count; i++) {
    const typeDef = TYPES[i % TYPES.length]!;
    const col = i % cols;
    const row = Math.floor(i / cols);

    nodes.push({
      id: `n-${i}`,
      type: mode,
      position: {
        x: col * spacing + (Math.random() * 40 - 20),
        y: row * spacing + (Math.random() * 40 - 20),
      },
      data: useCustomData
        ? {
            typeDef,
            recordId: `ULID${String(i).padStart(6, "0")}`,
            fieldValues: Object.fromEntries(
              typeDef.fields.map((f) => [f, `val_${i}_${f}`]),
            ),
          }
        : { label: `${typeDef.label} ${i}` },
    });
  }

  return nodes;
}

function generateEdges(nodes: Node[], density: number): Edge[] {
  const edges: Edge[] = [];
  const edgeCount = Math.floor(nodes.length * density);

  for (let i = 0; i < edgeCount; i++) {
    const sourceIdx = Math.floor(Math.random() * nodes.length);
    let targetIdx = Math.floor(Math.random() * nodes.length);
    if (targetIdx === sourceIdx) {
      targetIdx = (targetIdx + 1) % nodes.length;
    }
    edges.push({
      id: `e-${i}`,
      source: nodes[sourceIdx]!.id,
      target: nodes[targetIdx]!.id,
      type: "straight",
    });
  }

  return edges;
}

// ── FPS counter ───────────────────────────────────────────────────

function useFps() {
  const [fps, setFps] = useState(0);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());
  const rafRef = useRef<number>(0);

  useEffect(() => {
    function tick() {
      frameCountRef.current++;
      const now = performance.now();
      const elapsed = now - lastTimeRef.current;

      if (elapsed >= 1000) {
        setFps(Math.round((frameCountRef.current * 1000) / elapsed));
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }

      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return fps;
}

// ── Node types ────────────────────────────────────────────────────

const nodeTypes = { schema: SchemaNode, schemaLite: SchemaNodeLite, schemaLOD: SchemaNodeLOD };

// ── Toggle button ─────────────────────────────────────────────────

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!value)}
      style={{
        background: value ? "#555" : "#222",
        color: value ? "#eee" : "#666",
        border: `1px solid ${value ? "#888" : "#444"}`,
        borderRadius: 4,
        padding: "4px 10px",
        cursor: "pointer",
        fontFamily: "monospace",
        fontSize: 11,
      }}
    >
      {label}: {value ? "ON" : "OFF"}
    </button>
  );
}

// ── Spike component ───────────────────────────────────────────────

interface CanvasSpikeProps {
  nodeCount?: number;
}

export function CanvasSpike({ nodeCount = 1000 }: CanvasSpikeProps) {
  const [count, setCount] = useState(nodeCount);
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [showEdges, setShowEdges] = useState(true);
  const [nodeMode, setNodeMode] = useState<NodeMode>("schema");
  const [edgeDensity, setEdgeDensity] = useState(1.5);
  const [onlyVisible, setOnlyVisible] = useState(false);
  const [zoom, setZoom] = useState(1);
  const zoomLOD = zoom < 0.35 ? 0 : zoom < 0.7 ? 1 : 2;
  const fps = useFps();

  const genKey = `${count}-${nodeMode}-${showEdges}-${edgeDensity}`;

  const { nodes, edges } = useMemo(() => {
    const n = generateNodes(count, nodeMode);
    const e = showEdges ? generateEdges(n, edgeDensity) : [];
    return { nodes: n, edges: e };
  }, [genKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const lastLodRef = useRef(zoomLOD);
  const onViewportChange = useCallback((vp: Viewport) => {
    const newLod = vp.zoom < 0.35 ? 0 : vp.zoom < 0.7 ? 1 : 2;
    if (newLod !== lastLodRef.current) {
      lastLodRef.current = newLod;
      setZoom(vp.zoom);
    }
  }, []);

  const fpsColor = fps >= 55 ? "#27ae60" : fps >= 30 ? "#e67e22" : "#c0392b";

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
      {/* Controls overlay */}
      <div
        style={{
          position: "absolute",
          top: 12,
          left: 12,
          zIndex: 10,
          background: "rgba(0,0,0,0.85)",
          color: "#eee",
          padding: "10px 14px",
          borderRadius: 6,
          fontFamily: "monospace",
          fontSize: 13,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {/* Node count row */}
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ width: 50 }}>Nodes:</span>
          {[500, 1000, 2000, 3000].map((n) => (
            <button
              key={n}
              onClick={() => setCount(n)}
              style={{
                background: count === n ? "#555" : "#333",
                color: "#eee",
                border: "1px solid #666",
                borderRadius: 4,
                padding: "4px 10px",
                cursor: "pointer",
                fontFamily: "monospace",
              }}
            >
              {n}
            </button>
          ))}
        </div>

        {/* Node mode row */}
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ width: 50 }}>Mode:</span>
          {(["default", "schema", "schemaLite", "schemaLOD"] as NodeMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setNodeMode(m)}
              style={{
                background: nodeMode === m ? "#555" : "#333",
                color: "#eee",
                border: "1px solid #666",
                borderRadius: 4,
                padding: "4px 10px",
                cursor: "pointer",
                fontFamily: "monospace",
                fontSize: 11,
              }}
            >
              {m === "schemaLOD" ? "LOD" : m === "schemaLite" ? "lite" : m}
            </button>
          ))}
        </div>

        {/* Diagnostic toggles */}
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Toggle label="MiniMap" value={showMiniMap} onChange={setShowMiniMap} />
          <Toggle label="Edges" value={showEdges} onChange={setShowEdges} />
        </div>

        {/* Edge density */}
        {showEdges && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 11, color: "#888" }}>Edge density:</span>
            {[0.5, 1.0, 1.5, 3.0].map((d) => (
              <button
                key={d}
                onClick={() => setEdgeDensity(d)}
                style={{
                  background: edgeDensity === d ? "#555" : "#333",
                  color: "#eee",
                  border: "1px solid #666",
                  borderRadius: 4,
                  padding: "2px 8px",
                  cursor: "pointer",
                  fontFamily: "monospace",
                  fontSize: 11,
                }}
              >
                {d}×
              </button>
            ))}
          </div>
        )}

        {/* Perf options */}
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Toggle label="Viewport cull" value={onlyVisible} onChange={setOnlyVisible} />
        </div>
      </div>

      {/* FPS overlay */}
      <div
        style={{
          position: "absolute",
          top: 12,
          right: 12,
          zIndex: 10,
          background: "rgba(0,0,0,0.85)",
          color: fpsColor,
          padding: "10px 14px",
          borderRadius: 6,
          fontFamily: "monospace",
          fontSize: 18,
          fontWeight: "bold",
        }}
      >
        {fps} FPS
        <div style={{ fontSize: 11, color: "#888", fontWeight: "normal" }}>
          {nodes.length} nodes · {edges.length} edges
          {nodeMode === "schemaLOD" && ` · LOD ${zoomLOD}`}
        </div>
      </div>

      <ZoomLevelContext.Provider value={zoom}>
        <ReactFlow
          key={genKey}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          minZoom={0.05}
          maxZoom={2}
          nodesDraggable={false}
          nodesConnectable={false}
          edgesFocusable={false}
          elementsSelectable={false}
          elevateEdgesOnSelect={false}
          onlyRenderVisibleElements={onlyVisible}
          onViewportChange={onViewportChange}
          defaultEdgeOptions={{ animated: false }}
        >
          <Background />
          <Controls />
          {showMiniMap && <MiniMap />}
        </ReactFlow>
      </ZoomLevelContext.Provider>
    </div>
  );
}
