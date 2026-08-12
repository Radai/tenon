import { useCallback, useEffect, useRef, useState } from "react";
import { PAGE_SCHEMA_ID } from "@tenon/core";
import { MarkdownToolbar } from "./MarkdownToolbar";
import { PageIcon, DeleteIcon } from "./Icons";
import { useProject } from "./ProjectContext";
import { ConfirmDialog } from "./ConfirmDialog";

interface DocumentViewProps {
  recordId: string;
}

export function DocumentView({ recordId }: DocumentViewProps) {
  const { state, updatePageTabTitle, closeTab, reloadProject } = useProject();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [titleFocused, setTitleFocused] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const titleRef = useRef(title);
  titleRef.current = title;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const s = stateRef.current;
      if (!s) return;
      try {
        const record = await s.project.getRecord(PAGE_SCHEMA_ID, recordId);
        if (cancelled) return;
        setTitle((record.name as string) || "");
        setBody(typeof record.body === "string" ? record.body : "");
        setCreatedAt(record.$createdAt);
        setUpdatedAt(record.$updatedAt);
        setLoaded(true);
      } catch {
        if (!cancelled) setLoaded(true);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [recordId]);

  const saveBody = useCallback(async (newBody: string) => {
    const s = stateRef.current;
    if (!s) return;
    try {
      const updated = await s.project.updateRecord(PAGE_SCHEMA_ID, recordId, {
        name: titleRef.current,
        body: newBody || null,
      });
      setUpdatedAt(updated.$updatedAt);
    } catch { /* ignore save errors */ }
  }, [recordId]);

  const handleBodyChange = useCallback((newBody: string) => {
    setBody(newBody);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveBody(newBody), 500);
  }, [saveBody]);

  const handleTitleBlur = useCallback(async () => {
    const s = stateRef.current;
    if (!s) return;
    const finalTitle = titleRef.current.trim() || "Untitled";
    try {
      const updated = await s.project.updateRecord(PAGE_SCHEMA_ID, recordId, {
        name: finalTitle,
      });
      setUpdatedAt(updated.$updatedAt);
      updatePageTabTitle(recordId, finalTitle);
      await reloadProject();
    } catch { /* ignore */ }
  }, [recordId, updatePageTabTitle, reloadProject]);

  const handleTitleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      (e.target as HTMLInputElement).blur();
    }
  }, []);

  const confirmDelete = useCallback(async () => {
    setShowDeleteConfirm(false);
    const s = stateRef.current;
    if (!s) return;
    try {
      await s.project.deleteRecord(PAGE_SCHEMA_ID, recordId);
      closeTab(`page:${recordId}`);
      await reloadProject();
    } catch { /* ignore */ }
  }, [recordId, closeTab, reloadProject]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  if (!loaded) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#666" }}>
        Loading...
      </div>
    );
  }

  const formatDate = (iso: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
      + " " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", maxWidth: 720, margin: "0 auto", padding: "32px 24px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
        <PageIcon size={22} style={{ color: "#60a5fa", flexShrink: 0 }} />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setTitleFocused(true)}
          onBlur={() => { setTitleFocused(false); handleTitleBlur(); }}
          onKeyDown={handleTitleKeyDown}
          placeholder="Untitled"
          style={{
            flex: 1,
            fontSize: 24,
            fontWeight: 700,
            background: "transparent",
            border: "none",
            borderBottom: titleFocused ? "1px solid #60a5fa" : "1px solid transparent",
            borderRadius: 0,
            outline: "none",
            color: "#ddd",
            padding: "2px 0",
            cursor: "text",
            transition: "border-color 0.15s",
          }}
          onMouseEnter={(e) => { if (!titleFocused) e.currentTarget.style.borderBottom = "1px solid #444"; }}
          onMouseLeave={(e) => { if (!titleFocused) e.currentTarget.style.borderBottom = "1px solid transparent"; }}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingLeft: 32 }}>
        <div style={{ fontSize: 11, color: "#555" }}>
          {createdAt && <>Created {formatDate(createdAt)}</>}
          {updatedAt && createdAt && <> &middot; </>}
          {updatedAt && <>Updated {formatDate(updatedAt)}</>}
        </div>
        <button
          onClick={() => setShowDeleteConfirm(true)}
          title="Delete page"
          style={{
            background: "transparent",
            border: "none",
            color: "#555",
            cursor: "pointer",
            padding: 4,
            borderRadius: 4,
            display: "flex",
            alignItems: "center",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "#ef4444"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "#555"; }}
        >
          <DeleteIcon size={14} />
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
        <MarkdownToolbar
          value={body}
          onChange={handleBodyChange}
          placeholder="Start writing..."
          style={{ flex: 1 }}
        />
      </div>

      {showDeleteConfirm && (
        <ConfirmDialog
          title="Delete Page"
          message={`Delete "${title.trim() || "Untitled"}"? This cannot be undone.`}
          onConfirm={confirmDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
