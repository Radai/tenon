import { useRef, useState } from "react";
import { renderMarkdown } from "./renderMarkdown";

interface MarkdownToolbarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  autoFocus?: boolean;
  style?: React.CSSProperties;
  onBlur?: () => void;
}

type WrapAction = { type: "wrap"; prefix: string; suffix: string };
type LineAction = { type: "line"; prefix: string };
type BlockAction = { type: "block"; prefix: string; suffix: string };
type Action = WrapAction | LineAction | BlockAction;

const BUTTONS: { label: string; title: string; action: Action }[] = [
  { label: "B", title: "Bold", action: { type: "wrap", prefix: "**", suffix: "**" } },
  { label: "I", title: "Italic", action: { type: "wrap", prefix: "*", suffix: "*" } },
  { label: "</>", title: "Inline code", action: { type: "wrap", prefix: "`", suffix: "`" } },
  { label: "🔗", title: "Link", action: { type: "wrap", prefix: "[", suffix: "](url)" } },
  { label: "•", title: "Bullet list", action: { type: "line", prefix: "- " } },
  { label: "1.", title: "Numbered list", action: { type: "line", prefix: "1. " } },
  { label: "```", title: "Code block", action: { type: "block", prefix: "```\n", suffix: "\n```" } },
];

function applyAction(
  textarea: HTMLTextAreaElement,
  value: string,
  action: Action,
): { newValue: string; cursorPos: number } {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = value.slice(start, end);

  if (action.type === "wrap") {
    const wrapped = action.prefix + (selected || "text") + action.suffix;
    const newValue = value.slice(0, start) + wrapped + value.slice(end);
    const cursorPos = selected
      ? start + wrapped.length
      : start + action.prefix.length + 4;
    return { newValue, cursorPos };
  }

  if (action.type === "line") {
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const newValue = value.slice(0, lineStart) + action.prefix + value.slice(lineStart);
    return { newValue, cursorPos: start + action.prefix.length };
  }

  // block
  const wrapped = action.prefix + (selected || "") + action.suffix;
  const newValue = value.slice(0, start) + wrapped + value.slice(end);
  const cursorPos = start + action.prefix.length + (selected ? selected.length : 0);
  return { newValue, cursorPos };
}

export function MarkdownToolbar({
  value,
  onChange,
  placeholder,
  rows = 4,
  autoFocus,
  style,
  onBlur,
}: MarkdownToolbarProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);

  function handleButton(action: Action) {
    const ta = textareaRef.current;
    if (!ta) return;
    const { newValue, cursorPos } = applyAction(ta, value, action);
    onChange(newValue);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(cursorPos, cursorPos);
    });
  }

  return (
    <div style={style}>
      <div style={{
        display: "flex",
        gap: 2,
        padding: "4px 4px",
        background: "#1a1a1a",
        borderRadius: "4px 4px 0 0",
        border: "1px solid #444",
        borderBottom: "none",
        flexWrap: "wrap",
        alignItems: "center",
      }}>
        {BUTTONS.map((btn) => (
          <button
            key={btn.title}
            title={btn.title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleButton(btn.action)}
            style={{
              background: "transparent",
              border: "1px solid transparent",
              color: "#aaa",
              fontSize: 11,
              fontWeight: btn.label === "B" ? 700 : btn.label === "I" ? 400 : 400,
              fontStyle: btn.label === "I" ? "italic" : undefined,
              fontFamily: btn.label === "</>" || btn.label === "```" ? "monospace" : undefined,
              padding: "2px 6px",
              borderRadius: 3,
              cursor: "pointer",
              lineHeight: "18px",
            }}
          >{btn.label}</button>
        ))}
        <div style={{ flex: 1 }} />
        <button
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setPreview(!preview)}
          title={preview ? "Edit" : "Preview"}
          style={{
            background: preview ? "#374151" : "transparent",
            border: preview ? "1px solid #6b7280" : "1px solid transparent",
            color: preview ? "#ddd" : "#888",
            fontSize: 10,
            padding: "2px 8px",
            borderRadius: 3,
            cursor: "pointer",
          }}
        >
          {preview ? "Edit" : "Preview"}
        </button>
      </div>
      {preview ? (
        <div style={{
          background: "#1e1e1e",
          border: "1px solid #444",
          borderRadius: "0 0 4px 4px",
          padding: "6px 8px",
          minHeight: rows * 20,
          fontSize: 12,
          color: "#ccc",
          lineHeight: 1.5,
          overflow: "auto",
        }}>
          {value ? renderMarkdown(value) : (
            <span style={{ color: "#555" }}>{placeholder ?? "Nothing to preview"}</span>
          )}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          rows={rows}
          autoFocus={autoFocus}
          style={{
            width: "100%",
            background: "#1e1e1e",
            border: "1px solid #444",
            borderRadius: "0 0 4px 4px",
            padding: "6px 8px",
            color: "#eee",
            fontSize: 12,
            outline: "none",
            resize: "vertical",
            fontFamily: "inherit",
            lineHeight: 1.5,
            boxSizing: "border-box",
          }}
        />
      )}
    </div>
  );
}
