import { createContext, memo, useCallback, useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { Handle, Position, NodeResizer, type NodeProps } from "@xyflow/react";
import type { SchemaDefinition, TenonRecord } from "@tenon/core";
import { SKETCH_SCHEMA_ID, SPACE_SCHEMA_ID, TEXT_SCHEMA_ID, IMAGE_SCHEMA_ID, LINK_SCHEMA_ID, GROUP_SCHEMA_ID, PAGE_SCHEMA_ID } from "@tenon/core";
import { SpaceIcon, PageIcon, ImageIcon, LinkIcon } from "./Icons";
import { renderMarkdown } from "./renderMarkdown";

export const ZoomLevelContext = createContext<number>(1);
export const OpenUrlContext = createContext<((url: string) => void) | null>(null);
export const AssetUrlContext = createContext<((relativePath: string) => Promise<string>) | null>(null);

export interface LodThresholds {
  dot: number;
  badge: number;
}
export const LodThresholdsContext = createContext<LodThresholds>({ dot: 0.35, badge: 0.7 });

export interface SpaceChildSummary {
  total: number;
  byType: { label: string; color: string; count: number }[];
}

export interface RecordNodeData {
  record: TenonRecord;
  schema: SchemaDefinition;
  onResizeEnd?: (width: number, height: number) => void;
  onRename?: (id: string, newName: string) => void;
  childCount?: number;
  childSummary?: SpaceChildSummary;
  isDragTarget?: boolean;
  [key: string]: unknown;
}

const containStyle: CSSProperties = {
  contain: "layout paint",
};

const resizeHandleStyle: CSSProperties = {
  width: 14,
  height: 14,
  borderRadius: 3,
  border: "2px solid #fff",
  zIndex: 10,
};


const hiddenLineStyle: CSSProperties = {
  borderColor: "transparent",
};

function NodeHandles() {
  return (
    <>
      <Handle type="source" position={Position.Top} id="top" />
      <Handle type="source" position={Position.Bottom} id="bottom" />
      <Handle type="source" position={Position.Left} id="left" />
      <Handle type="source" position={Position.Right} id="right" />
    </>
  );
}

function getNodeColor(record: TenonRecord, schema: SchemaDefinition): string {
  if (record.$type === SKETCH_SCHEMA_ID) {
    return (record.color as string) || schema.color;
  }
  return schema.color;
}

type SketchShape = "rectangle" | "rounded" | "circle" | "diamond";

function getNodeShape(record: TenonRecord): SketchShape {
  const shape = record.shape as string | null;
  if (shape === "rounded" || shape === "circle" || shape === "diamond") return shape;
  return "rectangle";
}

function getShapeBorderRadius(shape: SketchShape): number | string {
  switch (shape) {
    case "rounded": return 20;
    case "circle": return "50%";
    case "diamond": return 6;
    default: return 6;
  }
}

function getNodeName(record: TenonRecord, schema: SchemaDefinition): string {
  const nameField = schema.fields.find((f) => f.type === "string");
  if (!nameField) return record.$id.slice(0, 10);
  const val = record[nameField.id];
  if (val === null || val === undefined || val === "") return "";
  return String(val);
}

function InlineEditName({
  value,
  placeholder,
  recordId,
  onRename,
  style,
}: {
  value: string;
  placeholder: string;
  recordId: string;
  onRename?: (id: string, newName: string) => void;
  style?: CSSProperties;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      setDraft(value);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [editing, value]);

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onRename?.(recordId, draft);
            setEditing(false);
          } else if (e.key === "Escape") {
            e.preventDefault();
            setEditing(false);
          }
          e.stopPropagation();
        }}
        onBlur={() => {
          if (draft !== value) onRename?.(recordId, draft);
          setEditing(false);
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          ...style,
          background: "transparent",
          border: "1px solid #555",
          borderRadius: 3,
          outline: "none",
          padding: "1px 4px",
          margin: "-2px -5px",
          width: "calc(100% + 10px)",
        }}
      />
    );
  }

  return (
    <div
      onDoubleClick={(e) => {
        if (!onRename) return;
        e.stopPropagation();
        setEditing(true);
      }}
      style={{
        ...style,
        color: value ? (style?.color ?? "#ccc") : "#666",
        fontStyle: value ? "normal" : "italic",
        cursor: onRename ? "text" : undefined,
      }}
    >
      {value || placeholder}
    </div>
  );
}

function DotVariant({ color, shape }: { color: string; shape: SketchShape }) {
  const dotStyle: CSSProperties = {
    ...containStyle,
    background: color,
    width: shape === "circle" ? 24 : 140,
    height: 24,
    borderRadius: shape === "circle" ? "50%" : shape === "rounded" ? 12 : 4,
    ...(shape === "diamond" ? { transform: "rotate(45deg)", width: 20, height: 20 } : {}),
  };
  return <div style={dotStyle as CSSProperties} />;
}

function BadgeVariant({
  record,
  schema,
}: {
  record: TenonRecord;
  schema: SchemaDefinition;
}) {
  const color = getNodeColor(record, schema);
  const name = getNodeName(record, schema);
  const isSketch = record.$type === SKETCH_SCHEMA_ID;

  return (
    <div
      style={{
        ...containStyle,
        background: "#1e1e1e",
        borderTop: `3px solid ${color}`,
        borderRadius: 4,
        minWidth: 140,
        padding: "4px 8px",
        fontSize: 10,
        color: "#ccc",
        overflow: "hidden",
      } as CSSProperties}
    >
      {!isSketch && (
        <div style={{ fontWeight: "bold", fontSize: 9, color }}>
          {schema.label}
        </div>
      )}
      <div
        style={{
          color: name ? "#aaa" : "#666",
          fontSize: 10,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          fontStyle: name ? "normal" : "italic",
        }}
      >
        {name || "Untitled"}
      </div>
    </div>
  );
}

function CardVariant({
  record,
  schema,
  selected,
  onResizeEnd,
  onRename,
}: {
  record: TenonRecord;
  schema: SchemaDefinition;
  selected: boolean;
  onResizeEnd?: (width: number, height: number) => void;
  onRename?: (id: string, newName: string) => void;
}) {
  const color = getNodeColor(record, schema);
  const name = getNodeName(record, schema);
  const isSketch = record.$type === SKETCH_SCHEMA_ID;
  const shape = isSketch ? getNodeShape(record) : "rectangle" as SketchShape;
  const nodeId = record.$id;
  const shiftRef = useRef(false);
  const resizingRef = useRef(false);
  const openUrl = useContext(OpenUrlContext);
  const body = typeof record.body === "string" ? record.body : "";
  const previewFields = isSketch
    ? []
    : schema.fields
        .filter((f) => f.id !== schema.fields.find((ff) => ff.type === "string")?.id && f.type !== "rich-text")
        .slice(0, 3);
  const richTextField = !isSketch
    ? schema.fields.find((f) => f.type === "rich-text")
    : null;
  const richTextValue = richTextField ? (typeof record[richTextField.id] === "string" ? record[richTextField.id] as string : "") : "";

  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.key === "Shift") shiftRef.current = true; };
    const up = (e: KeyboardEvent) => { if (e.key === "Shift") shiftRef.current = false; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  useEffect(() => {
    if (!selected) return;
    const nodeEl = document.querySelector(`[data-id="${nodeId}"]`) as HTMLElement | null;
    if (!nodeEl) return;
    let overriding = false;
    const observer = new MutationObserver(() => {
      if (overriding || !shiftRef.current || !resizingRef.current) return;
      const w = parseFloat(nodeEl.style.width);
      const h = parseFloat(nodeEl.style.height);
      if (!w || !h || Math.abs(w - h) < 0.5) return;
      overriding = true;
      const size = Math.max(w, h);
      nodeEl.style.width = `${size}px`;
      nodeEl.style.height = `${size}px`;
      overriding = false;
    });
    observer.observe(nodeEl, { attributes: true, attributeFilter: ["style"] });
    return () => observer.disconnect();
  }, [selected, nodeId]);

  const handleResizeStart = useCallback(() => { resizingRef.current = true; }, []);

  const handleResizeEnd = useCallback((_event: unknown, params: { width: number; height: number }) => {
    resizingRef.current = false;
    if (!onResizeEnd) return;
    if (shiftRef.current) {
      const size = Math.max(params.width, params.height);
      onResizeEnd(size, size);
    } else {
      onResizeEnd(params.width, params.height);
    }
  }, [onResizeEnd]);

  if (isSketch && shape === "diamond") {
    const diamondClip = "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)";
    return (
      <div style={{ width: "100%", height: "100%", position: "relative" }}>
        <NodeResizer
          isVisible={selected}
          minWidth={80}
          minHeight={80}
          color={color}
          handleStyle={resizeHandleStyle}
          lineStyle={hiddenLineStyle}
          onResizeStart={handleResizeStart}
          onResizeEnd={handleResizeEnd}
        />
        <NodeHandles />
        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: diamondClip,
            background: selected ? "#fff" : color,
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 2,
            clipPath: diamondClip,
            background: "#1e1e1e",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <InlineEditName
            value={name}
            placeholder="Untitled"
            recordId={record.$id}
            onRename={onRename}
            style={{
              fontSize: 11,
              fontWeight: 600,
              textAlign: "center",
              padding: 4,
              maxWidth: "70%",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          />
        </div>
      </div>
    );
  }

  if (isSketch && shape === "circle") {
    return (
      <div style={{ width: "100%", height: "100%", position: "relative" }}>
        <NodeResizer
          isVisible={selected}
          minWidth={60}
          minHeight={60}
          color={color}
          handleStyle={resizeHandleStyle}
          lineStyle={hiddenLineStyle}
          onResizeStart={handleResizeStart}
          onResizeEnd={handleResizeEnd}
        />
        <NodeHandles />
        <div
          style={{
            background: "#1e1e1e",
            border: `2px solid ${selected ? "#fff" : color}`,
            borderRadius: "50%",
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <InlineEditName
            value={name}
            placeholder="Untitled"
            recordId={record.$id}
            onRename={onRename}
            style={{
              fontSize: 11,
              fontWeight: 600,
              textAlign: "center",
              padding: 8,
              maxWidth: "80%",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          />
        </div>
      </div>
    );
  }

  const borderRadius = getShapeBorderRadius(shape);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <NodeResizer
        isVisible={selected}
        minWidth={120}
        minHeight={40}
        color={color}
        handleStyle={resizeHandleStyle}
        onResizeStart={handleResizeStart}
        onResizeEnd={handleResizeEnd}
      />
      <NodeHandles />
      <div
        style={{
          ...containStyle,
          background: "#1e1e1e",
          border: `2px solid ${selected ? "#fff" : color}`,
          borderRadius,
          width: "100%",
          height: "100%",
          fontSize: 11,
          overflow: "hidden",
        } as CSSProperties}
      >
        {!isSketch && (
          <div
            style={{
              background: color,
              color: "#fff",
              padding: "3px 8px",
              fontSize: 10,
              fontWeight: "bold",
              textTransform: "uppercase",
              letterSpacing: 1,
            }}
          >
            {schema.label}
          </div>
        )}
        <div style={{ padding: "6px 8px", color: "#ccc" }}>
          <InlineEditName
            value={name}
            placeholder="Untitled"
            recordId={record.$id}
            onRename={onRename}
            style={{
              fontWeight: 600,
              fontSize: 12,
              marginBottom: (body || richTextValue || previewFields.length > 0) ? 4 : 0,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          />
          {(body || richTextValue) && (
            <div
              style={{
                fontSize: 10,
                color: "#999",
                lineHeight: 1.5,
                overflow: "hidden",
                marginBottom: previewFields.length > 0 ? 4 : 0,
              }}
            >
              {renderMarkdown(body || richTextValue, openUrl)}
            </div>
          )}
          {previewFields.map((f) => {
            const val = record[f.id];
            const display =
              val === null || val === undefined
                ? "—"
                : typeof val === "boolean"
                  ? val ? "yes" : "no"
                  : String(val);
            return (
              <div
                key={f.id}
                style={{
                  fontSize: 10,
                  marginBottom: 1,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                <span style={{ color: "#888" }}>{f.label}: </span>
                <span>{display}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SpaceVariant({
  record,
  schema,
  selected,
  childCount,
  childSummary,
  onResizeEnd,
  onRename,
  isDragTarget,
}: {
  record: TenonRecord;
  schema: SchemaDefinition;
  selected: boolean;
  childCount?: number;
  childSummary?: SpaceChildSummary;
  onResizeEnd?: (width: number, height: number) => void;
  onRename?: (id: string, newName: string) => void;
  isDragTarget?: boolean;
}) {
  const color = (record.color as string) || schema.color;
  const name = (record.name as string) || "";

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <NodeResizer
        isVisible={selected}
        minWidth={140}
        minHeight={60}
        color={color}
        handleStyle={{
          width: 14,
          height: 14,
          borderRadius: 3,
          border: "2px solid #fff",
          zIndex: 10,
        }}
        onResizeEnd={onResizeEnd ? (_e, p) => onResizeEnd(p.width, p.height) : undefined}
      />
      <NodeHandles />
      <div
        style={{
          ...containStyle,
          background: isDragTarget ? `${color}22` : "#1a1a2e",
          border: `2px solid ${isDragTarget ? "#fff" : selected ? "#fff" : color}`,
          borderRadius: 8,
          boxShadow: isDragTarget ? `0 0 12px ${color}66` : undefined,
          transition: "background 0.15s, box-shadow 0.15s",
          width: "100%",
          height: "100%",
          fontSize: 11,
          overflow: "hidden",
        } as CSSProperties}
      >
        <div
          style={{
            background: `${color}22`,
            borderBottom: `1px solid ${color}44`,
            padding: "4px 8px",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <SpaceIcon size={14} style={{ color, flexShrink: 0 }} />
          <InlineEditName
            value={name}
            placeholder="Untitled Space"
            recordId={record.$id}
            onRename={onRename}
            style={{
              fontWeight: 600,
              fontSize: 11,
              color: "#ddd",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              flex: 1,
            }}
          />
        </div>
        <div style={{ padding: "6px 8px", color: "#888", fontSize: 10 }}>
          {childSummary && childSummary.total > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <div>{childSummary.total} item{childSummary.total !== 1 ? "s" : ""}</div>
              {childSummary.byType.map((t) => (
                <div key={t.label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ width: 6, height: 6, borderRadius: 1, background: t.color, flexShrink: 0 }} />
                  <span>{t.count} {t.label}</span>
                </div>
              ))}
            </div>
          ) : childCount !== undefined && childCount > 0
            ? `${childCount} item${childCount !== 1 ? "s" : ""}`
            : "Empty"
          }
        </div>
      </div>
    </div>
  );
}

function TextVariant({
  record,
  schema,
  selected,
  onResizeEnd,
}: {
  record: TenonRecord;
  schema: SchemaDefinition;
  selected: boolean;
  onResizeEnd?: (width: number, height: number) => void;
}) {
  const color = (record.color as string) || schema.color;
  const body = typeof record.body === "string" ? record.body : "";
  const openUrl = useContext(OpenUrlContext);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <NodeResizer
        isVisible={selected}
        minWidth={100}
        minHeight={40}
        color={color}
        handleStyle={resizeHandleStyle}
        onResizeEnd={onResizeEnd ? (_e, p) => onResizeEnd(p.width, p.height) : undefined}
      />
      <NodeHandles />
      <div
        style={{
          ...containStyle,
          background: `${color}15`,
          border: `1px solid ${selected ? "#fff" : `${color}44`}`,
          borderLeft: `3px solid ${selected ? "#fff" : color}`,
          borderRadius: 4,
          width: "100%",
          height: "100%",
          fontSize: 11,
          overflow: "hidden",
        } as CSSProperties}
      >
        <div style={{ padding: "8px 10px", color: "#ccc", lineHeight: 1.5 }}>
          {body ? (
            renderMarkdown(body, openUrl)
          ) : (
            <span style={{ color: "#666", fontStyle: "italic", fontSize: 11 }}>
              Empty text node
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function ImageVariant({
  record,
  schema,
  selected,
  onResizeEnd,
}: {
  record: TenonRecord;
  schema: SchemaDefinition;
  selected: boolean;
  onResizeEnd?: (width: number, height: number) => void;
}) {
  const color = schema.color;
  const assetUrl = useContext(AssetUrlContext);
  const asset = record.asset as string | null;
  const caption = typeof record.caption === "string" ? record.caption : "";
  const handleResizeEnd = useCallback((_event: unknown, params: { width: number; height: number }) => {
    onResizeEnd?.(params.width, params.height);
  }, [onResizeEnd]);

  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!asset || !assetUrl) { setSrc(null); return; }
    let revoked = false;
    assetUrl(asset).then((url) => { if (!revoked) setSrc(url); });
    return () => { revoked = true; };
  }, [asset, assetUrl]);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <NodeResizer
        isVisible={selected}
        minWidth={80}
        minHeight={60}
        color={color}
        handleStyle={resizeHandleStyle}
        onResizeEnd={handleResizeEnd}
      />
      <NodeHandles />
      <div
        style={{
          ...containStyle,
          background: "#1e1e1e",
          border: `2px solid ${selected ? "#fff" : color}`,
          borderRadius: 6,
          width: "100%",
          height: "100%",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        } as CSSProperties}
      >
        {src ? (
          <img
            src={src}
            alt={caption || "Image"}
            draggable={false}
            style={{
              flex: 1,
              width: "100%",
              objectFit: "cover",
              display: "block",
              minHeight: 0,
            }}
          />
        ) : (
          <div style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#555",
            fontSize: 11,
          }}>
            <ImageIcon size={24} style={{ color: "#444" }} />
          </div>
        )}
        {caption && (
          <div style={{
            padding: "4px 8px",
            fontSize: 10,
            color: "#999",
            borderTop: "1px solid #333",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}>
            {caption}
          </div>
        )}
      </div>
    </div>
  );
}

function LinkVariant({
  record,
  schema,
  selected,
  onResizeEnd,
}: {
  record: TenonRecord;
  schema: SchemaDefinition;
  selected: boolean;
  onResizeEnd?: (width: number, height: number) => void;
}) {
  const color = schema.color;
  const url = (record.url as string) || "";
  const title = (record.title as string) || "";
  const favicon = (record.favicon as string) || "";
  const openUrl = useContext(OpenUrlContext);

  let displayUrl = "";
  try { displayUrl = new URL(url).hostname; } catch { displayUrl = url; }

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <NodeResizer
        isVisible={selected}
        minWidth={160}
        minHeight={50}
        color={color}
        handleStyle={resizeHandleStyle}
        onResizeEnd={onResizeEnd ? (_e, p) => onResizeEnd(p.width, p.height) : undefined}
      />
      <NodeHandles />
      <div
        style={{
          ...containStyle,
          background: "#1e1e1e",
          border: `1px solid ${selected ? "#fff" : `${color}66`}`,
          borderLeft: `3px solid ${selected ? "#fff" : color}`,
          borderRadius: 4,
          width: "100%",
          height: "100%",
          overflow: "hidden",
          cursor: "pointer",
        } as CSSProperties}
        onDoubleClick={(e) => {
          if (url && openUrl) {
            e.stopPropagation();
            openUrl(url);
          }
        }}
      >
        <div style={{ padding: "8px 10px", display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {favicon ? (
              <img src={favicon} alt="" width={16} height={16} style={{ borderRadius: 2, flexShrink: 0 }} onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
            ) : (
              <LinkIcon size={14} style={{ color, flexShrink: 0 }} />
            )}
            <span style={{
              fontWeight: 600, fontSize: 12, color: title ? "#ccc" : "#666",
              fontStyle: title ? "normal" : "italic",
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            }}>
              {title || "Untitled Link"}
            </span>
          </div>
          {displayUrl && (
            <div style={{ fontSize: 10, color: "#888", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {displayUrl}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PageVariant({
  record,
  schema,
  selected,
  onResizeEnd,
}: {
  record: TenonRecord;
  schema: SchemaDefinition;
  selected: boolean;
  onResizeEnd?: (width: number, height: number) => void;
}) {
  const color = schema.color;
  const name = (record.name as string) || "Untitled";
  const body = typeof record.body === "string" ? record.body : "";
  const openUrl = useContext(OpenUrlContext);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <NodeResizer
        isVisible={selected}
        minWidth={140}
        minHeight={60}
        color={color}
        handleStyle={resizeHandleStyle}
        onResizeEnd={onResizeEnd ? (_e, p) => onResizeEnd(p.width, p.height) : undefined}
      />
      <NodeHandles />
      <div
        style={{
          ...containStyle,
          background: `${color}12`,
          border: `1px solid ${selected ? "#fff" : `${color}44`}`,
          borderRadius: 6,
          width: "100%",
          height: "100%",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        } as CSSProperties}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderBottom: `1px solid ${color}22` }}>
          <PageIcon size={14} style={{ color, flexShrink: 0 }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: "#ddd", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {name}
          </span>
        </div>
        <div style={{ padding: "6px 10px", color: "#999", fontSize: 10, lineHeight: 1.4, overflow: "hidden", flex: 1 }}>
          {body ? (
            renderMarkdown(body, openUrl)
          ) : (
            <span style={{ color: "#555", fontStyle: "italic" }}>Empty page</span>
          )}
        </div>
      </div>
    </div>
  );
}

function GroupVariant({
  record,
  selected,
  onResizeEnd,
  onRename,
}: {
  record: TenonRecord;
  selected: boolean;
  onResizeEnd?: (width: number, height: number) => void;
  onRename?: (id: string, newName: string) => void;
}) {
  const color = (record.color as string) || "#a3a3a3";
  const name = (record.name as string) || "";
  const borderStyle = (record.borderStyle as string) || "dashed";
  const resizeRef = useRef<{ width: number; height: number } | null>(null);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: `${color}10`,
        border: `2px ${borderStyle} ${color}60`,
        borderRadius: 8,
        boxShadow: selected ? `0 0 0 2px ${color}` : undefined,
        position: "relative",
        pointerEvents: "all",
      }}
    >
      <NodeResizer
        isVisible={selected}
        minWidth={100}
        minHeight={60}
        handleStyle={resizeHandleStyle}
        lineStyle={hiddenLineStyle}
        onResize={(_e, params) => {
          resizeRef.current = { width: params.width, height: params.height };
        }}
        onResizeEnd={() => {
          if (resizeRef.current && onResizeEnd) {
            onResizeEnd(resizeRef.current.width, resizeRef.current.height);
          }
          resizeRef.current = null;
        }}
      />
      <div style={{ position: "absolute", top: 4, left: 8 }}>
        <InlineEditName
          value={name}
          placeholder="Group"
          recordId={record.$id}
          onRename={onRename}
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: `${color}cc`,
            letterSpacing: 0.5,
            textTransform: "uppercase",
          }}
        />
      </div>
      <NodeHandles />
    </div>
  );
}

export const RecordNode = memo(function RecordNode({
  data,
  selected,
}: NodeProps & { data: RecordNodeData }) {
  const zoom = useContext(ZoomLevelContext);
  const lod = useContext(LodThresholdsContext);
  const { record, schema } = data;
  const color = getNodeColor(record, schema);

  if (record.$type === PAGE_SCHEMA_ID) {
    if (zoom < lod.dot) {
      return <DotVariant color={color} shape="rectangle" />;
    }
    if (zoom < lod.badge) {
      return <BadgeVariant record={record} schema={schema} />;
    }
    return (
      <PageVariant
        record={record}
        schema={schema}
        selected={!!selected}
        onResizeEnd={data.onResizeEnd}
      />
    );
  }

  if (record.$type === TEXT_SCHEMA_ID) {
    if (zoom < lod.dot) {
      return <DotVariant color={color} shape="rectangle" />;
    }
    if (zoom < lod.badge) {
      return <BadgeVariant record={record} schema={schema} />;
    }
    return (
      <TextVariant
        record={record}
        schema={schema}
        selected={!!selected}
        onResizeEnd={data.onResizeEnd}
      />
    );
  }

  if (record.$type === IMAGE_SCHEMA_ID) {
    if (zoom < lod.dot) {
      return <DotVariant color={color} shape="rectangle" />;
    }
    if (zoom < lod.badge) {
      return <BadgeVariant record={record} schema={schema} />;
    }
    return (
      <ImageVariant
        record={record}
        schema={schema}
        selected={!!selected}
        onResizeEnd={data.onResizeEnd}
      />
    );
  }

  if (record.$type === LINK_SCHEMA_ID) {
    if (zoom < lod.dot) {
      return <DotVariant color={color} shape="rectangle" />;
    }
    if (zoom < lod.badge) {
      return <BadgeVariant record={record} schema={schema} />;
    }
    return (
      <LinkVariant
        record={record}
        schema={schema}
        selected={!!selected}
        onResizeEnd={data.onResizeEnd}
      />
    );
  }

  if (record.$type === GROUP_SCHEMA_ID) {
    if (zoom < lod.dot) {
      return <DotVariant color={color} shape="rectangle" />;
    }
    if (zoom < lod.badge) {
      return <BadgeVariant record={record} schema={schema} />;
    }
    return (
      <GroupVariant
        record={record}
        selected={!!selected}
        onResizeEnd={data.onResizeEnd}
        onRename={data.onRename}
      />
    );
  }

  if (record.$type === SPACE_SCHEMA_ID) {
    if (zoom < lod.dot) {
      return <DotVariant color={color} shape="rounded" />;
    }
    if (zoom < lod.badge) {
      return <BadgeVariant record={record} schema={schema} />;
    }
    return (
      <SpaceVariant
        record={record}
        schema={schema}
        selected={!!selected}
        childCount={data.childCount}
        childSummary={data.childSummary}
        onResizeEnd={data.onResizeEnd}
        onRename={data.onRename}
        isDragTarget={data.isDragTarget}
      />
    );
  }

  const shape = record.$type === SKETCH_SCHEMA_ID ? getNodeShape(record) : "rectangle" as SketchShape;

  if (zoom < lod.dot) {
    return <DotVariant color={color} shape={shape} />;
  }
  if (zoom < lod.badge) {
    return <BadgeVariant record={record} schema={schema} />;
  }
  return <CardVariant record={record} schema={schema} selected={!!selected} onResizeEnd={data.onResizeEnd} onRename={data.onRename} />;
});
