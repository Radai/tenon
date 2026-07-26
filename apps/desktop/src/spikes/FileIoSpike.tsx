/**
 * Session 0.4 — File I/O spike.
 *
 * Tests atomic write → read round-trip and external edit detection.
 * Run inside Tauri webview: navigate to ?spike=fileio
 *
 * Results are logged to the overlay panel.
 */

import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

interface TestResult {
  name: string;
  passed: boolean;
  duration: number;
  detail: string;
}

async function runTests(projectDir: string): Promise<TestResult[]> {
  const results: TestResult[] = [];

  // Test 1: Atomic write + read round-trip
  {
    const testFile = `${projectDir}/spike-test-roundtrip.json`;
    const content = JSON.stringify(
      { id: "test-001", name: "Round-trip test", value: 42 },
      null,
      2,
    ) + "\n";

    const t0 = performance.now();
    await invoke("atomic_write", { path: testFile, contents: content });
    const readBack = await invoke<string>("read_file", { path: testFile });
    const duration = performance.now() - t0;

    const passed = readBack === content;
    results.push({
      name: "Atomic write → read round-trip",
      passed,
      duration,
      detail: passed
        ? `${content.length} bytes, byte-identical`
        : `MISMATCH: wrote ${content.length} bytes, read ${readBack.length} bytes`,
    });
  }

  // Test 2: Write 100 files sequentially, measure throughput
  {
    const t0 = performance.now();
    const count = 100;
    for (let i = 0; i < count; i++) {
      const path = `${projectDir}/spike-batch/record-${String(i).padStart(4, "0")}.json`;
      const content = JSON.stringify({ id: `rec-${i}`, index: i }, null, 2) + "\n";
      await invoke("atomic_write", { path, contents: content });
    }
    const duration = performance.now() - t0;

    // Verify listing
    const files = await invoke<string[]>("list_dir", {
      path: `${projectDir}/spike-batch`,
    });
    const passed = files.length === count;

    results.push({
      name: `Sequential write (${count} files)`,
      passed,
      duration,
      detail: `${Math.round(duration)}ms total, ${Math.round(duration / count)}ms/file avg, ${files.length} files listed`,
    });
  }

  // Test 3: Overwrite same file 50 times, verify final content
  {
    const testFile = `${projectDir}/spike-test-overwrite.json`;
    const t0 = performance.now();
    const iterations = 50;
    for (let i = 0; i < iterations; i++) {
      const content = JSON.stringify({ version: i, timestamp: Date.now() }, null, 2) + "\n";
      await invoke("atomic_write", { path: testFile, contents: content });
    }
    const readBack = await invoke<string>("read_file", { path: testFile });
    const duration = performance.now() - t0;

    const parsed = JSON.parse(readBack);
    const passed = parsed.version === iterations - 1;

    results.push({
      name: `Overwrite stability (${iterations}×)`,
      passed,
      duration,
      detail: `Final version: ${parsed.version} (expected ${iterations - 1})`,
    });
  }

  // Test 4: Watcher detects external edit
  {
    const watchDir = `${projectDir}/spike-watch`;
    const watchFile = `${watchDir}/external-edit.json`;
    const externalContent = JSON.stringify({ source: "external", ts: Date.now() }, null, 2) + "\n";

    const t0 = performance.now();

    // Start watching
    await invoke("start_watch", { path: watchDir });

    // Listen for file-changed events
    const detected = await new Promise<{ kind: string; paths: string[] } | null>(
      async (resolve) => {
        const timeout = setTimeout(() => {
          resolve(null);
        }, 5000);

        await listen<{ kind: string; paths: string[] }>("file-changed", (event) => {
          const payload = event.payload;
          if (payload.paths.some((p) => p.includes("external-edit.json"))) {
            clearTimeout(timeout);
            resolve(payload);
          }
        });

        await invoke("simulate_external_edit", {
          path: watchFile,
          contents: externalContent,
          delayMs: 500,
        });
      },
    );

    const duration = performance.now() - t0;

    if (detected) {
      // Verify content is readable after detection
      const readBack = await invoke<string>("read_file", { path: watchFile });
      const contentMatch = readBack === externalContent;

      results.push({
        name: "Watcher detects external edit",
        passed: contentMatch,
        duration,
        detail: `Event kind: ${detected.kind}, content match: ${contentMatch}, detected in ${Math.round(duration)}ms`,
      });
    } else {
      results.push({
        name: "Watcher detects external edit",
        passed: false,
        duration,
        detail: "Timed out after 5s — no file-changed event received",
      });
    }
  }

  return results;
}

export function FileIoSpike() {
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projectDir, setProjectDir] = useState("/tmp/tenon-spike-fileio");

  async function handleRun() {
    setRunning(true);
    setError(null);
    setResults(null);
    try {
      const r = await runTests(projectDir);
      setResults(r);
    } catch (e) {
      setError(String(e));
    } finally {
      setRunning(false);
    }
  }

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
      <h2 style={{ color: "#ccc" }}>Session 0.4 — File I/O Spike</h2>

      <div style={{ marginBottom: 16 }}>
        <label style={{ color: "#888" }}>Project dir: </label>
        <input
          value={projectDir}
          onChange={(e) => setProjectDir(e.target.value)}
          style={{
            background: "#222",
            color: "#eee",
            border: "1px solid #444",
            padding: "4px 8px",
            fontFamily: "monospace",
            width: 400,
          }}
        />
      </div>

      <button
        onClick={handleRun}
        disabled={running}
        style={{
          background: "#2980b9",
          color: "#fff",
          border: "none",
          padding: "8px 20px",
          cursor: running ? "wait" : "pointer",
          fontFamily: "monospace",
          borderRadius: 4,
        }}
      >
        {running ? "Running…" : "Run tests"}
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
                borderLeft: `4px solid ${r.passed ? "#27ae60" : "#c0392b"}`,
                borderRadius: 4,
              }}
            >
              <div>
                {r.passed ? "✓" : "✗"} {r.name}
                <span style={{ color: "#888", marginLeft: 12 }}>
                  {Math.round(r.duration)}ms
                </span>
              </div>
              <div style={{ color: "#888", fontSize: 11, marginTop: 4 }}>
                {r.detail}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
