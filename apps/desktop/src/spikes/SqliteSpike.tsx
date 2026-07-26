/**
 * Session 0.5 — SQLite WASM spike.
 *
 * Tests wa-sqlite for:
 * - In-memory DB creation
 * - 10k row insert (simulating index rebuild from files)
 * - Filter/sort/group queries
 * - Performance measurement
 *
 * Navigate to ?spike=sqlite
 */

import { useState } from "react";
import SQLiteAsyncESMFactory from "wa-sqlite/dist/wa-sqlite-async.mjs";
import wasmUrl from "wa-sqlite/dist/wa-sqlite-async.wasm?url";
import { Factory } from "wa-sqlite";

interface BenchResult {
  name: string;
  duration: number;
  detail: string;
}

async function runBenchmarks(): Promise<BenchResult[]> {
  const results: BenchResult[] = [];

  const module = await SQLiteAsyncESMFactory({
    locateFile: (file: string) => {
      if (file.endsWith(".wasm")) return wasmUrl;
      return file;
    },
  });
  const sqlite3 = Factory(module);

  // Open in-memory database
  const db = await sqlite3.open_v2(":memory:");

  // Create schema — simulating two typed tables
  const t0 = performance.now();
  await sqlite3.exec(db, `
    CREATE TABLE enemy (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      hp INTEGER NOT NULL,
      damage INTEGER NOT NULL,
      speed REAL NOT NULL,
      zone_ref TEXT
    );
    CREATE TABLE item (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      effect TEXT,
      cost INTEGER NOT NULL,
      rarity TEXT NOT NULL
    );
    CREATE INDEX idx_enemy_zone ON enemy(zone_ref);
    CREATE INDEX idx_item_rarity ON item(rarity);
  `);
  results.push({
    name: "Schema creation",
    duration: performance.now() - t0,
    detail: "2 tables, 2 indexes",
  });

  // Insert 10k enemies via prepared-style batched SQL
  const insertCount = 10_000;
  const t1 = performance.now();

  // Build a big INSERT in chunks to avoid string length issues
  const chunkSize = 500;
  await sqlite3.exec(db, "BEGIN TRANSACTION");
  for (let c = 0; c < insertCount; c += chunkSize) {
    const end = Math.min(c + chunkSize, insertCount);
    const values: string[] = [];
    for (let i = c; i < end; i++) {
      values.push(
        `('enemy-${String(i).padStart(6, "0")}','Enemy ${i}',${100 + (i % 500)},${10 + (i % 50)},${(1.0 + (i % 30) * 0.1).toFixed(1)},'zone-${i % 20}')`,
      );
    }
    await sqlite3.exec(
      db,
      `INSERT INTO enemy (id,name,hp,damage,speed,zone_ref) VALUES ${values.join(",")}`,
    );
  }
  await sqlite3.exec(db, "COMMIT");
  const insertDuration = performance.now() - t1;
  results.push({
    name: `Insert ${insertCount} records`,
    duration: insertDuration,
    detail: `${Math.round(insertCount / (insertDuration / 1000))} records/sec`,
  });

  // Query: filter + sort
  const t2 = performance.now();
  const rows: unknown[][] = [];
  await sqlite3.exec(
    db,
    `SELECT id, name, hp, damage FROM enemy
     WHERE hp > 300 AND damage > 30
     ORDER BY hp DESC
     LIMIT 100`,
    (row) => {
      rows.push(row as unknown[]);
    },
  );
  results.push({
    name: "Filter + sort query",
    duration: performance.now() - t2,
    detail: `${rows.length} rows returned (hp > 300 AND damage > 30, ORDER BY hp DESC)`,
  });

  // Query: group by
  const t3 = performance.now();
  const groups: unknown[][] = [];
  await sqlite3.exec(
    db,
    `SELECT zone_ref, COUNT(*) as cnt, AVG(hp) as avg_hp
     FROM enemy
     GROUP BY zone_ref
     ORDER BY cnt DESC`,
    (row) => {
      groups.push(row as unknown[]);
    },
  );
  results.push({
    name: "Group by query",
    duration: performance.now() - t3,
    detail: `${groups.length} groups (by zone_ref)`,
  });

  // Query: full table scan count
  const t4 = performance.now();
  let totalCount = 0;
  await sqlite3.exec(db, "SELECT COUNT(*) FROM enemy", (row) => {
    totalCount = Number(row[0]);
  });
  results.push({
    name: "COUNT(*) full scan",
    duration: performance.now() - t4,
    detail: `${totalCount} total records`,
  });

  await sqlite3.close(db);

  return results;
}

export function SqliteSpike() {
  const [results, setResults] = useState<BenchResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRun() {
    setRunning(true);
    setError(null);
    setResults(null);
    try {
      const r = await runBenchmarks();
      setResults(r);
    } catch (e) {
      setError(String(e));
    } finally {
      setRunning(false);
    }
  }

  const totalMs = results?.reduce((sum, r) => sum + r.duration, 0) ?? 0;

  return (
    <div
      style={{
        padding: "2rem",
        fontFamily: "monospace",
        fontSize: 13,
        maxWidth: 700,
        color: "#eee",
        background: "#111",
        minHeight: "100vh",
      }}
    >
      <h2 style={{ color: "#ccc" }}>Session 0.5 — SQLite WASM Spike</h2>
      <p style={{ color: "#888" }}>wa-sqlite in-memory benchmark</p>

      <button
        onClick={handleRun}
        disabled={running}
        style={{
          background: "#27ae60",
          color: "#fff",
          border: "none",
          padding: "8px 20px",
          cursor: running ? "wait" : "pointer",
          fontFamily: "monospace",
          borderRadius: 4,
          marginTop: 12,
        }}
      >
        {running ? "Running…" : "Run benchmark"}
      </button>

      {error && (
        <div style={{ color: "#c0392b", marginTop: 16 }}>Error: {error}</div>
      )}

      {results && (
        <div style={{ marginTop: 20 }}>
          {results.map((r, i) => (
            <div
              key={i}
              style={{
                marginBottom: 12,
                padding: "10px 14px",
                background: "#1a1a1a",
                borderLeft: "4px solid #2980b9",
                borderRadius: 4,
              }}
            >
              <div>
                {r.name}
                <span style={{ color: "#888", marginLeft: 12 }}>
                  {r.duration.toFixed(1)}ms
                </span>
              </div>
              <div style={{ color: "#888", fontSize: 11, marginTop: 4 }}>
                {r.detail}
              </div>
            </div>
          ))}
          <div
            style={{
              marginTop: 16,
              padding: "10px 14px",
              background: "#1a1a1a",
              borderLeft: "4px solid #e67e22",
              borderRadius: 4,
              fontWeight: "bold",
            }}
          >
            Total: {totalMs.toFixed(1)}ms
            <span style={{ color: "#888", fontWeight: "normal", marginLeft: 8 }}>
              (target: &lt; 500ms)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
