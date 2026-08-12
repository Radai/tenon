import { useEffect } from "react";
import { ProjectProvider } from "./context/ProjectContext";
import {
  Sidebar,
  TableView,
  CanvasContainer,
  KanbanContainer,
  AllRecordsView,
  DocumentView,
  TabBar,
  ToastProvider,
  useToast,
  useProject,
  PlatformProvider,
} from "@tenon/ui";
import { browserPlatform } from "./platform";
import { WebToolbar } from "./components/WebToolbar";

function AppContent() {
  const { state, activeView, activeTab, loading, error } = useProject();
  const { addToast } = useToast();

  useEffect(() => {
    if (error) addToast(error, "error", 4000);
  }, [error, addToast]);

  if (loading && !state) {
    return (
      <div className="flex h-screen items-center justify-center bg-neutral-950 text-neutral-400">
        <p className="text-sm">Loading project...</p>
      </div>
    );
  }

  if (!state) return null;

  const activeSchema = activeView?.schemaId
    ? state.schemas.find((s) => s.id === activeView.schemaId)
    : null;

  return (
    <div className="flex h-screen bg-neutral-900 text-neutral-100">
      <Sidebar />
      <main className="flex flex-1 flex-col overflow-hidden">
        <div className="flex items-center border-b border-neutral-800">
          <div className="flex-1 overflow-hidden">
            <TabBar />
          </div>
          <WebToolbar />
        </div>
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
      <PlatformProvider value={browserPlatform}>
        <ProjectProvider>
          <AppContent />
        </ProjectProvider>
      </PlatformProvider>
    </ToastProvider>
  );
}
