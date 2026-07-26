import { useState, useContext, useEffect, useRef } from "react";
import type { SchemaDefinition, TenonRecord } from "@tenon/core";
import { SKETCH_SCHEMA_ID, TEXT_SCHEMA_ID, IMAGE_SCHEMA_ID, LINK_SCHEMA_ID } from "@tenon/core";
import { RecordForm } from "./RecordForm";
import { CloseIcon, DeleteIcon, ConvertIcon, ImageIcon, LinkIcon } from "./Icons";
import { AssetUrlContext } from "./RecordNode";
import { MarkdownToolbar } from "./MarkdownToolbar";

const SKETCH_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#3b82f6", "#8b5cf6", "#ec4899", "#6b7280",
];

const SKETCH_SHAPES = [
  { id: "rectangle", label: "Rectangle" },
  { id: "rounded", label: "Rounded" },
  { id: "circle", label: "Circle" },
  { id: "diamond", label: "Diamond" },
] as const;

export interface RecordInspectorProps {
  record: TenonRecord;
  schema: SchemaDefinition;
  schemas?: SchemaDefinition[];
  onSave: (data: Record<string, unknown>) => Promise<void>;
  onDelete: () => Promise<void>;
  onConvert?: (targetSchemaId: string) => Promise<void>;
  onReplaceImage?: () => void;
  onImportImageUrl?: (url: string) => Promise<void>;
  onFetchLinkMeta?: (url: string) => Promise<{ title: string | null; favicon: string | null }>;
  onClose: () => void;
}

function SketchForm({
  record,
  onSave,
}: {
  record: TenonRecord;
  onSave: (data: Record<string, unknown>) => Promise<void>;
}) {
  const [name, setName] = useState(String(record.name ?? ""));
  const [color, setColor] = useState(String(record.color ?? "#6b7280"));
  const [shape, setShape] = useState(String(record.shape ?? "rectangle"));
  const [body, setBody] = useState(String(record.body ?? ""));
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave({ name, color, shape, body: body || null });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleSave(); }}
          placeholder="Name this node…"
          autoFocus
          style={{
            width: "100%",
            background: "#1e1e1e",
            border: "1px solid #444",
            borderRadius: 4,
            padding: "8px 10px",
            color: "#eee",
            fontSize: 14,
            outline: "none",
          }}
        />
      </div>
      <div>
        <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Color</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {SKETCH_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              style={{
                width: 24,
                height: 24,
                borderRadius: 4,
                background: c,
                border: color === c ? "2px solid #fff" : "2px solid transparent",
                cursor: "pointer",
                outline: "none",
              }}
            />
          ))}
        </div>
      </div>
      <div>
        <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Shape</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {SKETCH_SHAPES.map((s) => (
            <button
              key={s.id}
              onClick={() => setShape(s.id)}
              style={{
                padding: "4px 10px",
                borderRadius: 4,
                background: shape === s.id ? "#374151" : "transparent",
                border: shape === s.id ? "1px solid #6b7280" : "1px solid #444",
                color: shape === s.id ? "#fff" : "#999",
                fontSize: 11,
                cursor: "pointer",
                outline: "none",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Body</div>
        <MarkdownToolbar
          value={body}
          onChange={setBody}
          placeholder="Notes, description…"
          rows={4}
        />
      </div>
      <button
        onClick={handleSave}
        disabled={saving}
        style={{
          padding: "6px 0",
          background: "#2563eb",
          border: "none",
          borderRadius: 4,
          color: "#fff",
          fontSize: 12,
          fontWeight: 600,
          cursor: "pointer",
          opacity: saving ? 0.5 : 1,
        }}
      >
        {saving ? "Saving…" : "Update"}
      </button>
    </div>
  );
}

function TextForm({
  record,
  onSave,
}: {
  record: TenonRecord;
  onSave: (data: Record<string, unknown>) => Promise<void>;
}) {
  const [body, setBody] = useState(String(record.body ?? ""));
  const [color, setColor] = useState(String(record.color ?? "#eab308"));
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave({ body: body || null, color });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div>
        <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Body</div>
        <MarkdownToolbar
          value={body}
          onChange={setBody}
          placeholder="Write something…"
          rows={8}
          autoFocus
        />
      </div>
      <div>
        <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Color</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {SKETCH_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              style={{
                width: 24,
                height: 24,
                borderRadius: 4,
                background: c,
                border: color === c ? "2px solid #fff" : "2px solid transparent",
                cursor: "pointer",
                outline: "none",
              }}
            />
          ))}
        </div>
      </div>
      <button
        onClick={handleSave}
        disabled={saving}
        style={{
          padding: "6px 0",
          background: "#2563eb",
          border: "none",
          borderRadius: 4,
          color: "#fff",
          fontSize: 12,
          fontWeight: 600,
          cursor: "pointer",
          opacity: saving ? 0.5 : 1,
        }}
      >
        {saving ? "Saving…" : "Update"}
      </button>
    </div>
  );
}

function ImageForm({
  record,
  onSave,
  onReplaceImage,
  onImportUrl,
}: {
  record: TenonRecord;
  onSave: (data: Record<string, unknown>) => Promise<void>;
  onReplaceImage?: () => void;
  onImportUrl?: (url: string) => Promise<void>;
}) {
  const [caption, setCaption] = useState(String(record.caption ?? ""));
  const [saving, setSaving] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const assetUrl = useContext(AssetUrlContext);
  const asset = record.asset as string | null;
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!asset || !assetUrl) { setSrc(null); return; }
    let revoked = false;
    assetUrl(asset).then((url) => { if (!revoked) setSrc(url); });
    return () => { revoked = true; };
  }, [asset, assetUrl]);
  const w = typeof record.width === "number" ? record.width : 0;
  const h = typeof record.height === "number" ? record.height : 0;

  async function handleImportUrl() {
    if (!onImportUrl || !imageUrl.trim()) return;
    setImporting(true);
    try {
      await onImportUrl(imageUrl.trim());
      setImageUrl("");
    } finally {
      setImporting(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave({ caption: caption || null });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {src ? (
        <img
          src={src}
          alt={caption || "Image"}
          style={{
            width: "100%",
            maxHeight: 200,
            objectFit: "contain",
            borderRadius: 4,
            background: "#0a0a0a",
          }}
        />
      ) : (
        <div style={{
          width: "100%",
          height: 100,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
          borderRadius: 4,
          color: "#555",
        }}>
          <ImageIcon size={32} />
        </div>
      )}
      {w > 0 && h > 0 && (
        <div style={{ fontSize: 10, color: "#666" }}>
          {w} × {h} px
        </div>
      )}
      {onReplaceImage && (
        <button
          onClick={onReplaceImage}
          style={{
            padding: "6px 0",
            background: "transparent",
            border: "1px solid #444",
            borderRadius: 4,
            color: "#ccc",
            fontSize: 11,
            cursor: "pointer",
          }}
        >
          Replace image…
        </button>
      )}
      {onImportUrl && (
        <div>
          <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Import from URL</div>
          <div style={{ display: "flex", gap: 4 }}>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleImportUrl(); }}
              placeholder="https://...image.png"
              style={{
                flex: 1,
                background: "#1e1e1e",
                border: "1px solid #444",
                borderRadius: 4,
                padding: "6px 8px",
                color: "#eee",
                fontSize: 11,
                outline: "none",
              }}
            />
            <button
              onClick={handleImportUrl}
              disabled={importing || !imageUrl.trim()}
              style={{
                padding: "6px 10px",
                background: "transparent",
                border: "1px solid #444",
                borderRadius: 4,
                color: importing ? "#666" : "#ccc",
                fontSize: 11,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {importing ? "…" : "Import"}
            </button>
          </div>
        </div>
      )}
      <div>
        <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Caption</div>
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Optional caption…"
          rows={3}
          style={{
            width: "100%",
            background: "#1e1e1e",
            border: "1px solid #444",
            borderRadius: 4,
            padding: "8px 10px",
            color: "#eee",
            fontSize: 12,
            outline: "none",
            resize: "vertical",
            fontFamily: "inherit",
            lineHeight: 1.5,
          }}
        />
      </div>
      <button
        onClick={handleSave}
        disabled={saving}
        style={{
          padding: "6px 0",
          background: "#2563eb",
          border: "none",
          borderRadius: 4,
          color: "#fff",
          fontSize: 12,
          fontWeight: 600,
          cursor: "pointer",
          opacity: saving ? 0.5 : 1,
        }}
      >
        {saving ? "Saving…" : "Update"}
      </button>
    </div>
  );
}

function LinkForm({
  record,
  onSave,
  onFetchMeta,
}: {
  record: TenonRecord;
  onSave: (data: Record<string, unknown>) => Promise<void>;
  onFetchMeta?: (url: string) => Promise<{ title: string | null; favicon: string | null }>;
}) {
  const [url, setUrl] = useState(String(record.url ?? ""));
  const [title, setTitle] = useState(String(record.title ?? ""));
  const [description, setDescription] = useState(String(record.description ?? ""));
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [favicon, setFavicon] = useState(String(record.favicon ?? ""));
  const fetchedUrlRef = useRef(String(record.url ?? ""));

  useEffect(() => {
    if (!onFetchMeta) return;
    const trimmed = url.trim();
    if (!trimmed || fetchedUrlRef.current === trimmed) return;
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) return;

    const timer = setTimeout(async () => {
      fetchedUrlRef.current = trimmed;
      setFetching(true);
      try {
        const meta = await onFetchMeta(trimmed);
        if (meta.title) setTitle(meta.title);
        if (meta.favicon) setFavicon(meta.favicon);
        await onSave({
          url: trimmed,
          title: meta.title ?? (title || null),
          description: description || null,
          favicon: meta.favicon ?? null,
        });
      } finally {
        setFetching(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [url]);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave({
        url: url.trim(),
        title: title || null,
        description: description || null,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {favicon && (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <img src={favicon} alt="" width={24} height={24} style={{ borderRadius: 3 }} onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
          <LinkIcon size={14} style={{ color: "#6366f1" }} />
        </div>
      )}
      <div>
        <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>
          URL {fetching && <span style={{ color: "#6366f1" }}>— fetching metadata...</span>}
        </div>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleSave(); }}
          placeholder="https://..."
          autoFocus
          style={{
            width: "100%",
            background: "#1e1e1e",
            border: "1px solid #444",
            borderRadius: 4,
            padding: "8px 10px",
            color: "#eee",
            fontSize: 13,
            outline: "none",
          }}
        />
      </div>
      <div>
        <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Title</div>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleSave(); }}
          placeholder="Page title"
          style={{
            width: "100%",
            background: "#1e1e1e",
            border: "1px solid #444",
            borderRadius: 4,
            padding: "8px 10px",
            color: "#eee",
            fontSize: 12,
            outline: "none",
          }}
        />
      </div>
      <div>
        <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Description</div>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional notes..."
          rows={3}
          style={{
            width: "100%",
            background: "#1e1e1e",
            border: "1px solid #444",
            borderRadius: 4,
            padding: "8px 10px",
            color: "#eee",
            fontSize: 12,
            outline: "none",
            resize: "vertical",
            fontFamily: "inherit",
            lineHeight: 1.5,
          }}
        />
      </div>
      <button
        onClick={handleSave}
        disabled={saving}
        style={{
          padding: "6px 0",
          background: "#2563eb",
          border: "none",
          borderRadius: 4,
          color: "#fff",
          fontSize: 12,
          fontWeight: 600,
          cursor: "pointer",
          opacity: saving ? 0.5 : 1,
        }}
      >
        {saving ? "Saving..." : "Update"}
      </button>
    </div>
  );
}

export function RecordInspector({
  record,
  schema,
  schemas,
  onSave,
  onDelete,
  onConvert,
  onReplaceImage,
  onImportImageUrl,
  onFetchLinkMeta,
  onClose,
}: RecordInspectorProps) {
  const isSketch = record.$type === SKETCH_SCHEMA_ID;
  const isText = record.$type === TEXT_SCHEMA_ID;
  const isImage = record.$type === IMAGE_SCHEMA_ID;
  const isLink = record.$type === LINK_SCHEMA_ID;
  const headerColor = isSketch
    ? (record.color as string) || "#6b7280"
    : isText
      ? (record.color as string) || "#eab308"
      : schema.color;
  const headerLabel = isSketch ? "Sketch Node" : isText ? "Text Node" : isImage ? "Image Node" : isLink ? "Link Node" : schema.label;

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        right: 0,
        width: 320,
        height: "100%",
        background: "#141414",
        borderLeft: "1px solid #333",
        zIndex: 1010,
        willChange: "transform",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "12px 16px",
          borderBottom: "1px solid #333",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: 3,
              background: headerColor,
            }}
          />
          <span style={{ fontSize: 13, fontWeight: 600, color: "#ddd" }}>
            {headerLabel}
          </span>
        </div>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            color: "#888",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
          }}
        >
          <CloseIcon size={16} />
        </button>
      </div>
      <div style={{ flex: 1, overflow: "auto", padding: 16 }}>
        {isSketch ? (
          <SketchForm key={record.$id} record={record} onSave={onSave} />
        ) : isText ? (
          <TextForm key={record.$id} record={record} onSave={onSave} />
        ) : isImage ? (
          <ImageForm key={record.$id} record={record} onSave={onSave} onReplaceImage={onReplaceImage} onImportUrl={onImportImageUrl} />
        ) : isLink ? (
          <LinkForm key={record.$id} record={record} onSave={onSave} onFetchMeta={onFetchLinkMeta} />
        ) : (
          <RecordForm
            key={record.$id}
            schema={schema}
            record={record}
            onSave={onSave}
            onCancel={onClose}
          />
        )}
      </div>
      <div
        style={{
          padding: "8px 16px",
          borderTop: "1px solid #333",
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        {onConvert && schemas && (() => {
          const targets = schemas.filter((s) => s.id !== record.$type);
          if (targets.length === 0) return null;
          return (
            <div>
              <div style={{ fontSize: 10, color: "#666", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
                <ConvertIcon size={10} /> {isSketch ? "Convert to type" : "Change type"}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {targets.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => onConvert(s.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      width: "100%",
                      padding: "5px 8px",
                      background: "transparent",
                      border: "1px solid #333",
                      borderRadius: 4,
                      color: "#ccc",
                      fontSize: 11,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
        <button
          onClick={onDelete}
          style={{
            width: "100%",
            padding: "6px 0",
            background: "transparent",
            border: "1px solid #7f1d1d",
            borderRadius: 4,
            color: "#ef4444",
            fontSize: 12,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
          }}
        >
          <DeleteIcon size={12} /> Delete
        </button>
      </div>
    </div>
  );
}
