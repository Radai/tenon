# CLAUDE.md — Tenon Session Context

Read FORMAT.md for on-disk format spec. Read NEXT.md for active tasks.

## What is Tenon?

Local-first desktop app for structured project/design
data with multiple synchronized projections (canvas, table, kanban, relationship
graph), stored as diffable plain files.

## Architecture

pnpm monorepo:
- `packages/core` — pure TS domain. Schema engine, store, commands, queries, migrations. Zero DOM.
- `packages/adapters` — StorageAdapter implementations (tauri-fs, fs-access, memory, node-fs).
- `packages/ui` — React components (canvas, table, kanban, inspector).
- `packages/cli` — headless CLI (create, validate, migrate, query, export).
- `apps/desktop` — Tauri v2 shell (React + Vite frontend).
- `apps/web-demo` — static browser demo (Phase 6).

## Key invariants

- Files are the source of truth. Index (SQLite WASM) is disposable.
- One record per file. Edges stored per-source in separate files.
- Canonical serialization: UTF-8, LF, 2-space indent, schema-declared key order, trailing newline.
- Round-trip must be byte-identical (golden-file tested).
- Atomic writes: temp + fsync + rename. Debounced watcher for external edits.
- Canvas positions live in view files only, never on records.
- No AI/LLM features in the product itself.
- No dependencies added without DEPS.md entry + approval.

## Locked format decisions

- Rich text: markdown subset (bold/italic/link/list/code)
- Key order: schema-declared, alphabetical fallback for system keys
- Object storage: per-type subdirs (`objects/<typeId>/`)
- Edge storage: per-source (`edges/<source-ulid>.json`)

## Current phase

Phase 4 complete. Sketch-first UX, saved views, type conversion, canvas polish. See NEXT.md for Phase 5 candidates.

## Workflow

- Session-bounded tasks (~1–3h) tracked in NEXT.md / DONE.md
- Phase order is strict: Phase 3 (canvas) cannot start until Phase 1 tests pass
- core is TDD; UI is test-after
- When in doubt: protect diffs and merges over features
