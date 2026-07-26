# DONE.md — Completed Tasks

## Phase 0 — Spikes

- [x] **0.1 Monorepo scaffold + CI** — pnpm workspace, package stubs, Tauri v2 scaffold, GitHub Actions 3-OS matrix, DEPS.md.
- [x] **0.2 xyflow canvas spike** — GO. LOD approach achieves 40-50 FPS at 2-3k nodes.
- [x] **0.3 xyflow cross-platform validation** — GO (inferred). macOS WKWebView tested, LOD holds.
- [x] **0.4 File I/O spike** — PASS. Atomic write ~5ms/file, byte-identical round-trips, watcher ~14ms.
- [x] **0.5 SQLite WASM spike** — PASS. 54ms total (schema + 10k inserts + queries).

## Phase 1 — FORMAT.md + Headless Core + CLI

- [x] **1.1 FORMAT.md** — On-disk format specification.
- [x] **1.2 Types + Errors** — `types.ts`, `errors.ts`. All interfaces from FORMAT.md.
- [x] **1.3 ULID Generator** — Monotonic ULID, Crockford Base32, inline impl.
- [x] **1.4 StorageAdapter + MemoryAdapter** — Interface in core, in-memory impl in adapters.
- [x] **1.5 Canonical Serializer** — Key ordering, golden files, round-trip tests.
- [x] **1.6 Schema Validation** — Validate SchemaDefinition objects.
- [x] **1.7 Record Validation** — Validate record data against schemas.
- [x] **1.8 Project + Schema Ops** — Project class, init/load, schema CRUD.
- [x] **1.9 Record Ops** — Record CRUD, wire into Project.
- [x] **1.10 Edge Ops** — Add/remove/get edges, sorted serialization.
- [x] **1.11 Project Validation** — Referential integrity checks.
- [x] **1.12 NodeFsAdapter** — Atomic writes, real filesystem.
- [x] **1.13 CLI** — All 6 commands, end-to-end round-trip.
- [x] **1.14 Phase Exit** — 131 tests pass, typecheck clean.

## Phase 2 — Table View + Schema Editor + Dogfood Gate

- [x] **2.1 Rust Backend Additions** — `delete_file`, `file_exists`, `list_dirs`, `ensure_dir` + dialog plugin.
- [x] **2.2 TauriStorageAdapter** — StorageAdapter over Tauri invoke, accepts invoke fn.
- [x] **2.3 Tailwind Setup** — tailwindcss v4 + @tailwindcss/vite.
- [x] **2.4 App Shell + ProjectContext** — Sidebar, project open/create via native dialog.
- [x] **2.5 Schema Editor** — Type creation (implicit, name+color), full field editor via settings.
- [x] **2.6 Table View** — TanStack React Table, sortable, type-appropriate cell renderers.
- [x] **2.7 Record CRUD** — Modal form with field-type inputs, create/edit/delete.
- [x] **2.8 File Watcher** — Debounced 250ms, schema + record reload on external edits.
- [x] **2.9 Phase Exit** — 131 tests, typecheck clean, Vite + Rust build verified.

## Phase 3 — Canvas (xyflow)

- [x] **3.1 View Ops + Canonical** — View CRUD, canonical serializer for view files, golden-file test.
- [x] **3.2 Canvas Component** — ReactFlow wrapper, domain→xyflow mapping, LOD context.
- [x] **3.3 Record Node** — LOD node (dot/badge/card), type-colored, connection handles.
- [x] **3.4 Canvas Integration** — Wire into app shell, view mode toggle, position/viewport persistence.
- [x] **3.5 Object Creation** — Double-click canvas → type picker → create + place record.
- [x] **3.6 Edge Drawing** — Handle drag → edge creation, edge type, deletion.
- [x] **3.7 Inline Record Editing** — Click node → edit properties → persist.
- [x] **3.8 File Watcher + Canvas** — External changes reload canvas state, view file sync.
- [x] **3.9 Phase Exit** — Dogfood tested, 106 tests pass, typecheck clean.

## Phase 4 — Saved Views + Sketch-First

### Saved Views Infrastructure
- [x] **4.1 ViewFile Schema Extension** — Added `schemaId` to ViewFile type, canonical key order, FORMAT.md.
- [x] **4.2 Saved Views Sidebar** — Replaced Canvas/Table toggle with dynamic views list. Views in ProjectContext.
- [x] **4.3 View-Aware App Shell** — Route rendering by activeView.viewType. CanvasContainer/TableView accept view prop.
- [x] **4.4 @dnd-kit Dependency** — @dnd-kit/core 6.x + @dnd-kit/sortable 10.x in packages/ui. DEPS.md entry.
- [x] **4.5 KanbanView Component** — Column/card layout, drag-and-drop via @dnd-kit (shelved, hidden from UI).

### Sketch-First: Untyped Nodes
- [x] **4.6 Built-in SKETCH_SCHEMA** — `__sketch` pseudo-type with name+color fields, hardcoded in code (no disk schema file). Injected on Project.init/load.
- [x] **4.7 Instant Canvas Creation** — Double-click canvas → sketch node appears instantly. No TypePicker.
- [x] **4.8 Canvas Loads Sketch Nodes** — `listAllTypeIds()` includes `__sketch`. Canvas loads all types.
- [x] **4.9 Sketch Node Rendering** — Per-node color from record field. No type label bar for sketch nodes. "Untitled" placeholder for unnamed nodes.
- [x] **4.10 Sketch Node Inspector** — Custom SketchForm: name input + color palette picker. Auto-opens on node creation.

### Canvas UX
- [x] **4.11 Sketch Toolbar** — Color preset bar at top of canvas. Selected color determines double-click node color. Replaces random color.
- [x] **4.12 Snap-to-Grid** — Toggle in toolbar. ReactFlow `snapToGrid` with 20px grid. Background switches dots↔crosses.
- [x] **4.13 Drag Feedback** — `onNodesChange` + `applyNodeChanges` so nodes follow cursor during drag instead of snapping on drop.
- [x] **4.14 Node Context Menu** — Right-click node: Edit, Convert to Type (sketch only), Delete. Same actions in inspector.

### Type Conversion
- [x] **4.15 `convertRecord` Core Op** — `Project.convertRecord(source, target, id)`: moves record file, carries matching fields, defaults rest. Same ID, edges + positions preserved.
- [x] **4.16 Convert from Context Menu + Inspector** — Sketch nodes show available types to convert to. Both right-click menu and inspector bottom section.
- [x] **4.17 Graceful Schema Deletion** — Confirmation dialog with record count. Options: convert records to sketch (preserves nodes), delete all (destructive), cancel.

### Phase Exit
- [x] **4.18 Phase Exit** — 165 tests pass, typecheck clean. FORMAT.md documents `__sketch` reserved type. Dogfood tested.

## Phase 5 — Canvas QOL

### Shapes + Resize
- [x] **5.1 Node Shapes** — rectangle, rounded, circle, diamond. Shape field on SKETCH_SCHEMA. Shape presets in toolbar + inspector picker.
- [x] **5.2 Node Resize** — NodeResizer handles on all card variants. Dimensions persisted to ViewPosition width/height. Circle/diamond lock aspect ratio.
- [x] **5.3 Resize Handle UX** — 14px corner handles, 8px edge lines via CSS overrides for easier grabbing.

### Edge Labels + Interaction
- [x] **5.4 Edge Labels** — Styled labels with dark background pill. No label shown when unset (was showing "related").
- [x] **5.5 Edge Context Menu** — Right-click edge: edit label (inline editor), delete edge.
- [x] **5.6 Double-Click Edge** — Inline label editor at click position. Enter to save, Escape to cancel.
- [x] **5.7 Direction Arrows** — ArrowClosed markers on edge target end.
- [x] **5.8 Edge Reconnection** — Drag edge endpoint to rewire to different node. `reconnectEdge` in core preserves label/properties.
- [x] **5.9 `updateEdge` Core Op** — Update edge label/properties by source+target+type. Clears label on empty string.

### Canvas Polish
- [x] **5.10 Minimap** — ReactFlow MiniMap, dark themed.
- [x] **5.11 Dark Zoom Controls** — CSS overrides for dark background visibility.
- [x] **5.12 Zoom-to-Fit** — Built into Controls with fitViewOptions.
- [x] **5.13 Viewport Preservation** — Only fitView when no saved viewport. Switching views restores saved zoom+position.
- [x] **5.14 Keyboard Shortcuts** — Delete/Backspace persists node deletion. Escape closes inspector/menus. Shift+drag box select. Cmd+click multi-select.
- [x] **5.15 Selection Stability** — Nodes stay selected after drag-drop. Selection preserved across data rebuilds.
- [x] **5.16 No Flicker on Drag** — Position saves via ref, no React state rebuild. Minimap stable during drag.
- [x] **5.17 File Watcher Stability** — Canvas load effect skips if same view already loaded. No more random resets from watcher-triggered reloads.

### Tests
- [x] **5.18 Edge Tests** — updateEdge (set label, clear label, not-found error), reconnectEdge (new target, new source). 170 tests total.

## Phase 6 — Multi-Select, Bulk Ops & Icon Polish

### Icon Library
- [x] **6.1 Icon Component System** — Icons.tsx in packages/ui. 15 SVG icons as React components (CanvasIcon, TableIcon, KanbanIcon, CloseIcon, PlusIcon, EditIcon, DeleteIcon, ConvertIcon, SnapToGridIcon, FolderOpenIcon, NewDocumentIcon, ChevronRightIcon, MoveUpIcon, MoveDownIcon, TenonWordmark).
- [x] **6.2 Sidebar Icons** — Replaced Unicode ▧☷☰ with ViewTypeIcon, × with CloseIcon, + with PlusIcon.
- [x] **6.3 SketchToolbar Icons** — Replaced # with SnapToGridIcon.
- [x] **6.4 FieldEditor Icons** — Replaced ▼▶ with animated ChevronRightIcon, ↑↓ with MoveUp/DownIcon, × with CloseIcon.
- [x] **6.5 Context Menu Icons** — EditIcon, DeleteIcon, ConvertIcon in NodeContextMenu and EdgeContextMenu.
- [x] **6.6 ProjectPicker Icons** — FolderOpenIcon, NewDocumentIcon on buttons. TenonWordmark SVG replaces text heading.
- [x] **6.7 Inspector Icons** — CloseIcon, DeleteIcon, ConvertIcon in RecordInspector.

### Multi-Select + Selection UI
- [x] **6.8 Selection State** — onSelectionChange callback in CanvasView, tracked in CanvasContainer.
- [x] **6.9 Box Select** — SelectionMode.Partial enabled. Shift+drag for box select.
- [x] **6.10 Selection Toolbar** — Floating bar at bottom when 2+ nodes selected. Shows count + bulk action buttons.

### Bulk Operations
- [x] **6.11 Bulk Delete** — Delete all selected nodes + their edges, clean up view positions.
- [x] **6.12 Bulk Recolor** — Color picker popup in selection toolbar. Applies to sketch nodes only.
- [x] **6.13 Bulk Convert** — Convert selected sketch nodes to existing type via dropdown.
- [x] **6.14 Create Type from Selection** — Modal dialog: name + color → creates schema, converts all selected sketch nodes.

### Type Assignment UX
- [x] **6.15 Any-Node Type Assignment** — Context menu "Change type" / "Convert to type" for all nodes (not sketch-only). Filters out current type.
- [x] **6.16 Inspector Type Assignment** — Convert/change-type section in inspector for all node types. Filters out current type.

### Tests
- [x] **6.17 Type→Type Tests** — Preserves edges on type→type convert, carries matching fields. 172 tests total.

### Bug Fixes
- [x] **6.18 Position Revert Fix** — positionsRef no longer overwritten with stale view.positions on record changes.
- [x] **6.19 Diamond/Circle Selection** — Removed rectangular box-shadow on selected nodes. Hidden resize border lines for non-rectangular shapes.
- [x] **6.20 Diamond Resize** — Diamond uses responsive sizing (70.7% + aspect-ratio:1) instead of fixed 100x100. Default 120x120 ViewPosition for circle/diamond on creation.
- [x] **6.21 Inspector Stale Form** — key={record.$id} forces form remount when switching nodes. No more stale data carry-over.

### Phase Exit
- [x] **6.22 Phase Exit** — 172 tests pass, typecheck clean. Dogfood tested: icons, multi-select, bulk ops, type assignment, shape resize, inspector switching.

---

## Phase 7 — Board Nodes & Node Types

### Board Nodes
- [x] **7.1 Board Foundation** — `$board` system key, `__board` schema, `boardId` on ViewFile, `createBoard`/`deleteBoard` with cascade, `moveRecord`, `listBoardChildren`.
- [x] **7.2 Board UI** — BoardVariant rendering, child count, breadcrumb bar, double-click drill-in, board-scoped node creation.
- [x] **7.3 Board System Keys** — Preserve `$board`/`$template` on updateRecord and convertRecord. 194 tests pass.
- [x] **7.4 Board Drag Ops** — Drag node onto board, drag out via breadcrumb drop zone, "Move to board"/"Move to parent" context menu.
- [x] **7.5 Board Polish** — Rollup display (total + type breakdown), border tint + colored minimap nodes, per-edge routing style (bezier/straight/smoothstep/orthogonal).
- [x] **7.6 Board Sidebar** — Dropped; navigation covered by breadcrumbs + drill-in + context menu.

### New Node Types
- [x] **7.7 Rich Text Body** — Markdown body field on sketch/typed nodes (headings, checklists, lists, bold/italic/code/links). Clickable links via Tauri opener.
- [x] **7.8 Text Node** — `__text` schema, body-only (no title bar), sticky note / annotation style.
- [x] **7.9 Image Node** — `__image` schema, binary asset support, drag-drop + clipboard paste, asset cleanup on delete. StorageAdapter `readBinaryFile`/`writeBinaryFile`, `Project.importAsset()`/`deleteAsset()`, AssetUrlContext.
- [x] **7.10 Edge Styling** — Line style, start/end markers, EdgeInspector side panel.
- [x] **7.11 Link Node** — `__link` schema (url, title, favicon), `tauri-plugin-http` for CORS-free fetch, auto-metadata extraction, LinkVariant + LinkForm. Image-from-URL support on image nodes.

### Bug Fixes
- [x] **7.12 Board Drop Flicker** — Immediate `setXyNodes` removal on board/breadcrumb drop prevents one-frame position snap. `dragOverBoardId` moved from state to ref with targeted node updates to prevent mid-drag flicker.

### Phase Exit
- [x] **7.13 Phase Exit** — 171 tests pass, typecheck clean. Dogfood tested: board navigation, drag in/out, text/image/link nodes, edge styling, link metadata fetch.

## Phase 8 — UX Polish, Settings, Group Nodes

### Toast Notifications
- [x] **8.1 Toast System** — ToastProvider, ToastContext, useToast hook. Auto-dismiss, bottom-right, info/success/warning/error types.

### Settings Menu
- [x] **8.2 Settings Storage** — `settings.json` at project root, TenonSettings type, deep merge with defaults, canonical serialization.
- [x] **8.3 LOD Thresholds** — LodThresholdsContext replaces hardcoded 0.35/0.7 in RecordNode + CanvasView. Configurable in settings.
- [x] **8.4 Settings UI** — SettingsDialog (Canvas/Appearance/Project tabs), gear icon in sidebar.

### Undo/Redo Foundation
- [x] **8.5 Command Pattern** — Command interface, CommandExecutor (bounded stacks, isExecuting flag, onChange callback). 11 executor tests.
- [x] **8.6 Commands** — CreateNode, DeleteNode, MoveNode, CreateEdge, DeleteEdge. explicitId on createRecord for undo. 7 integration tests.
- [x] **8.7 Canvas Wiring** — 5 handlers through commands, executor.clear() on all other mutations, undoRedoTrigger for canvas refresh, file watcher suspension.

### Keyboard Shortcuts
- [x] **8.8 useCanvasKeyboard** — Cmd+Z/Shift+Z (undo/redo), Cmd+A (select all via selectAllRef), Cmd+D (duplicate), Cmd+G (group), Arrow keys (nudge ±grid, Shift=5x), Escape (deselect/close). Input-field aware.

### Group/Section Nodes
- [x] **8.9 Group Schema** — `__group` built-in schema (name, color, borderStyle enum). GROUP_SCHEMA_ID exported. 4 tests.
- [x] **8.10 Group Rendering** — GroupVariant (semi-transparent bg, colored border, label). Per-view group membership via ViewPosition.group. ReactFlow parentId + expandParent.
- [x] **8.11 Group Interactions** — Cmd+G creates group from selection (bounding box + padding, relative coords). Ungroup via context menu (absolute coord restore).

### Phase Exit
- [x] **8.12 Phase Exit** — 199 tests pass, typecheck clean (6 packages). Pending dogfood testing.

## Phase 9 — Canvas Polish & Interaction

- [x] **9.x** — Copy/paste, duplicate, search/filter, lock nodes, fit view, zoom controls, keyboard shortcuts panel, canvas breadcrumb polish.

## Phase 10 — Content & Export

- [x] **10.1 Edge Colors** — `color` field on Edge type, EdgeInspector color swatches, colored stroke + markers.
- [x] **10.2 Rich Text Editor** — `MarkdownToolbar` component, bold/italic/code/link/list/code-block buttons, integrated into all forms.
- [x] **10.3 Export** — `recordsToJson`/`recordsToCsv` pure functions, CLI `tenon export`, UI export dropdown in TableView.
- [x] **10.4 Cross-Type Table View** — `"all-records"` viewType, AllRecordsView with union-of-fields, search, sort.
- [x] **10.5 Phase Exit** — 254 tests pass, typecheck clean (5 packages).

## Phase 11 — Pages, Spaces & Document View

### A. Rename board → space
- [x] **11A.1** — Core: `$board`→`$space`, `boardId`→`spaceId`, `BOARD_SCHEMA_ID`→`SPACE_SCHEMA_ID`, all method renames.
- [x] **11A.2** — UI: `BoardIcon`→`SpaceIcon`, `BoardVariant`→`SpaceVariant`, `BoardChildSummary`→`SpaceChildSummary`.
- [x] **11A.3** — Desktop: CanvasContainer, NodeContextMenu, SketchToolbar, TabBar, FilterBar, ProjectContext.
- [x] **11A.4** — FORMAT.md updated, 213 tests pass, typecheck clean.

### B. `__page` built-in type
- [x] **11B.1** — `PAGE_SCHEMA_ID`, `PAGE_SCHEMA` (name + body fields), registered + exported.
- [x] **11B.2** — PageIcon, PageVariant (title + body preview), SketchToolbar page button.
- [x] **11B.3** — 7 new tests (220 total), FORMAT.md updated.

### C. Tab system + D. DocumentView
- [x] **11C.1** — `TabItem` union type, ProjectContext refactor: `openTabs: TabItem[]`, `activeTab`, derived `activeView`, `openPageTab`/`updatePageTabTitle`.
- [x] **11C.2** — TabBar renders view + page tabs with correct icons.
- [x] **11D.1** — DocumentView: title input, markdown body editor, 500ms auto-save, timestamps, App.tsx routing.

### E. Sidebar pages
- [x] **11E.1** — Pages loaded in ProjectContext (`listRecords(PAGE_SCHEMA_ID)`).
- [x] **11E.2** — Sidebar: Pages section (collapsible, click-to-open, "New Page" button, active highlight). Types section also collapsible.

### F. Canvas integration
- [x] **11F.1** — Double-click page node → opens DocumentView tab.
- [x] **11F.2** — Page creation from SketchToolbar wired in CanvasContainer.

### G. Polish + Phase Exit
- [x] **11G.1** — Page deletion from DocumentView (delete button, close tab, reload).
- [x] **11G.2** — Title sync: DocumentView title edit → tab title + sidebar + canvas update.
- [x] **11G.3** — 220 tests pass, typecheck clean (6 packages). Pending dogfood testing.

## Phase 12 — Interactive Node Placement, Z-Ordering & Tool Modes

### A. Z-Ordering Data Layer
- [x] **12A.1** — `z?: number` on ViewPosition type.
- [x] **12A.2** — `POSITION_KEY_ORDER` in canonical serializer, `orderView()` sorts position fields.
- [x] **12A.3** — 3 new tests: canonical z field ordering, z round-trip, MoveNodeCommand z-order + undo.

### B. Z-Ordering Canvas Rendering
- [x] **12B.1** — `buildNodes()` two-level sort: groups first, then by z value.

### C. Z-Ordering UI Actions
- [x] **12C.1** — `getMaxZ()`/`getMinZ()` helpers, `handleBringToFront`/`handleSendToBack` via MoveNodeCommand.
- [x] **12C.2** — NodeContextMenu: Bring to Front / Send to Back items with MoveUpIcon/MoveDownIcon.
- [x] **12C.3** — SelectionToolbar: Front/Back buttons.
- [x] **12C.4** — Keyboard shortcuts: Cmd+] (front), Cmd+[ (back).

### D. Tool Mode Foundation
- [x] **12D.1** — `CanvasMode` discriminated union (`select` | `place`), `PlaceConfig` type (`new` | `existing`).
- [x] **12D.2** — CanvasView: `onPaneClick` and `cursorStyle` props, CSS `!important` crosshair override.
- [x] **12D.3** — Place-mode pane click handler: creates record at click point, handles spaces specially.
- [x] **12D.4** — Double-click guarded in place mode. Escape cancels place mode.
- [x] **12D.5** — `panOnDrag={false}` during place mode to prevent drag-to-pan.

### E. Rework Creation Handlers
- [x] **12E.1** — Toolbar buttons (Text/Space/Page/Link) → `setCanvasMode({ type: "place" })`. Image: file picker first, then place mode with `kind: "existing"`.
- [x] **12E.2** — Off-canvas box clicks → place mode instead of `addRecordToCanvas`. Removed unused `addRecordToCanvas`.

### F. Toolbar Mode Indicator + Drag-to-Draw
- [x] **12F.1** — SketchToolbar: `isPlaceMode`/`placingLabel`/`onCancelPlace` props, green "Click to place [Type]" indicator with cancel button.
- [x] **12F.2** — Drag-to-draw placement: mousedown/mousemove/mouseup tracking, green dashed preview rect, drawnRect passed to handler for exact bounds. Small drag falls back to default size click-to-place.

### G. FORMAT.md + Verification
- [x] **12G.1** — FORMAT.md: position field table (x, y, width, height, group, z), updated example, field order documented.
- [x] **12G.2** — 224 tests pass, typecheck clean (6 packages). All 12 verification checklist items pass.

### Bug Fixes
- [x] **12.fix1** — In-app ConfirmDialog replaces broken Tauri `ask()` for page delete confirmation.
- [x] **12.fix2** — `openTabItemsRef` pattern fixes stale closure in `closeTab` (tabs now close on page delete).
- [x] **12.fix3** — Page delete confirmation on all 4 code paths (context menu, inspector, nodes delete, bulk delete).
- [x] **12.fix4** — `positionVersion` added to `buildNodes` deps — off-canvas nodes appear immediately on placement.
- [x] **12.fix5** — `whiteSpace: "nowrap"` on SelectionToolbar and SketchToolbar containers.
