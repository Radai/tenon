# Image Node — Implementation Plan

## Design Decisions

### Where images are stored

**`assets/` directory inside the project root**, with files named `<ulid>.<ext>`.

Rationale:
- Diffable plain files are Tenon's core invariant. Binary blobs alongside JSON keeps that spirit — one asset = one file, deletable, movable, git-trackable.
- Base64 inline would bloat record JSON, break canonical serialization, and kill diff readability.
- External path references would break portability (project moved to another machine = broken images).
- The `assets/` dir is created on project init (empty), same as `schemas/`, `objects/`, `edges/`, `views/`.

Image record stores a **relative path** like `"assets/01JXKA3B2C.png"` — never an absolute path.

### Schema definition

```
__image  (IMAGE_SCHEMA_ID)
  fields:
    - asset     string    (relative path within project: "assets/<ulid>.<ext>")
    - caption   rich-text  (optional markdown caption)
    - width     number     (original pixel width, for aspect ratio)
    - height    number     (original pixel height, for aspect ratio)
```

`width`/`height` are saved on import so the node can maintain aspect ratio without re-reading the file.

### How images get into the project

Three input methods:

1. **Toolbar button** ("Image") → opens native file picker (`tauri-plugin-dialog` open, filter for image types) → copies file to `assets/` → creates record
2. **Drag-drop onto canvas** → intercept HTML5 drag events on the ReactFlow pane → read dropped files → copy to `assets/` → create records at drop position
3. **Paste from clipboard** → listen for `paste` event on canvas → read `clipboardData.files` or `clipboardData.items` with image MIME → copy to `assets/` → create record at center of viewport

All three methods funnel into one shared async function: `importImage(file: File | Uint8Array, filename: string, position: {x, y})`.

### How the node renders

| Zoom | Rendering |
|------|-----------|
| < 0.35 | DotVariant (gray rectangle dot) |
| 0.35–0.7 | BadgeVariant (shows "Image" + caption preview) |
| ≥ 0.7 | **ImageVariant** — image fills the node, optional caption below |

ImageVariant layout:
- Image displayed via `<img>` tag (source: `convertFileSrc(projectRoot + "/" + asset)` from `@tauri-apps/api/core`)
- `object-fit: cover` within node bounds, maintaining aspect ratio
- Optional caption rendered below image in small text (renderMarkdown)
- NodeResizer preserves aspect ratio (constrain via width/height ratio)
- 2px border like other card nodes, uses schema color (#10b981 green)

### Inspector for image nodes

`ImageForm` in RecordInspector:
- Image preview thumbnail (small)
- Caption textarea (like TextForm body)
- "Replace image…" button → file picker
- Display original dimensions + file path (read-only info)
- No name field (like TextForm)

---

## Implementation Steps

### Step 1: Binary file support in StorageAdapter + Tauri backend

**packages/core/src/storage-adapter.ts** — add two methods:
```ts
readBinaryFile(path: string): Promise<Uint8Array>;
writeBinaryFile(path: string, content: Uint8Array): Promise<void>;
```

**apps/desktop/src-tauri/src/lib.rs** — add two Tauri commands:
```rust
#[tauri::command]
fn read_binary_file(path: String) -> Result<Vec<u8>, String>

#[tauri::command]
fn atomic_write_binary(path: String, contents: Vec<u8>) -> Result<(), String>
```
Register in `invoke_handler`. Same atomic write pattern (temp + fsync + rename).

**packages/adapters/src/tauri-adapter.ts** — implement the two new methods.

**packages/adapters/src/memory-adapter.ts** — implement with in-memory Map<string, Uint8Array> for tests.

**packages/adapters/src/node-fs-adapter.ts** — implement with `fs.readFile`/`fs.writeFile` for CLI.

**apps/desktop/src-tauri/capabilities/default.json** — no changes needed (custom commands, not plugin permissions).

### Step 2: Asset directory + Project.importAsset()

**packages/core/src/project-ops.ts** — add `assets` to the directories created on `initProject`.

**FORMAT.md** — add `assets/` to the directory structure (§1). Document that asset files are named `<ulid>.<ext>` and are binary blobs managed by the application.

**packages/core/src/project.ts** — add method:
```ts
async importAsset(data: Uint8Array, originalFilename: string): Promise<string>
```
- Extracts extension from `originalFilename`
- Generates ULID for the asset filename
- Writes to `assets/<ulid>.<ext>` via `adapter.writeBinaryFile`
- Returns the relative path `"assets/<ulid>.<ext>"`

Also add:
```ts
async deleteAsset(relativePath: string): Promise<void>
```
For cleanup when an image node is deleted.

### Step 3: `__image` schema definition

**packages/core/src/types.ts** — add `IMAGE_SCHEMA_ID = "__image"`, export it.

**packages/core/src/project.ts** — add `IMAGE_SCHEMA` constant:
```ts
export const IMAGE_SCHEMA: SchemaDefinition = {
  id: IMAGE_SCHEMA_ID,
  label: "Image",
  pluralLabel: "Images",
  color: "#10b981",
  icon: "image",
  exportable: false,
  fields: [
    { id: "asset", type: "string", label: "Asset" },
    { id: "caption", type: "rich-text", label: "Caption" },
    { id: "width", type: "number", label: "Width", integer: true },
    { id: "height", type: "number", label: "Height", integer: true },
  ],
};
```
Register in both `init` and `load` methods (`this.schemas.set(IMAGE_SCHEMA_ID, IMAGE_SCHEMA)`).

**packages/core/src/index.ts** — export `IMAGE_SCHEMA_ID`, `IMAGE_SCHEMA`.

**FORMAT.md** — add `__image` to reserved type IDs (§2.2).

### Step 4: Tauri asset URL conversion

To display images from the local filesystem in Tauri's webview, we need `convertFileSrc()` from `@tauri-apps/api/core`. This converts an absolute filesystem path to a `tauri://localhost/...` URL that the webview can load.

**packages/ui/src/RecordNode.tsx** — add a new context:
```ts
export const ProjectRootContext = createContext<string>("");
export const AssetUrlContext = createContext<((relativePath: string) => string) | null>(null);
```

**apps/desktop/src/components/CanvasContainer.tsx** — provide the context:
```tsx
<AssetUrlContext.Provider value={(rel) => convertFileSrc(projectRoot + "/" + rel)}>
  <CanvasView ... />
</AssetUrlContext.Provider>
```

### Step 5: ImageVariant in RecordNode

**packages/ui/src/RecordNode.tsx** — add `ImageVariant` component:
- Uses `AssetUrlContext` to resolve asset path to displayable URL
- Renders `<img>` with `object-fit: cover`, fills node bounds
- Caption below image (if present), rendered with `renderMarkdown`
- NodeResizer with aspect ratio constraint (use stored width/height)
- NodeHandles outside the overflow container (same pattern as TextVariant)

**packages/ui/src/RecordNode.tsx** — in RecordNode component, add routing:
```ts
if (record.$type === IMAGE_SCHEMA_ID) {
  if (zoom < 0.35) return <DotVariant ... />;
  if (zoom < 0.7) return <BadgeVariant ... />;
  return <ImageVariant ... />;
}
```

### Step 6: ImageForm in RecordInspector

**packages/ui/src/RecordInspector.tsx** — add `ImageForm`:
- Image preview (small thumbnail using asset URL)
- Caption textarea
- "Replace image…" button (calls a prop callback that opens file picker)
- Read-only dimensions display
- No name field

Wire into RecordInspector: `isImage` check, route to `ImageForm`, header shows "Image Node" with green color.

### Step 7: Toolbar button + file picker creation flow

**packages/ui/src/Icons.tsx** — add `ImageIcon` (mountain/sun landscape icon or photo frame).

**apps/desktop/src/components/SketchToolbar.tsx** — add `onCreateImage` prop and "Image" button (same pattern as Text/Board buttons).

**apps/desktop/src/components/CanvasContainer.tsx** — add `onCreateImage` handler:
1. Open native file dialog (`@tauri-apps/plugin-dialog` open with image filters)
2. Read file as binary (`readBinaryFile` from adapter or Tauri invoke)
3. Call `project.importAsset(data, filename)` → get relative path
4. Get image dimensions (create temporary `Image()` element or read from file header)
5. Call `project.createRecord(IMAGE_SCHEMA_ID, { asset, caption: null, width, height }, currentBoardId)`
6. Set position, update view, add to records state
7. Open inspector

### Step 8: Drag-and-drop onto canvas

**packages/ui/src/CanvasView.tsx** — add `onDrop` and `onDragOver` handlers to the ReactFlow component:
- `onDragOver`: `e.preventDefault()` + `e.dataTransfer.dropEffect = "copy"`
- `onDrop`: filter for image files in `e.dataTransfer.files`, call a new prop `onImageDrop(files, position)`

**apps/desktop/src/components/CanvasContainer.tsx** — implement `handleImageDrop`:
- For each dropped image file: read as ArrayBuffer → importAsset → createRecord → position at drop coords
- Use `screenToFlowPosition` to convert drop event coords to canvas coords

### Step 9: Paste from clipboard

**apps/desktop/src/components/CanvasContainer.tsx** — add paste event listener:
- Listen for `paste` on `document` (or scoped to canvas container)
- Check `clipboardData.items` for `image/*` types
- Read as blob → ArrayBuffer → importAsset → createRecord
- Position at center of current viewport

### Step 10: Cleanup on delete

**apps/desktop/src/components/CanvasContainer.tsx** — when deleting an image node, also delete the asset file:
- In `handleNodesDelete` and context menu delete: check if record is `__image` type
- If so, call `project.deleteAsset(record.asset)` after deleting the record

### Step 11: Tests

**packages/core/src/__tests__/** — add image node tests:
- `importAsset` writes binary file to `assets/` dir
- `deleteAsset` removes the file
- `createRecord(IMAGE_SCHEMA_ID, ...)` stores correct fields
- Asset path is relative, not absolute
- Canonical serialization round-trip with image records

---

## Files Changed (summary)

| File | Change |
|------|--------|
| `packages/core/src/storage-adapter.ts` | Add `readBinaryFile`, `writeBinaryFile` |
| `packages/core/src/types.ts` | Add `IMAGE_SCHEMA_ID` |
| `packages/core/src/project.ts` | Add `IMAGE_SCHEMA`, `importAsset()`, `deleteAsset()`, register in init/load |
| `packages/core/src/project-ops.ts` | Create `assets/` dir on init |
| `packages/core/src/index.ts` | Export `IMAGE_SCHEMA_ID`, `IMAGE_SCHEMA` |
| `packages/adapters/src/tauri-adapter.ts` | Implement `readBinaryFile`, `writeBinaryFile` |
| `packages/adapters/src/memory-adapter.ts` | Implement `readBinaryFile`, `writeBinaryFile` |
| `packages/adapters/src/node-fs-adapter.ts` | Implement `readBinaryFile`, `writeBinaryFile` |
| `apps/desktop/src-tauri/src/lib.rs` | Add `read_binary_file`, `atomic_write_binary` commands |
| `apps/desktop/src-tauri/capabilities/default.json` | No change needed |
| `packages/ui/src/RecordNode.tsx` | Add `ImageVariant`, `AssetUrlContext`, routing |
| `packages/ui/src/RecordInspector.tsx` | Add `ImageForm`, routing |
| `packages/ui/src/Icons.tsx` | Add `ImageIcon` |
| `packages/ui/src/CanvasView.tsx` | Add drag-drop handlers, `onImageDrop` prop |
| `apps/desktop/src/components/SketchToolbar.tsx` | Add `onCreateImage` prop + button |
| `apps/desktop/src/components/CanvasContainer.tsx` | Image creation, drop, paste, delete cleanup |
| `FORMAT.md` | Document `assets/` dir and `__image` reserved type |

## Estimated scope

~3 sessions. Session 1: Steps 1–4 (backend + schema + asset pipeline). Session 2: Steps 5–7 (rendering + inspector + toolbar). Session 3: Steps 8–11 (drop/paste + cleanup + tests).
