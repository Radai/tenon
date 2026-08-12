# DEPS.md — Dependency Ledger

Every dependency is a maintenance treadmill funded by new sales only.
New deps require an entry here with justification before being added.

---

| Package | Version | Layer | Justification |
|---------|---------|-------|---------------|
| react | 18.3.1 | ui, desktop | UI framework. React chosen over Angular for xyflow/TanStack/dnd-kit ecosystem (§5). |
| react-dom | 18.3.1 | desktop | React DOM renderer. |
| vite | 6.3.5 | desktop | Build tool + dev server. Fast, ESM-native. |
| @vitejs/plugin-react | 4.5.2 | desktop | Vite React integration (JSX transform, fast refresh). |
| typescript | 5.8.3 | all | Type safety across the monorepo. |
| vitest | workspace | all | Test runner. Compatible with Vite, supports workspaces. |
| @tauri-apps/cli | 2.5.0 | desktop | Tauri v2 CLI for dev/build. ~10MB binaries, v2 mobile targets (§5). |
| tauri (Rust) | 2.x | desktop | Native shell. Rust backend for fs, windows, IPC. |
| tauri-plugin-fs (Rust) | 2.x | desktop | File system access from Tauri. |
| @xyflow/react | 12.x | ui, desktop | Canvas graph renderer. Node/edge visualization with pan/zoom. §5 selection rationale. |
| wa-sqlite | 1.x | core (runtime) | SQLite WASM for disposable index. In-memory, no Emscripten. Runs in webview + browser. |
| @tauri-apps/api | 2.x | desktop | Tauri JS API for IPC (invoke Rust commands from webview). |
| @tauri-apps/plugin-dialog | 2.x | desktop | Native directory/file picker dialogs. |
| tauri-plugin-dialog (Rust) | 2.x | desktop | Rust side of dialog plugin. |
| @dnd-kit/core | 6.x | ui | Kanban drag-and-drop. Accessible, lightweight DnD primitives. Pre-selected in §5 React ecosystem rationale. |
| @dnd-kit/sortable | 10.x | ui | Sortable preset for dnd-kit. Card reordering within/between kanban columns. |
| @tanstack/react-table | 8.x | ui | Headless table — sorting, filtering, column sizing. No style opinion. |
| tailwindcss | 4.x | desktop | Utility CSS classes for fast layout iteration. |
| @tailwindcss/vite | 4.x | desktop | Vite plugin for Tailwind. |
| @tauri-apps/plugin-http | 2.x | desktop | HTTP fetch from Rust backend (no CORS). Link node metadata fetching. |
| tauri-plugin-http (Rust) | 2.x | desktop | Rust side of HTTP plugin. |
| jszip | 3.x | adapters | Zip archive creation/extraction for project export/import. ~45KB, MIT, no transitive deps. |
| fake-indexeddb | 6.x | adapters (dev) | In-memory IndexedDB polyfill for unit tests. Dev-only. |
| pnpm | 11.x | tooling | Workspace-native package manager. Not a runtime dep. |
