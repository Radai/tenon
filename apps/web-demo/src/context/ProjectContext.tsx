import {
  useState,
  useCallback,
  useRef,
  useMemo,
  useEffect,
  type ReactNode,
} from "react";
import { Project, CommandExecutor, PAGE_SCHEMA_ID, DEFAULT_SETTINGS } from "@tenon/core";
import type { ViewFile, TenonRecord, TenonSettings } from "@tenon/core";
import { IndexedDBAdapter } from "@tenon/adapters/indexeddb";
import { exportToZip, importFromZip } from "@tenon/adapters/zip";
import { ProjectContext } from "@tenon/ui";
import type { TabItem, ProjectState } from "@tenon/ui";

const adapter = new IndexedDBAdapter("tenon-project");
const PROJECT_ROOT = "";

async function ensureDefaultView(project: Project, views: ViewFile[]): Promise<[ViewFile[], ViewFile]> {
  if (views.length > 0) return [views, views[0]!];
  const defaultView = await project.createView("Main Canvas", "canvas");
  return [[defaultView], defaultView];
}

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProjectState | null>(null);
  const [activeSchemaId, setActiveSchemaId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabItem | null>(null);
  const [openTabItems, setOpenTabItems] = useState<TabItem[]>([]);
  const [pages, setPages] = useState<TenonRecord[]>([]);
  const [settings, setSettings] = useState<TenonSettings>(DEFAULT_SETTINGS);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [undoRedoTrigger, setUndoRedoTrigger] = useState(0);
  const executorRef = useRef(new CommandExecutor(50, () => {
    setCanUndo(executorRef.current.canUndo);
    setCanRedo(executorRef.current.canRedo);
  }));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeView = useMemo<ViewFile | null>(() => {
    if (activeTab?.kind === "view") return activeTab.view;
    return null;
  }, [activeTab]);

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let project: Project;
      try {
        project = await Project.load(adapter, PROJECT_ROOT);
      } catch {
        project = await Project.init(adapter, PROJECT_ROOT, "My Project");
      }
      const schemas = await project.listSchemas();
      const rawViews = await project.listViews();
      const [views, defaultView] = await ensureDefaultView(project, rawViews);
      const loadedSettings = await project.getSettings();
      executorRef.current.clear();
      const loadedPages = await project.listRecords(PAGE_SCHEMA_ID);
      setState({ project, schemas, views, projectPath: PROJECT_ROOT });
      setSettings(loadedSettings);
      setPages(loadedPages);
      setActiveSchemaId(schemas.length > 0 ? schemas[0]!.id : null);
      if (defaultView && !defaultView.spaceId) {
        const tab: TabItem = { kind: "view", id: defaultView.$id, view: defaultView };
        setActiveTab(tab);
        setOpenTabItems([tab]);
      } else {
        setActiveTab(null);
        setOpenTabItems([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadProject(); }, [loadProject]);

  const setActiveSchema = useCallback((id: string | null) => {
    setActiveSchemaId(id);
  }, []);

  const setActiveView = useCallback((view: ViewFile | null) => {
    if (!view) {
      setActiveTab(null);
      return;
    }
    const tab: TabItem = { kind: "view", id: view.$id, view };
    setActiveTab(tab);
    if (!view.spaceId) {
      setOpenTabItems((prev) =>
        prev.some((t) => t.id === view.$id) ? prev : [...prev, tab],
      );
    }
  }, []);

  const openTab = useCallback((view: ViewFile) => {
    const tab: TabItem = { kind: "view", id: view.$id, view };
    setOpenTabItems((prev) =>
      prev.some((t) => t.id === view.$id) ? prev : [...prev, tab],
    );
    setActiveTab(tab);
  }, []);

  const openPageTab = useCallback((recordId: string, title: string) => {
    const id = `page:${recordId}`;
    const tab: TabItem = { kind: "page", id, recordId, title };
    setOpenTabItems((prev) => {
      const existing = prev.findIndex((t) => t.id === id);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = tab;
        return updated;
      }
      return [...prev, tab];
    });
    setActiveTab(tab);
  }, []);

  const updatePageTabTitle = useCallback((recordId: string, title: string) => {
    const id = `page:${recordId}`;
    setOpenTabItems((prev) =>
      prev.map((t) => (t.id === id && t.kind === "page" ? { ...t, title } : t)),
    );
    setActiveTab((prev) =>
      prev?.id === id && prev.kind === "page" ? { ...prev, title } : prev,
    );
  }, []);

  const openTabItemsRef = useRef(openTabItems);
  openTabItemsRef.current = openTabItems;

  const closeTab = useCallback((tabId: string) => {
    const prev = openTabItemsRef.current;
    const idx = prev.findIndex((t) => t.id === tabId);
    const next = prev.filter((t) => t.id !== tabId);
    setOpenTabItems(next);
    setActiveTab((currentActive) => {
      if (currentActive?.id !== tabId) return currentActive;
      return next[Math.min(idx, next.length - 1)] ?? null;
    });
  }, []);

  const reloadProject = useCallback(async () => {
    if (!state) return;
    try {
      const project = await Project.load(adapter, PROJECT_ROOT);
      const schemas = await project.listSchemas();
      const views = await project.listViews();
      const reloadedPages = await project.listRecords(PAGE_SCHEMA_ID);
      setState({ project, schemas, views, projectPath: PROJECT_ROOT });
      setPages(reloadedPages);
      if (activeTab?.kind === "view") {
        const refreshed = views.find((v) => v.$id === activeTab.view.$id);
        if (refreshed) {
          const tab: TabItem = { kind: "view", id: refreshed.$id, view: refreshed };
          setActiveTab(tab);
          setOpenTabItems((prev) =>
            prev.map((t) => (t.id === refreshed.$id ? tab : t)),
          );
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [state, activeTab]);

  const handleUndo = useCallback(async () => {
    await executorRef.current.undo();
    setUndoRedoTrigger((n) => n + 1);
  }, []);

  const handleRedo = useCallback(async () => {
    await executorRef.current.redo();
    setUndoRedoTrigger((n) => n + 1);
  }, []);

  const handleUpdateSettings = useCallback(async (newSettings: TenonSettings) => {
    if (!state) return;
    await state.project.updateSettings(newSettings);
    setSettings(newSettings);
  }, [state]);

  const handleExportZip = useCallback(async () => {
    const zipData = await exportToZip(adapter, PROJECT_ROOT);
    const blob = new Blob([zipData], { type: "application/zip" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${state?.project.manifest.name ?? "tenon-project"}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const handleImportZip = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const buffer = await file.arrayBuffer();
      await adapter.clearAll();
      await importFromZip(adapter, PROJECT_ROOT, new Uint8Array(buffer));
      await loadProject();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setLoading(false);
    }
  }, [loadProject]);

  return (
    <ProjectContext.Provider
      value={{
        state,
        settings,
        executor: executorRef.current,
        activeSchemaId,
        activeView,
        activeTab,
        openTabs: openTabItems,
        pages,
        loading,
        error,
        canUndo,
        canRedo,
        undoRedoTrigger,
        setActiveSchema,
        setActiveView,
        openTab,
        openPageTab,
        updatePageTabTitle,
        closeTab,
        reloadProject,
        updateSettings: handleUpdateSettings,
        undo: handleUndo,
        redo: handleRedo,
        exportZip: handleExportZip,
        importZip: handleImportZip,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}
