import React from "react";

export function parseInline(text: string, onOpenUrl?: ((url: string) => void) | null): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|\[(.+?)\]\((.+?)\))/g;
  let lastIndex = 0;
  let key = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    if (match[2]) {
      parts.push(<strong key={key++}>{match[2]}</strong>);
    } else if (match[3]) {
      parts.push(<em key={key++}>{match[3]}</em>);
    } else if (match[4]) {
      parts.push(<code key={key++} style={{ background: "#2a2a2a", padding: "0 3px", borderRadius: 2, fontSize: "0.9em" }}>{match[4]}</code>);
    } else if (match[5] && match[6]) {
      const href = match[6];
      const linkText = match[5];
      parts.push(
        <span
          key={key++}
          role="link"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onOpenUrl?.(href);
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          style={{ color: "#60a5fa", textDecoration: "underline", cursor: "pointer" }}
        >{linkText}</span>
      );
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts.length > 0 ? parts : [text];
}

export function renderMarkdown(text: string, onOpenUrl?: ((url: string) => void) | null): React.ReactNode[] {
  return text.split("\n").map((line, i) => {
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1]!.length;
      const sizes = { 1: 13, 2: 11.5, 3: 10.5 } as Record<number, number>;
      return (
        <div key={i} style={{ fontWeight: 700, fontSize: sizes[level], color: "#ddd", marginTop: i > 0 ? 4 : 0, marginBottom: 2 }}>
          {parseInline(headingMatch[2]!, onOpenUrl)}
        </div>
      );
    }

    const checkMatch = line.match(/^[-*]\s\[([ xX])\]\s(.*)$/);
    if (checkMatch) {
      const checked = checkMatch[1] !== " ";
      return (
        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 4 }}>
          <span style={{
            width: 12, height: 12, borderRadius: 2, flexShrink: 0, marginTop: 1,
            border: checked ? "none" : "1.5px solid #666",
            background: checked ? "#3b82f6" : "transparent",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 9, color: "#fff",
          }}>
            {checked ? "✓" : ""}
          </span>
          <span style={{ textDecoration: checked ? "line-through" : "none", color: checked ? "#666" : undefined }}>
            {parseInline(checkMatch[2]!, onOpenUrl)}
          </span>
        </div>
      );
    }

    const bulletMatch = line.match(/^[-*]\s(.+)$/);
    if (bulletMatch) {
      return (
        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 4 }}>
          <span style={{ color: "#666", flexShrink: 0 }}>•</span>
          <span>{parseInline(bulletMatch[1]!, onOpenUrl)}</span>
        </div>
      );
    }

    const numMatch = line.match(/^(\d+)[.)]\s(.+)$/);
    if (numMatch) {
      return (
        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 4 }}>
          <span style={{ color: "#666", flexShrink: 0 }}>{numMatch[1]}.</span>
          <span>{parseInline(numMatch[2]!, onOpenUrl)}</span>
        </div>
      );
    }

    if (line === "") {
      return <div key={i} style={{ minHeight: 6 }} />;
    }

    return <div key={i}>{parseInline(line, onOpenUrl)}</div>;
  });
}
