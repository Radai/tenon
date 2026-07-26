import { useEffect, useRef, useState } from "react";
import type { SchemaDefinition, FieldDefinition, ViewFile } from "@tenon/core";
import { ViewTypeIcon, CloseIcon, PlusIcon, PageIcon } from "@tenon/ui";
import { useProject, type TabItem } from "../context/ProjectContext";

type NewViewStep =
  | null
  | "type"
  | { step: "schema"; viewType: "table" | "kanban" }
  | { step: "field"; viewType: "kanban"; schema: SchemaDefinition }
  | { step: "pick"; views: ViewFile[] };

function getEligibleFields(schema: SchemaDefinition): FieldDefinition[] {
  return schema.fields.filter((f) => f.type === "enum" || f.type === "reference");
}

const dropdownStyle: React.CSSProperties = {
  position: "absolute",
  top: "100%",
  left: 0,
  marginTop: 2,
  background: "#1e1e1e",
  border: "1px solid #444",
  borderRadius: 6,
  padding: "4px 0",
  minWidth: 180,
  boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
  zIndex: 100,
};

const dropItemStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  width: "100%",
  padding: "6px 12px",
  background: "transparent",
  border: "none",
  color: "#ccc",
  fontSize: 12,
  cursor: "pointer",
  textAlign: "left",
};

const sectionLabelStyle: React.CSSProperties = {
  padding: "4px 12px",
  fontSize: 10,
  color: "#666",
  textTransform: "uppercase",
  letterSpacing: 1,
};

const dividerStyle: React.CSSProperties = {
  height: 1,
  background: "#333",
  margin: "4px 0",
};

export function TabBar() {
  const { state, openTabs, activeTab, openTab, openPageTab, closeTab, reloadProject } = useProject();
  const [newViewStep, setNewViewStep] = useState<NewViewStep>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!newViewStep) return;
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as HTMLElement)) {
        setNewViewStep(null);
      }
    }
    document.addEventListener("mousedown", handleClick, true);
    return () => document.removeEventListener("mousedown", handleClick, true);
  }, [newViewStep]);

  async function handleCreateCanvas() {
    if (!state) return;
    const view = await state.project.createView("New Canvas", "canvas");
    await reloadProject();
    openTab(view);
    setNewViewStep(null);
  }

  async function handleCreateTable(schema: SchemaDefinition) {
    if (!state) return;
    const name = `${schema.pluralLabel} Table`;
    const view = await state.project.createView(name, "table", schema.id);
    await reloadProject();
    openTab(view);
    setNewViewStep(null);
  }

  async function handleCreateKanban(schema: SchemaDefinition, field: FieldDefinition) {
    if (!state) return;
    const name = `${schema.pluralLabel} by ${field.label}`;
    const view = await state.project.createView(name, "kanban", schema.id, field.id);
    await reloadProject();
    openTab(view);
    setNewViewStep(null);
  }

  function handlePlusClick() {
    if (newViewStep) {
      setNewViewStep(null);
    } else {
      const unopened = state?.views.filter((v) => !v.spaceId && !openTabs.some((t) => t.id === v.$id)) ?? [];
      if (unopened.length > 0) {
        setNewViewStep({ step: "pick", views: unopened });
      } else {
        setNewViewStep("type");
      }
    }
  }

  function handleTabClick(tab: TabItem) {
    if (tab.kind === "view") {
      openTab(tab.view);
    } else {
      openPageTab(tab.recordId, tab.title);
    }
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "stretch",
        background: "#0a0a0a",
        borderBottom: "1px solid #1a1a1a",
        height: 34,
        flexShrink: 0,
        overflow: "visible",
      }}
    >
      {openTabs.map((tab) => {
        const isActive = activeTab?.id === tab.id;
        const label = tab.kind === "view" ? tab.view.name : tab.title;
        return (
          <div
            key={tab.id}
            onClick={() => handleTabClick(tab)}
            onMouseDown={(e) => {
              if (e.button === 1) {
                e.preventDefault();
                closeTab(tab.id);
              }
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "0 12px",
              fontSize: 12,
              cursor: "pointer",
              color: isActive ? "#ddd" : "#777",
              background: isActive ? "#1e1e1e" : "transparent",
              borderRight: "1px solid #1a1a1a",
              borderBottom: isActive ? "1px solid #1e1e1e" : "1px solid transparent",
              marginBottom: -1,
              userSelect: "none",
              maxWidth: 180,
              minWidth: 0,
            }}
          >
            <span style={{ flexShrink: 0, display: "flex", alignItems: "center" }}>
              {tab.kind === "view" ? (
                <ViewTypeIcon viewType={tab.view.viewType} size={12} />
              ) : (
                <PageIcon size={12} />
              )}
            </span>
            <span
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                flex: 1,
              }}
            >
              {label}
            </span>
            {openTabs.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                style={{
                  background: "none",
                  border: "none",
                  color: isActive ? "#888" : "#555",
                  cursor: "pointer",
                  padding: 0,
                  display: "flex",
                  alignItems: "center",
                  flexShrink: 0,
                }}
              >
                <CloseIcon size={10} />
              </button>
            )}
          </div>
        );
      })}

      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <button
          onClick={handlePlusClick}
          style={{
            background: "none",
            border: "none",
            color: "#666",
            cursor: "pointer",
            padding: "0 8px",
            display: "flex",
            alignItems: "center",
            height: "100%",
          }}
          title="Open or create view"
        >
          <PlusIcon size={14} />
        </button>

        {newViewStep && (
          <div ref={dropdownRef} style={dropdownStyle}>
            {newViewStep === "type" && (
              <>
                <div style={sectionLabelStyle}>New view</div>
                <button
                  style={dropItemStyle}
                  onClick={handleCreateCanvas}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  <ViewTypeIcon viewType="canvas" size={12} /> Canvas
                </button>
                <button
                  style={dropItemStyle}
                  onClick={() => {
                    if (!state || state.schemas.length === 0) {
                      alert("Create a type first");
                      setNewViewStep(null);
                      return;
                    }
                    setNewViewStep({ step: "schema", viewType: "table" });
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  <ViewTypeIcon viewType="table" size={12} /> Table
                </button>
              </>
            )}

            {typeof newViewStep === "object" && newViewStep.step === "pick" && (
              <>
                <div style={sectionLabelStyle}>Open view</div>
                {newViewStep.views.map((v) => (
                  <button
                    key={v.$id}
                    style={dropItemStyle}
                    onClick={() => { openTab(v); setNewViewStep(null); }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                  >
                    <ViewTypeIcon viewType={v.viewType} size={12} /> {v.name}
                  </button>
                ))}
                <div style={dividerStyle} />
                <div style={sectionLabelStyle}>New view</div>
                <button
                  style={dropItemStyle}
                  onClick={handleCreateCanvas}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  <ViewTypeIcon viewType="canvas" size={12} /> New Canvas
                </button>
                <button
                  style={dropItemStyle}
                  onClick={() => {
                    if (!state || state.schemas.length === 0) {
                      alert("Create a type first");
                      setNewViewStep(null);
                      return;
                    }
                    setNewViewStep({ step: "schema", viewType: "table" });
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  <ViewTypeIcon viewType="table" size={12} /> New Table
                </button>
              </>
            )}

            {typeof newViewStep === "object" && newViewStep.step === "schema" && state && (
              <>
                <div style={sectionLabelStyle}>Pick type</div>
                {state.schemas.map((s) => (
                  <button
                    key={s.id}
                    style={dropItemStyle}
                    onClick={() => {
                      if (newViewStep.viewType === "table") {
                        handleCreateTable(s);
                      } else {
                        const eligible = getEligibleFields(s);
                        if (eligible.length === 0) {
                          alert(`${s.label} has no enum or reference fields.`);
                          setNewViewStep(null);
                          return;
                        }
                        setNewViewStep({ step: "field", viewType: "kanban", schema: s });
                      }
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                  >
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                    {s.pluralLabel}
                  </button>
                ))}
              </>
            )}

            {typeof newViewStep === "object" && newViewStep.step === "field" && (
              <>
                <div style={sectionLabelStyle}>Group by</div>
                {getEligibleFields(newViewStep.schema).map((f) => (
                  <button
                    key={f.id}
                    style={dropItemStyle}
                    onClick={() => handleCreateKanban(newViewStep.schema, f)}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "#333"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                  >
                    <span style={{ color: "#888" }}>{f.type === "enum" ? "◇" : "→"}</span>
                    {f.label}
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
