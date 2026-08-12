import { useState } from "react";
import type { SchemaDefinition } from "@tenon/core";
import { PAGE_SCHEMA_ID } from "@tenon/core";
import { CloseIcon, PlusIcon, SettingsIcon, AllRecordsIcon, PageIcon, ChevronRightIcon } from "./Icons";
import { useProject } from "./ProjectContext";
import { SettingsDialog } from "./SettingsDialog";

const DEFAULT_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#3b82f6", "#8b5cf6", "#ec4899", "#6b7280",
];

export function Sidebar() {
  const {
    state,
    settings,
    activeSchemaId,
    activeTab,
    pages,
    setActiveSchema,
    openTab,
    openPageTab,
    reloadProject,
    closeProject,
    updateSettings,
  } = useProject();
  const [showCreate, setShowCreate] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(DEFAULT_COLORS[4]!);
  const [pagesCollapsed, setPagesCollapsed] = useState(false);
  const [typesCollapsed, setTypesCollapsed] = useState(false);

  if (!state) return null;

  async function handleCreateType() {
    if (!state) return;
    const name = newName.trim();
    if (!name) return;

    const id = name
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");
    if (!id) return;

    const schema: SchemaDefinition = {
      id,
      label: name,
      pluralLabel: name.endsWith("s") ? name : name + "s",
      color: newColor,
      icon: "box",
      exportable: true,
      fields: [
        { id: "name", type: "string", label: "Name", required: true },
      ],
    };

    try {
      await state.project.addSchema(schema);
      await reloadProject();
      setActiveSchema(id);
      setShowCreate(false);
      setNewName("");
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e));
    }
  }

  async function handleAllRecordsClick() {
    if (!state) return;
    const existing = state.views.find((v) => v.viewType === "all-records");
    if (existing) {
      openTab(existing);
      return;
    }
    try {
      const view = await state.project.createView("All Records", "all-records");
      await reloadProject();
      openTab(view);
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e));
    }
  }

  async function handleTypeClick(schemaId: string) {
    if (!state) return;
    setActiveSchema(schemaId);
    const existing = state.views.find(
      (v) => v.viewType === "table" && v.schemaId === schemaId,
    );
    if (existing) {
      openTab(existing);
      return;
    }
    const schema = state.schemas.find((s) => s.id === schemaId);
    if (!schema) return;
    try {
      const view = await state.project.createView(
        `${schema.pluralLabel} Table`,
        "table",
        schema.id,
      );
      await reloadProject();
      openTab(view);
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e));
    }
  }

  async function handleNewPage() {
    if (!state) return;
    try {
      const page = await state.project.createRecord(PAGE_SCHEMA_ID, {
        name: "Untitled",
        body: null,
      });
      await reloadProject();
      openPageTab(page.$id, "Untitled");
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <>
    <aside className="flex h-full w-60 flex-col border-r border-neutral-800 bg-neutral-950">
      <div className="border-b border-neutral-800 px-3 py-3">
        <div className="flex items-center justify-between">
          <h2 className="truncate text-sm font-semibold text-neutral-200">
            {state.project.manifest.name}
          </h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowSettings(true)}
              className="text-neutral-500 hover:text-neutral-300"
              title="Settings"
            >
              <SettingsIcon size={14} />
            </button>
            {closeProject && (
            <button
              onClick={closeProject}
              className="text-neutral-500 hover:text-neutral-300"
              title="Close project"
            >
              <CloseIcon size={14} />
            </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {/* Pages Section */}
        <button
          onClick={() => setPagesCollapsed(!pagesCollapsed)}
          className="flex w-full items-center gap-1 px-3 pb-1 text-xs font-medium uppercase tracking-wider text-neutral-500 hover:text-neutral-400"
        >
          <ChevronRightIcon
            size={10}
            style={{ transform: pagesCollapsed ? "rotate(0deg)" : "rotate(90deg)", transition: "transform 0.15s" }}
          />
          Pages
        </button>
        {!pagesCollapsed && (
          <>
            {pages.map((page) => {
              const isActive = activeTab?.kind === "page" && activeTab.recordId === page.$id;
              return (
                <button
                  key={page.$id}
                  onClick={() => openPageTab(page.$id, (page.name as string) || "Untitled")}
                  className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm ${
                    isActive
                      ? "bg-neutral-800 text-neutral-100"
                      : "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
                  }`}
                >
                  <PageIcon size={12} style={{ flexShrink: 0, color: "#60a5fa" }} />
                  <span className="truncate">{(page.name as string) || "Untitled"}</span>
                </button>
              );
            })}
            <button
              onClick={handleNewPage}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-neutral-600 hover:bg-neutral-900 hover:text-neutral-400"
            >
              <PlusIcon size={10} />
              New Page
            </button>
          </>
        )}

        <div className="my-1 mx-3 border-t border-neutral-800" />

        {/* Types Section */}
        <button
          onClick={() => setTypesCollapsed(!typesCollapsed)}
          className="flex w-full items-center gap-1 px-3 pb-1 text-xs font-medium uppercase tracking-wider text-neutral-500 hover:text-neutral-400"
        >
          <ChevronRightIcon
            size={10}
            style={{ transform: typesCollapsed ? "rotate(0deg)" : "rotate(90deg)", transition: "transform 0.15s" }}
          />
          Types
        </button>
        {!typesCollapsed && (
          <>
            <button
              onClick={handleAllRecordsClick}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
            >
              <AllRecordsIcon size={12} />
              <span className="truncate">All Records</span>
            </button>
            {state.schemas.length === 0 && !showCreate && (
              <div className="px-3 py-2 text-xs text-neutral-600">No types yet</div>
            )}
            {state.schemas.map((schema) => (
              <button
                key={schema.id}
                onClick={() => handleTypeClick(schema.id)}
                className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm ${
                  activeSchemaId === schema.id
                    ? "bg-neutral-800 text-neutral-100"
                    : "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
                }`}
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: schema.color }}
                />
                <span className="truncate">{schema.pluralLabel}</span>
              </button>
            ))}
          </>
        )}
      </div>

      <div className="border-t border-neutral-800 p-2">
        {showCreate ? (
          <div className="space-y-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateType();
                if (e.key === "Escape") setShowCreate(false);
              }}
              placeholder="Type name (e.g. Enemy)"
              className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs focus:border-neutral-500 focus:outline-none"
              autoFocus
            />
            <div className="flex gap-1">
              {DEFAULT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setNewColor(c)}
                  className={`h-4 w-4 rounded-sm ${
                    newColor === c ? "ring-1 ring-white ring-offset-1 ring-offset-neutral-950" : ""
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex gap-1">
              <button
                onClick={handleCreateType}
                disabled={!newName.trim()}
                className="flex-1 rounded bg-blue-700 px-2 py-1 text-xs font-medium hover:bg-blue-600 disabled:opacity-50"
              >
                Create
              </button>
              <button
                onClick={() => { setShowCreate(false); setNewName(""); }}
                className="rounded border border-neutral-700 px-2 py-1 text-xs hover:bg-neutral-800"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowCreate(true)}
            className="flex w-full items-center justify-center gap-1 rounded bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-700"
          >
            <PlusIcon size={12} /> New Type
          </button>
        )}
      </div>
    </aside>
    {showSettings && (
      <SettingsDialog
        settings={settings}
        onSave={updateSettings}
        onClose={() => setShowSettings(false)}
      />
    )}
    </>
  );
}
