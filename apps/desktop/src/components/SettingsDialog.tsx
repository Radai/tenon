import { useState, useEffect } from "react";
import type { TenonSettings } from "@tenon/core";
import { DEFAULT_SETTINGS } from "@tenon/core";
import { CloseIcon } from "@tenon/ui";

interface SettingsDialogProps {
  settings: TenonSettings;
  onSave: (settings: TenonSettings) => void;
  onClose: () => void;
}

type Tab = "canvas" | "appearance" | "project";

export function SettingsDialog({ settings, onSave, onClose }: SettingsDialogProps) {
  const [draft, setDraft] = useState<TenonSettings>(settings);
  const [tab, setTab] = useState<Tab>("canvas");

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  function updateCanvas<K extends keyof TenonSettings["canvas"]>(key: K, value: TenonSettings["canvas"][K]) {
    setDraft((d) => ({ ...d, canvas: { ...d.canvas, [key]: value } }));
  }

  function updateAppearance<K extends keyof TenonSettings["appearance"]>(key: K, value: TenonSettings["appearance"][K]) {
    setDraft((d) => ({ ...d, appearance: { ...d.appearance, [key]: value } }));
  }

  function updateProject<K extends keyof TenonSettings["project"]>(key: K, value: TenonSettings["project"][K]) {
    setDraft((d) => ({ ...d, project: { ...d.project, [key]: value } }));
  }

  function handleSave() {
    onSave(draft);
    onClose();
  }

  function handleReset() {
    setDraft(DEFAULT_SETTINGS);
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "canvas", label: "Canvas" },
    { key: "appearance", label: "Appearance" },
    { key: "project", label: "Project" },
  ];

  return (
    <div className="fixed inset-0 z-[9000] flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="w-[520px] rounded-lg border border-neutral-700 bg-neutral-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
          <h2 className="text-sm font-semibold">Settings</h2>
          <button onClick={onClose} className="text-neutral-500 hover:text-neutral-300">
            <CloseIcon size={14} />
          </button>
        </div>

        <div className="flex border-b border-neutral-800">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 text-xs font-medium ${
                tab === t.key
                  ? "border-b-2 border-blue-500 text-blue-400"
                  : "text-neutral-500 hover:text-neutral-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="max-h-[400px] overflow-y-auto p-4">
          {tab === "canvas" && (
            <div className="space-y-4">
              <SettingRow label="Default node width">
                <NumberInput value={draft.canvas.defaultNodeWidth} onChange={(v) => updateCanvas("defaultNodeWidth", v)} min={60} max={600} />
              </SettingRow>
              <SettingRow label="Default node height">
                <NumberInput value={draft.canvas.defaultNodeHeight} onChange={(v) => updateCanvas("defaultNodeHeight", v)} min={30} max={400} />
              </SettingRow>
              <SettingRow label="Grid size">
                <NumberInput value={draft.canvas.gridSize} onChange={(v) => updateCanvas("gridSize", v)} min={5} max={100} />
              </SettingRow>
              <SettingRow label="Snap to grid by default">
                <Toggle value={draft.canvas.snapToGridDefault} onChange={(v) => updateCanvas("snapToGridDefault", v)} />
              </SettingRow>
              <SettingRow label="Show minimap">
                <Toggle value={draft.canvas.showMinimap} onChange={(v) => updateCanvas("showMinimap", v)} />
              </SettingRow>
              <SettingRow label="LOD: dot threshold" description="Zoom level below which nodes render as dots">
                <NumberInput value={draft.canvas.lodDotThreshold} onChange={(v) => updateCanvas("lodDotThreshold", v)} min={0.05} max={1} step={0.05} />
              </SettingRow>
              <SettingRow label="LOD: badge threshold" description="Zoom level below which nodes render as badges">
                <NumberInput value={draft.canvas.lodBadgeThreshold} onChange={(v) => updateCanvas("lodBadgeThreshold", v)} min={0.1} max={2} step={0.05} />
              </SettingRow>
            </div>
          )}

          {tab === "appearance" && (
            <div className="space-y-4">
              <SettingRow label="Theme">
                <select
                  value={draft.appearance.theme}
                  onChange={(e) => updateAppearance("theme", e.target.value as "dark" | "light")}
                  className="rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs"
                >
                  <option value="dark">Dark</option>
                  <option value="light">Light (coming soon)</option>
                </select>
              </SettingRow>
              <SettingRow label="Accent color">
                <input
                  type="color"
                  value={draft.appearance.accentColor}
                  onChange={(e) => updateAppearance("accentColor", e.target.value)}
                  className="h-7 w-10 cursor-pointer rounded border border-neutral-700 bg-neutral-800"
                />
              </SettingRow>
              <SettingRow label="Font size">
                <NumberInput value={draft.appearance.fontSize} onChange={(v) => updateAppearance("fontSize", v)} min={10} max={20} />
              </SettingRow>
            </div>
          )}

          {tab === "project" && (
            <div className="space-y-4">
              <SettingRow label="File watcher" description="Auto-reload when external tools edit project files">
                <Toggle value={draft.project.fileWatcherEnabled} onChange={(v) => updateProject("fileWatcherEnabled", v)} />
              </SettingRow>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-neutral-800 px-4 py-3">
          <button
            onClick={handleReset}
            className="text-xs text-neutral-500 hover:text-neutral-300"
          >
            Reset to defaults
          </button>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded border border-neutral-700 px-3 py-1.5 text-xs hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="rounded bg-blue-700 px-3 py-1.5 text-xs font-medium hover:bg-blue-600"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="text-xs font-medium text-neutral-300">{label}</div>
        {description && <div className="text-[10px] text-neutral-600">{description}</div>}
      </div>
      {children}
    </div>
  );
}

function NumberInput({ value, onChange, min, max, step = 1 }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number }) {
  return (
    <input
      type="number"
      value={value}
      onChange={(e) => {
        const v = parseFloat(e.target.value);
        if (!isNaN(v) && v >= min && v <= max) onChange(v);
      }}
      min={min}
      max={max}
      step={step}
      className="w-20 rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-right text-xs"
    />
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`relative h-5 w-9 rounded-full transition-colors ${value ? "bg-blue-600" : "bg-neutral-700"}`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${value ? "left-[18px]" : "left-0.5"}`}
      />
    </button>
  );
}
