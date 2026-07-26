# NEXT.md — Active Tasks

## Direction: Sketch-First

Tenon is sketch-first, formalize-later. Phases 1–12 complete.

## Backlog

### CLI Expansion
- [ ] `update <type> <id> --set k=v` — Modify records from CLI
- [ ] `delete <type> <id>` — Remove records from CLI
- [ ] `query <type> --where k=v` — Filter/search records, JSON output
- [ ] `schema list` / `schema get <id>` — Inspect schemas
- [ ] `edges <id>` / `add-edge` / `remove-edge` — Edge CRUD from CLI
- [ ] `--json` flag on all commands — Machine-parseable output
- [ ] `watch` — Stream file change events for external pipelines
- [ ] `migrate` — Run pending format migrations
- [ ] `diff <a> <b>` — Compare two project snapshots

### UI / UX
- [ ] **Block editor for DocumentView** — Replace MarkdownToolbar with tiptap/lexical for Notion-like editing experience. Full-bleed contenteditable, floating toolbar on selection, no textarea chrome. MarkdownToolbar stays for record inspector fields.
- [ ] **Edge bundling/lanes** — Merge multiple edges into shared paths. Bus routing for fan-in/fan-out diagrams.
- [ ] **Auto-layout** — Force-directed, tree, grid arrangement algorithms.
- [ ] **Relationship graph view** — Dedicated auto-laid-out view showing all records + connections across entire project. Discovery-focused (clusters, orphans, hubs).
- [ ] **Templates / starter projects** — Pre-built project structures for common use cases.
- [ ] **Global search** — Search across all records/pages by name and field content.
- [ ] **Drag-to-reorder sidebar** — Manual ordering for pages and types lists.


### Data Model
- [ ] **Computed/rollup fields** — Aggregate values across linked records (sum, count, avg). Enables inventory tracking, progress rollups.
- [ ] **Typed edge data** — Structured fields on edges (quantity, role, weight) beyond string labels.
- [ ] **Sub-records / sections** — Nested structured data within a record (e.g. pattern sections with row counts).
- [ ] **Units / number formatting** — Display formats for number fields (yards, grams, currency, percentage).

### Product
- [ ] **Asset field type** — Single `asset` field, value = relative path. UI infers behavior from extension (image preview, audio waveform, "Open in X" button).
- [ ] **Export pipeline** — JSON/CSV/custom template export for game engine consumption. Respects `exportable` flag.
- [ ] **External tool integration** — Shell-open files with configurable tool associations. Tenon as project home base.
- [ ] **Multi-project workspace** — Workspace manifest with paths to multiple projects. One hub for all work.
