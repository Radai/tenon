import { createContext, useContext } from "react";
import type {
  SchemaDefinition,
  ViewFile,
  TenonRecord,
  TenonSettings,
} from "@tenon/core";
import type { CommandExecutor } from "@tenon/core";

export type TabItem =
  | { kind: "view"; id: string; view: ViewFile }
  | { kind: "page"; id: string; recordId: string; title: string };

export interface ProjectState {
  project: import("@tenon/core").Project;
  schemas: SchemaDefinition[];
  views: ViewFile[];
  projectPath: string;
}

export interface ProjectContextValue {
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
  openProject?: (path: string) => Promise<void>;
  createProject?: (path: string, name: string) => Promise<void>;
  closeProject?: () => void;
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
  exportZip?: () => Promise<void>;
  importZip?: (file: File) => Promise<void>;
}

export const ProjectContext = createContext<ProjectContextValue | null>(null);

export function useProject(): ProjectContextValue {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProject must be used within ProjectProvider");
  return ctx;
}
