import { useEffect, useCallback } from "react";
import { ProjectProvider, useProject, isSelfWrite } from "./context/ProjectContext";
import { ProjectPicker } from "./components/ProjectPicker";
import { Sidebar } from "./components/Sidebar";
import { TableView } from "./components/TableView";
import { CanvasContainer } from "./components/CanvasContainer";
import { KanbanContainer } from "./components/KanbanContainer";
import { AllRecordsView } from "./components/AllRecordsView";
import { DocumentView } from "./components/DocumentView";
import { TabBar } from "./components/TabBar";
import { useFileWatcher } from "./hooks/useFileWatcher";
import { ToastProvider, useToast } from "@tenon/ui";

function AppContent() {
  const { state, activeView, activeTab, openProject, reloadProject, executor, error } = useProject();
  const { addToast } = useToast();

  useEffect(() => {
    if (error) addToast(error, "error", 4000);
  }, [error, addToast]);

  useEffect(() => {
    const last = localStorage.getItem("tenon:lastProject");
    if (last && !state) {
      openProject(last);
    }
  }, []);

  const handleSchemaChange = useCallback(() => {
    reloadProject();
    if (!isSelfWrite()) addToast("Schemas updated externally", "info");
  }, [reloadProject, addToast]);

  const handleRecordChange = useCallback((_typeId: string) => {
    reloadProject();
    if (!isSelfWrite()) addToast("Records updated externally", "info");
  }, [reloadProject, addToast]);

  const handleViewChange = useCallback(() => {
    reloadProject();
  }, [reloadProject]);

  useFileWatcher({
    projectPath: state?.projectPath ?? null,
    onSchemaChange: handleSchemaChange,
    onRecordChange: handleRecordChange,
    onViewChange: handleViewChange,
    isSuspended: () => executor.isExecuting,
  });

  if (!state) return <ProjectPicker />;

  const activeSchema = activeView?.schemaId
    ? state.schemas.find((s) => s.id === activeView.schemaId)
    : null;

  return (
    <div className="flex h-screen bg-neutral-900 text-neutral-100">
      <Sidebar />
      <main className="flex flex-1 flex-col overflow-hidden">
        <TabBar />
        <div className="flex-1 overflow-hidden">
        {activeView?.viewType === "canvas" && (
          <CanvasContainer view={activeView} />
        )}
        {activeView?.viewType === "table" && activeSchema && (
          <TableView schema={activeSchema} />
        )}
        {activeView?.viewType === "table" && !activeSchema && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-neutral-500">
            <p className="text-sm">
              {state.schemas.length === 0
                ? "Create a type to get started"
                : "Select a type from the sidebar"}
            </p>
          </div>
        )}
        {activeView?.viewType === "kanban" && (
          <KanbanContainer view={activeView} />
        )}
        {activeView?.viewType === "all-records" && (
          <AllRecordsView />
        )}
        {activeTab?.kind === "page" && (
          <DocumentView key={activeTab.recordId} recordId={activeTab.recordId} />
        )}
        {!activeView && activeTab?.kind !== "page" && (
          <div className="flex h-full items-center justify-center text-neutral-500">
            <p className="text-sm">Select or create a view</p>
          </div>
        )}
        </div>
      </main>
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <ProjectProvider>
        <AppContent />
      </ProjectProvider>
    </ToastProvider>
  );
}
