import { useState, useRef, useEffect } from "react";
import { SnapToGridIcon, SpaceIcon, PageIcon, TextIcon, ImageIcon, LinkIcon, SearchIcon } from "@tenon/ui";

export const SKETCH_PRESETS = [
  { color: "#ef4444", label: "Red" },
  { color: "#f97316", label: "Orange" },
  { color: "#eab308", label: "Yellow" },
  { color: "#22c55e", label: "Green" },
  { color: "#3b82f6", label: "Blue" },
  { color: "#8b5cf6", label: "Purple" },
  { color: "#ec4899", label: "Pink" },
  { color: "#6b7280", label: "Gray" },
];

export type SketchShape = "rectangle" | "rounded" | "circle" | "diamond";

export const SHAPE_PRESETS: { shape: SketchShape; label: string; icon: React.ReactNode }[] = [
  {
    shape: "rectangle",
    label: "Rectangle",
    icon: <svg width="14" height="14" viewBox="0 0 14 14"><rect x="1" y="3" width="12" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
  {
    shape: "rounded",
    label: "Rounded",
    icon: <svg width="14" height="14" viewBox="0 0 14 14"><rect x="1" y="3" width="12" height="8" rx="4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
  {
    shape: "circle",
    label: "Circle",
    icon: <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
  {
    shape: "diamond",
    label: "Diamond",
    icon: <svg width="14" height="14" viewBox="0 0 14 14"><rect x="3" y="3" width="8" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" transform="rotate(45 7 7)" /></svg>,
  },
];

function useClickOutside(ref: React.RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [ref, onClose]);
}

interface SketchToolbarProps {
  selectedColorIndex: number;
  selectedShape: SketchShape;
  onSelectColor: (index: number) => void;
  onSelectShape: (shape: SketchShape) => void;
  snapToGrid: boolean;
  onSnapToggle: () => void;
  onCreateSpace?: () => void;
  onCreatePage?: () => void;
  onCreateText?: () => void;
  onCreateImage?: () => void;
  onCreateLink?: () => void;
  filterActive?: boolean;
  onFilterToggle?: () => void;
  isPlaceMode?: boolean;
  placingLabel?: string;
  onCancelPlace?: () => void;
}

const btnBase: React.CSSProperties = {
  height: 22,
  borderRadius: 4,
  background: "transparent",
  border: "1px solid #444",
  cursor: "pointer",
  outline: "none",
  display: "flex",
  alignItems: "center",
  gap: 4,
  padding: "0 6px",
  color: "#888",
  fontSize: 10,
  transition: "all 0.1s",
};

export function SketchToolbar({
  selectedColorIndex,
  selectedShape,
  onSelectColor,
  onSelectShape,
  snapToGrid,
  onSnapToggle,
  onCreateSpace,
  onCreatePage,
  onCreateText,
  onCreateImage,
  onCreateLink,
  filterActive,
  onFilterToggle,
  isPlaceMode,
  placingLabel,
  onCancelPlace,
}: SketchToolbarProps) {
  const [shapeOpen, setShapeOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const shapeRef = useRef<HTMLDivElement>(null);
  const colorRef = useRef<HTMLDivElement>(null);

  useClickOutside(shapeRef, () => setShapeOpen(false));
  useClickOutside(colorRef, () => setColorOpen(false));

  const currentShape = SHAPE_PRESETS.find((p) => p.shape === selectedShape) ?? SHAPE_PRESETS[0]!;
  const currentColor = SKETCH_PRESETS[selectedColorIndex] ?? SKETCH_PRESETS[0]!;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 12,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10,
        display: "flex",
        gap: 4,
        background: "rgba(20, 20, 20, 0.9)",
        borderRadius: 8,
        padding: "6px 8px",
        border: "1px solid #333",
        backdropFilter: "blur(8px)",
        whiteSpace: "nowrap",
      }}
    >
      {/* Shape drop-up */}
      <div ref={shapeRef} style={{ position: "relative" }}>
        <button
          onClick={() => { setShapeOpen(!shapeOpen); setColorOpen(false); }}
          title={currentShape.label}
          style={{
            width: 28,
            height: 22,
            borderRadius: 4,
            background: "#374151",
            border: "1px solid #6b7280",
            cursor: "pointer",
            outline: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            transition: "all 0.1s",
          }}
        >
          {currentShape.icon}
        </button>
        {shapeOpen && (
          <div
            style={{
              position: "absolute",
              bottom: 28,
              left: 0,
              background: "rgba(20, 20, 20, 0.95)",
              borderRadius: 6,
              padding: 4,
              border: "1px solid #444",
              display: "flex",
              flexDirection: "column",
              gap: 2,
              backdropFilter: "blur(8px)",
            }}
          >
            {SHAPE_PRESETS.map((preset) => (
              <button
                key={preset.shape}
                onClick={() => { onSelectShape(preset.shape); setShapeOpen(false); }}
                title={preset.label}
                style={{
                  width: 28,
                  height: 24,
                  borderRadius: 4,
                  background: selectedShape === preset.shape ? "#374151" : "transparent",
                  border: selectedShape === preset.shape ? "1px solid #6b7280" : "1px solid transparent",
                  cursor: "pointer",
                  outline: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: selectedShape === preset.shape ? "#fff" : "#888",
                  transition: "all 0.1s",
                }}
              >
                {preset.icon}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Divider */}
      <div style={{ borderLeft: "1px solid #333", marginLeft: 2, paddingLeft: 6 }} />

      {/* Color drop-up */}
      <div ref={colorRef} style={{ position: "relative" }}>
        <button
          onClick={() => { setColorOpen(!colorOpen); setShapeOpen(false); }}
          title={currentColor.label}
          style={{
            width: 22,
            height: 22,
            borderRadius: 4,
            background: currentColor.color,
            border: "2px solid #fff",
            cursor: "pointer",
            outline: "none",
            transition: "all 0.1s",
          }}
        />
        {colorOpen && (
          <div
            style={{
              position: "absolute",
              bottom: 28,
              left: "50%",
              transform: "translateX(-50%)",
              background: "rgba(20, 20, 20, 0.95)",
              borderRadius: 6,
              padding: 4,
              border: "1px solid #444",
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: 3,
              backdropFilter: "blur(8px)",
            }}
          >
            {SKETCH_PRESETS.map((preset, i) => (
              <button
                key={preset.color}
                onClick={() => { onSelectColor(i); setColorOpen(false); }}
                title={preset.label}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 4,
                  background: preset.color,
                  border: selectedColorIndex === i ? "2px solid #fff" : "2px solid transparent",
                  cursor: "pointer",
                  outline: "none",
                  transition: "border-color 0.1s",
                  opacity: selectedColorIndex === i ? 1 : 0.7,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Divider */}
      <div style={{ borderLeft: "1px solid #333", marginLeft: 2, paddingLeft: 6 }} />

      {/* Snap toggle */}
      <button
        onClick={onSnapToggle}
        title={snapToGrid ? "Snap to grid: ON" : "Snap to grid: OFF"}
        style={{
          width: 22,
          height: 22,
          borderRadius: 4,
          background: snapToGrid ? "#374151" : "transparent",
          border: snapToGrid ? "1px solid #6b7280" : "1px solid #444",
          cursor: "pointer",
          outline: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 12,
          color: snapToGrid ? "#fff" : "#666",
          transition: "all 0.1s",
        }}
      >
        <SnapToGridIcon size={14} />
      </button>

      {/* Filter toggle */}
      {onFilterToggle && (
        <button
          onClick={onFilterToggle}
          title={filterActive ? "Filter: ON" : "Filter nodes"}
          style={{
            width: 22,
            height: 22,
            borderRadius: 4,
            background: filterActive ? "#374151" : "transparent",
            border: filterActive ? "1px solid #6b7280" : "1px solid #444",
            cursor: "pointer",
            outline: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 12,
            color: filterActive ? "#fff" : "#666",
            transition: "all 0.1s",
          }}
        >
          <SearchIcon size={14} />
        </button>
      )}

      {/* Divider */}
      <div style={{ borderLeft: "1px solid #333", marginLeft: 2, paddingLeft: 6 }} />

      {/* New Text */}
      {onCreateText && (
        <button onClick={onCreateText} title="New Text Node" style={btnBase}>
          <TextIcon size={12} />
          Text
        </button>
      )}

      {/* New Space */}
      {onCreateSpace && (
        <button onClick={onCreateSpace} title="New Space" style={btnBase}>
          <SpaceIcon size={12} />
          Space
        </button>
      )}

      {/* New Page */}
      {onCreatePage && (
        <button onClick={onCreatePage} title="New Page" style={btnBase}>
          <PageIcon size={12} />
          Page
        </button>
      )}

      {/* New Image */}
      {onCreateImage && (
        <button onClick={onCreateImage} title="New Image Node" style={btnBase}>
          <ImageIcon size={12} />
          Image
        </button>
      )}

      {/* New Link */}
      {onCreateLink && (
        <button onClick={onCreateLink} title="New Link Node" style={btnBase}>
          <LinkIcon size={12} />
          Link
        </button>
      )}

      {isPlaceMode && placingLabel && (
        <>
          <div style={{ borderLeft: "1px solid #333", marginLeft: 2, paddingLeft: 6 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 10, color: "#22c55e", fontWeight: 600 }}>
              Click to place {placingLabel}
            </span>
            {onCancelPlace && (
              <button
                onClick={onCancelPlace}
                title="Cancel (Esc)"
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 3,
                  background: "#374151",
                  border: "1px solid #555",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#aaa",
                  fontSize: 10,
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
