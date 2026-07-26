import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useMemo,
  type ReactNode,
} from "react";
import { Project, CommandExecutor, PAGE_SCHEMA_ID, type SchemaDefinition, type ViewFile, type TenonRecord, type TenonSettings, DEFAULT_SETTINGS } from "@tenon/core";
import { TauriStorageAdapter } from "@tenon/adapters/tauri";
import { invoke } from "@tauri-apps/api/core";

export type TabItem =
  | { kind: "view"; id: string; view: ViewFile }
  | { kind: "page"; id: string; recordId: string; title: string };

interface ProjectState {
  project: Project;
  schemas: SchemaDefinition[];
  views: ViewFile[];
  projectPath: string;
}

interface ProjectContextValue {
  state: ProjectState | null;
  settings: TenonSettings;
  executor: CommandExecutor;
  activeSchemaId: string | null;
  activeView: ViewFile | null;
  activeTab: TabItem | null;
  openTabs: TabItem[];
  pages: TenonRecord[];
  loading: boolean;
  error: string | null;
  canUndo: boolean;
  canRedo: boolean;
  undoRedoTrigger: number;
  openProject: (path: string) => Promise<void>;
  createProject: (path: string, name: string) => Promise<void>;
  closeProject: () => void;
  setActiveSchema: (id: string | null) => void;
  setActiveView: (view: ViewFile | null) => void;
  openTab: (view: ViewFile) => void;
  openPageTab: (recordId: string, title: string) => void;
  updatePageTabTitle: (recordId: string, title: string) => void;
  closeTab: (id: string) => void;
  reloadProject: () => Promise<void>;
  updateSettings: (settings: TenonSettings) => Promise<void>;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

const adapter = new TauriStorageAdapter(invoke);

let lastWriteTime = 0;
const origWriteFile = adapter.writeFile.bind(adapter);
adapter.writeFile = async (path: string, content: string) => {
  lastWriteTime = Date.now();
  return origWriteFile(path, content);
};

export function isSelfWrite(): boolean {
  return Date.now() - lastWriteTime < 1000;
}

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeView = useMemo<ViewFile | null>(() => {
    if (activeTab?.kind === "view") return activeTab.view;
    return null;
  }, [activeTab]);

  const openProject = useCallback(async (path: string) => {
    setLoading(true);
    setError(null);
    try {
      const project = await Project.load(adapter, path);
      const schemas = await project.listSchemas();
      const rawViews = await project.listViews();
      const [views, defaultView] = await ensureDefaultView(project, rawViews);
      const loadedSettings = await project.getSettings();
      executorRef.current.clear();
      const loadedPages = await project.listRecords(PAGE_SCHEMA_ID);
      setState({ project, schemas, views, projectPath: path });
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
      localStorage.setItem("tenon:lastProject", path);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const createProject = useCallback(async (path: string, name: string) => {
    setLoading(true);
    setError(null);
    try {
      const project = await Project.init(adapter, path, name);
      const schemas = await project.listSchemas();
      const defaultView = await project.createView("Main Canvas", "canvas");
      const loadedSettings = await project.getSettings();
      executorRef.current.clear();
      setState({ project, schemas, views: [defaultView], projectPath: path });
      setSettings(loadedSettings);
      setPages([]);
      setActiveSchemaId(null);
      const tab: TabItem = { kind: "view", id: defaultView.$id, view: defaultView };
      setActiveTab(tab);
      setOpenTabItems([tab]);
      localStorage.setItem("tenon:lastProject", path);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const closeProject = useCallback(() => {
    executorRef.current.clear();
    setState(null);
    setActiveSchemaId(null);
    setActiveTab(null);
    setOpenTabItems([]);
    setPages([]);
    localStorage.removeItem("tenon:lastProject");
  }, []);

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
      const project = await Project.load(adapter, state.projectPath);
      const schemas = await project.listSchemas();
      const views = await project.listViews();
      const reloadedPages = await project.listRecords(PAGE_SCHEMA_ID);
      setState({ project, schemas, views, projectPath: state.projectPath });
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
        openProject,
        createProject,
        closeProject,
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
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject(): ProjectContextValue {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProject must be used within ProjectProvider");
  return ctx;
}
