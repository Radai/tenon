export { SchemaEditor } from "./SchemaEditor";
export { FieldEditor } from "./FieldEditor";
export { RecordTable } from "./RecordTable";
export { CellRenderer } from "./CellRenderer";
export { RecordForm } from "./RecordForm";
export { FieldInput } from "./FieldInput";
export { CanvasView } from "./CanvasView";
export type { CanvasViewProps, CanvasRecord, CanvasEdge, DragState } from "./CanvasView";
export { RecordNode, ZoomLevelContext, OpenUrlContext, AssetUrlContext, LodThresholdsContext } from "./RecordNode";
export type { RecordNodeData, SpaceChildSummary, LodThresholds } from "./RecordNode";
export { TypePicker } from "./TypePicker";
export type { TypePickerProps } from "./TypePicker";
export { RecordInspector } from "./RecordInspector";
export type { RecordInspectorProps } from "./RecordInspector";
export { KanbanView } from "./KanbanView";
export type { KanbanViewProps, KanbanRecord, KanbanColumn } from "./KanbanView";
export {
  CanvasIcon,
  TableIcon,
  KanbanIcon,
  CloseIcon,
  PlusIcon,
  EditIcon,
  DeleteIcon,
  ConvertIcon,
  SnapToGridIcon,
  SpaceIcon,
  PageIcon,
  TextIcon,
  ImageIcon,
  LinkIcon,
  FolderOpenIcon,
  NewDocumentIcon,
  ChevronRightIcon,
  MoveUpIcon,
  MoveDownIcon,
  TenonWordmark,
  ViewTypeIcon,
  SettingsIcon,
  UndoIcon,
  RedoIcon,
  GroupIcon,
  UngroupIcon,
  DuplicateIcon,
  CopyIcon,
  PasteIcon,
  SearchIcon,
  KeyboardIcon,
  LockIcon,
  UnlockIcon,
  FitViewIcon,
  ZoomInIcon,
  ZoomOutIcon,
  AllRecordsIcon,
} from "./Icons";
export { ToastProvider, useToast } from "./Toast";
export type { ToastType } from "./Toast";
export { renderMarkdown, parseInline } from "./renderMarkdown";
export { MarkdownToolbar } from "./MarkdownToolbar";

// Platform abstraction
export { PlatformProvider, usePlatform } from "./PlatformContext";
export type { PlatformCapabilities, PickedFile } from "./PlatformContext";

// Shared project context
export { ProjectContext, useProject } from "./ProjectContext";
export type { ProjectContextValue, ProjectState, TabItem } from "./ProjectContext";

// App-shell components (moved from apps/desktop)
export { CanvasContainer } from "./CanvasContainer";
export { TableView } from "./TableView";
export { AllRecordsView } from "./AllRecordsView";
export { DocumentView } from "./DocumentView";
export { KanbanContainer } from "./KanbanContainer";
export { Sidebar } from "./Sidebar";
export { TabBar } from "./TabBar";
export { ConfirmDialog } from "./ConfirmDialog";
export { DeleteSchemaDialog } from "./DeleteSchemaDialog";
export { EdgeContextMenu } from "./EdgeContextMenu";
export { EdgeInspector } from "./EdgeInspector";
export { EdgeLabelEditor } from "./EdgeLabelEditor";
export { FilterBar } from "./FilterBar";
export { NodeContextMenu } from "./NodeContextMenu";
export { RecordDialog } from "./RecordDialog";
export { SearchOverlay } from "./SearchOverlay";
export { SelectionToolbar } from "./SelectionToolbar";
export { SettingsDialog } from "./SettingsDialog";
export { SketchToolbar, SKETCH_PRESETS } from "./SketchToolbar";
export type { SketchShape } from "./SketchToolbar";

// Hooks
export { useCanvasKeyboard } from "./useCanvasKeyboard";

// Utilities
export { fetchLinkMeta } from "./fetchLinkMeta";
export type { LinkMeta, FetchFn } from "./fetchLinkMeta";
export { looksLikeImageUrl, downloadImage } from "./downloadImage";
