# FORMAT.md — Tenon On-Disk Format Specification

**Format version: 1**

This document specifies the complete on-disk format for a Tenon project. A conforming implementation must be able to read and write projects that match this specification byte-for-byte.

---

## 1. Project Directory Structure

```
<project-root>/
  project.json
  schemas/
    <schemaId>.json
  objects/
    <schemaId>/
      <ulid>.json
  edges/
    <ulid>.json
  views/
    <ulid>.json
```

All directories are created on project init, even if empty. No other top-level files or directories are required.

---

## 2. Identifiers

### 2.1 ULIDs

All system-generated IDs are ULIDs (Universally Unique Lexicographically Sortable Identifiers).

- 26 characters, Crockford Base32 (`0123456789ABCDEFGHJKMNPQRSTVWXYZ`)
- Encodes 48-bit millisecond timestamp + 80-bit random component
- Monotonic: within the same millisecond, the random component increments
- Sorts lexicographically in creation order

Example: `01JXKA3B2C4D5E6F7G8H9J0K1`

### 2.2 Schema IDs

Schema IDs are developer-chosen, human-readable identifiers.

- Lowercase ASCII letters, digits, and hyphens
- Must start with a letter
- Max 64 characters
- Pattern: `[a-z][a-z0-9-]{0,63}`
- The filename must match the ID: `schemas/enemy.json` contains `"id": "enemy"`

Examples: `enemy`, `quest-item`, `boss-zone`

**Reserved type IDs**:

- `__sketch` is a built-in pseudo-type for untyped sketch nodes. It cannot be used as a user schema ID. Sketch records are stored in `objects/__sketch/` with three fields: `name` (string), `color` (hex string), and `shape` (string). The `__sketch` schema has no on-disk schema file — it is hardcoded in the application.
- `__space` is a built-in pseudo-type for nested space nodes. Space records are stored in `objects/__space/` with three fields: `name` (string, required), `color` (string), and `description` (rich-text). Each space has an associated canvas view (linked via `spaceId` on the view file). The `__space` schema has no on-disk schema file — it is hardcoded in the application.
- `__page` is a built-in pseudo-type for document pages. Page records are stored in `objects/__page/` with two fields: `name` (string, required) and `body` (rich-text). The `__page` schema has no on-disk schema file — it is hardcoded in the application.

### 2.3 Field IDs

Field IDs are developer-chosen keys that appear in record files.

- ASCII letters (upper and lower), digits, and underscores
- Must start with a lowercase letter
- Must not start with `$` (reserved for system keys)
- Max 64 characters
- Pattern: `[a-z][a-zA-Z0-9_]{0,63}`

Examples: `name`, `hitPoints`, `drop_chance`, `zoneRef`

---

## 3. File Formats

### 3.1 Project Manifest (`project.json`)

```json
{
  "name": "My RPG",
  "formatVersion": 1,
  "id": "01JXKA3B2C4D5E6F7G8H9J0K0",
  "createdAt": "2026-07-07T12:00:00.000Z",
  "updatedAt": "2026-07-07T12:00:00.000Z"
}
```

| Key | Type | Required | Description |
|-----|------|----------|-------------|
| `name` | string | yes | Human-readable project name |
| `formatVersion` | integer | yes | Always `1` for this spec version |
| `id` | ULID | yes | Project identifier |
| `createdAt` | ISO 8601 | yes | Creation timestamp (UTC) |
| `updatedAt` | ISO 8601 | yes | Last modification timestamp (UTC) |

**Key order**: `name`, `formatVersion`, `id`, `createdAt`, `updatedAt`

The `formatVersion` field controls all format rules project-wide. There are no per-file format markers. Migrations operate on entire projects.

### 3.2 Schema Files (`schemas/<schemaId>.json`)

```json
{
  "id": "enemy",
  "label": "Enemy",
  "pluralLabel": "Enemies",
  "color": "#c0392b",
  "icon": "skull",
  "exportable": true,
  "fields": [
    {
      "id": "name",
      "type": "string",
      "label": "Name",
      "required": true
    },
    {
      "id": "hp",
      "type": "number",
      "label": "Hit Points",
      "required": true,
      "integer": true,
      "min": 0
    },
    {
      "id": "description",
      "type": "rich-text",
      "label": "Description"
    },
    {
      "id": "difficulty",
      "type": "enum",
      "label": "Difficulty",
      "options": [
        "easy",
        "medium",
        "hard",
        "boss"
      ]
    },
    {
      "id": "zone",
      "type": "reference",
      "label": "Zone",
      "target": "zone"
    },
    {
      "id": "tags",
      "type": "tags",
      "label": "Tags"
    }
  ]
}
```

**Top-level key order**: `id`, `label`, `pluralLabel`, `color`, `icon`, `exportable`, `fields`

| Key | Type | Required | Description |
|-----|------|----------|-------------|
| `id` | schema ID | yes | Must match filename |
| `label` | string | yes | Singular display name |
| `pluralLabel` | string | yes | Plural display name |
| `color` | hex color | yes | `#rrggbb` format |
| `icon` | string | yes | Icon identifier |
| `exportable` | boolean | yes | Whether records of this type are included in exports. `false` for design-only types (architecture diagrams, UI mockups, etc.) |
| `fields` | array | yes | Field definitions (order matters) |

**Field definition key order**: `id`, `type`, `label`, `required`, then type-specific constraint keys in alphabetical order.

| Key | Type | Required | Description |
|-----|------|----------|-------------|
| `id` | field ID | yes | Key used in record files |
| `type` | FieldType | yes | One of the supported field types |
| `label` | string | yes | Human-readable label |
| `required` | boolean | no | Default `false`. When `true`, value must not be `null` |

The `fields` array declares both the field definitions and the key order for record files of this type.

### 3.3 Field Types

| Type | JSON Value | Type-Specific Constraints |
|------|-----------|--------------------------|
| `string` | `"text"` | `maxLength?: number` |
| `number` | `42` or `3.14` | `integer?: boolean`, `max?: number`, `min?: number` |
| `boolean` | `true` / `false` | *(none)* |
| `enum` | `"value"` | `options: string[]` *(required)* |
| `reference` | `"01JXK..."` (ULID) | `target: string` *(required, schema ID)* |
| `rich-text` | `"**bold** text"` | `maxLength?: number` |
| `date` | `"2026-07-07"` or `"2026-07-07T12:00:00.000Z"` | *(none)* |
| `tags` | `["a", "b"]` | *(none)* |

Default values in records: scalar types default to `null`; `tags` defaults to `[]`.

### 3.4 Record Files (`objects/<typeId>/<ulid>.json`)

One record per file. The filename is the record's ULID.

```json
{
  "$id": "01JXKA3B2C4D5E6F7G8H9J0K1",
  "$type": "enemy",
  "$createdAt": "2026-07-07T12:00:00.000Z",
  "$updatedAt": "2026-07-07T12:00:00.000Z",
  "name": "Dark Knight",
  "hp": 500,
  "description": "A fearsome warrior clad in **black armor**.",
  "difficulty": "hard",
  "zone": "01JXKA3B2C4D5E6F7G8H9J0K4",
  "tags": [
    "combat",
    "boss"
  ]
}
```

**Key order**: System keys first (`$id`, `$type`, `$template`, `$space`, `$createdAt`, `$updatedAt`), then user-defined keys in the order declared by the schema's `fields` array. `$template` is omitted when `false`. `$space` is omitted when the record is at root level.

| Key | Type | Description |
|-----|------|-------------|
| `$id` | ULID | Record identifier (matches filename) |
| `$type` | schema ID | Schema this record conforms to |
| `$template` | boolean | When `true`, this record is a template. Omitted when `false`. |
| `$space` | ULID | Parent space this record belongs to. Omitted when at root level (no parent space). |
| `$createdAt` | ISO 8601 | Creation timestamp (UTC) |
| `$updatedAt` | ISO 8601 | Last modification timestamp (UTC) |

Template records live in `objects/<type>/` alongside regular records. The UI uses them to pre-fill defaults when creating new records of that type.

Records with a `$space` field are scoped to that space's canvas. Records without `$space` (or with it omitted) are at the root level. Spaces can nest to unlimited depth.

**All fields declared in the schema are always present.** Optional scalar fields use `null` when unset. Optional `tags` fields use `[]` when unset. This guarantees every record of a given type has identical structure, producing clean diffs when values change.

### 3.5 Edge Files (`edges/<source-ulid>.json`)

One edge file per source record. If a record has no outgoing edges, no edge file exists.

```json
{
  "$source": "01JXKA3B2C4D5E6F7G8H9J0K1",
  "$edges": [
    {
      "target": "01JXKA3B2C4D5E6F7G8H9J0K3",
      "type": "drops",
      "properties": {
        "chance": 0.15,
        "maxQuantity": 3,
        "minQuantity": 1
      }
    },
    {
      "target": "01JXKA3B2C4D5E6F7G8H9J0K4",
      "type": "spawnsIn",
      "label": "Spawns In"
    }
  ]
}
```

**Top-level key order**: `$source`, `$edges`

**Edge object key order**: `target`, `type`, `label`, `properties`. `label` and `properties` are omitted when absent.

| Key | Type | Required | Description |
|-----|------|----------|-------------|
| `target` | ULID | yes | Target record ID |
| `type` | string | yes | Relationship kind (free-form) |
| `label` | string | no | Human-readable label |
| `properties` | object | no | Arbitrary key-value data on the edge. Keys sorted alphabetically. Values must be JSON primitives (string, number, boolean, null) or arrays of primitives. |

The `$edges` array is sorted by `target` ULID ascending. When two edges share the same target, they are further sorted by `type` ascending.

**Edges vs references**: Reference fields are schema-defined, single-target, typed relationships (an enemy belongs to one zone). Edges are arbitrary, many-to-many graph connections with optional properties (an enemy drops an item with a 15% chance). Both contribute to the relationship graph view.

### 3.6 View Files (`views/<ulid>.json`)

View files store canvas positions and view configuration. Canvas positions live only in view files, never on records.

```json
{
  "$id": "01JXKA3B2C4D5E6F7G8H9J0KV",
  "name": "Combat Overview",
  "viewType": "canvas",
  "schemaId": null,
  "spaceId": null,
  "positions": {
    "01JXKA3B2C4D5E6F7G8H9J0K1": {
      "x": 100,
      "y": 200
    },
    "01JXKA3B2C4D5E6F7G8H9J0K3": {
      "x": 300,
      "y": 400,
      "width": 240,
      "height": 180,
      "z": 2
    }
  },
  "viewport": {
    "x": 0,
    "y": 0,
    "zoom": 1
  },
  "filters": [],
  "groupBy": null,
  "sortBy": null
}
```

**Key order**: `$id`, `name`, `viewType`, `schemaId`, `spaceId`, `positions`, `viewport`, `filters`, `groupBy`, `sortBy`

| Key | Type | Required | Description |
|-----|------|----------|-------------|
| `$id` | ULID | yes | View identifier |
| `name` | string | yes | Human-readable view name |
| `viewType` | string | yes | One of `"canvas"`, `"table"`, `"kanban"` |
| `schemaId` | schema ID \| null | yes | Schema this view is scoped to. `null` for canvas (shows all types). Required for table and kanban views. |
| `spaceId` | ULID \| null | yes | Space this view belongs to. `null` for root-level views. When set, the view shows records scoped to that space. |
| `positions` | object | yes | Record positions for canvas views. Empty `{}` for table/kanban. |
| `viewport` | object | yes | Canvas viewport state (`x`, `y`, `zoom`) |
| `filters` | array | yes | Filter definitions (reserved, currently `[]`) |
| `groupBy` | string \| null | yes | Field ID to group by (kanban column field). `null` when not applicable. |
| `sortBy` | string \| null | yes | Field ID to sort by. `null` when not applicable. |

Position keys within `positions` are sorted by ULID ascending. Fields within each position object are ordered: `x`, `y`, `width`, `height`, `group`, `z`.

**Position fields:**

| Key | Type | Required | Description |
|-----|------|----------|-------------|
| `x` | number | yes | Horizontal canvas coordinate |
| `y` | number | yes | Vertical canvas coordinate |
| `width` | number | no | Node width override |
| `height` | number | no | Node height override |
| `group` | ULID | no | Parent group node ID |
| `z` | number | no | Z-order layer (higher = in front, default 0) |

---

## 4. Canonical Serialization

Every file in a Tenon project must conform to these serialization rules exactly.

1. **Encoding**: UTF-8, no BOM
2. **Line endings**: LF (`\n`), never CRLF
3. **Indentation**: 2 spaces per level
4. **Key order**: as specified per file type (§3)
5. **Trailing newline**: every file ends with exactly one `\n` after the closing `}`
6. **Numbers**: no unnecessary precision (`1.5` not `1.50`; `42` not `42.0`)
7. **Strings**: standard JSON escaping
8. **Null**: literal `null`
9. **Arrays**: multi-line when containing objects; inline when containing only scalars and total length ≤ 60 characters

**Round-trip guarantee**: reading a valid Tenon file and writing it back without modification must produce byte-identical output.

---

## 5. Naming Conventions Summary

| Entity | Convention | Example |
|--------|-----------|---------|
| Schema ID | `[a-z][a-z0-9-]{0,63}` | `enemy`, `quest-item` |
| Field ID | `[a-z][a-zA-Z0-9_]{0,63}`, no `$` prefix | `name`, `hitPoints` |
| Record/edge/view file | `<ULID>.json` | `01JXKA3B2C4D5E6F7G8H9J0K1.json` |
| Schema file | `<schemaId>.json` | `enemy.json` |
| Object directory | `objects/<schemaId>/` | `objects/enemy/`, `objects/__sketch/` |
| System keys | `$` prefix | `$id`, `$type`, `$template`, `$createdAt` |
| Timestamps | ISO 8601 UTC | `2026-07-07T12:00:00.000Z` |
