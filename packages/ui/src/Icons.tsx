import type { CSSProperties } from "react";

interface IconProps {
  size?: number;
  className?: string;
  style?: CSSProperties;
}

function Icon({ size = 24, className, style, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
    >
      {children}
    </svg>
  );
}

export function CanvasIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <circle cx="8" cy="8" r="1" />
      <rect x="13" y="7" width="3" height="3" rx=".5" />
      <circle cx="17" cy="16" r="1" />
      <path d="M7 16h4" />
    </Icon>
  );
}

export function TableIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="4" width="18" height="16" rx="1" />
      <path d="M3 9h18M3 14h18M9 9v11M15 9v11" />
    </Icon>
  );
}

export function KanbanIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="4" width="18" height="16" rx="1" />
      <path d="M9 4v16M15 4v16" />
      <path d="M5 7h2M5 11h2M11 7h2M17 7h2M17 11h2M17 15h2" />
    </Icon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Icon>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function EditIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 20H5v-7L15.5 2.5a2.1 2.1 0 0 1 3 3L8 16" />
      <path d="m13.5 4.5 3 3" />
    </Icon>
  );
}

export function DeleteIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 7h16M10 11v5M14 11v5M6 7l1 13h10l1-13M9 7V4h6v3" />
    </Icon>
  );
}

export function ConvertIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7 7h10l-3-3M17 17H7l3 3" />
      <path d="M17 7a7 7 0 0 1 2 4M7 17a7 7 0 0 1-2-4" />
    </Icon>
  );
}

export function SnapToGridIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="6" cy="6" r=".75" />
      <circle cx="12" cy="6" r=".75" />
      <circle cx="18" cy="6" r=".75" />
      <circle cx="6" cy="12" r=".75" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="18" cy="12" r=".75" />
      <circle cx="6" cy="18" r=".75" />
      <circle cx="12" cy="18" r=".75" />
      <circle cx="18" cy="18" r=".75" />
    </Icon>
  );
}

export function SpaceIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <rect x="6" y="6" width="5" height="4" rx="1" />
      <rect x="13" y="6" width="5" height="4" rx="1" />
      <rect x="6" y="13" width="5" height="5" rx="1" />
      <rect x="13" y="14" width="5" height="4" rx="1" />
    </Icon>
  );
}

export function TextIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 7V4h16v3M9 20h6M12 4v16" />
    </Icon>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" />
    </Icon>
  );
}

export function LinkIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </Icon>
  );
}

export function FolderOpenIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v2H3V7Z" />
      <path d="m3 11 2 8h14l2-8H3Z" />
    </Icon>
  );
}

export function NewDocumentIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z" />
      <path d="M14 3v6h6M12 12v6M9 15h6" />
    </Icon>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m9 5 7 7-7 7" />
    </Icon>
  );
}

export function MoveUpIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m12 5 5 5M12 5l-5 5M12 5v14" />
    </Icon>
  );
}

export function MoveDownIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m12 19 5-5M12 19l-5-5M12 19V5" />
    </Icon>
  );
}

export function TenonWordmark({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="180"
      height="32"
      viewBox="0 0 180 32"
      fill="currentColor"
      aria-label="Tenon"
      role="img"
      className={className}
      style={style}
    >
      {/* T */}
      <path d="M1 3h28v5H18v21h-6V8H1V3Z" />
      {/* E */}
      <path d="M35 3h24v5H41v7h15v5H41v6h18v5H35V3Z" />
      {/* N */}
      <path d="M65 3h6l14 17V3h6v26h-6L71 12v17h-6V3Z" />
      {/* O */}
      <path fillRule="evenodd" d="M99 3h18l5 5v16l-5 5H99l-5-5V8l5-5Zm2.5 5L100 9.5v13l1.5 1.5h13l1.5-1.5v-13L114.5 8h-13Z" />
      {/* N */}
      <path d="M128 3h6l14 17V3h6v26h-6L134 12v17h-6V3Z" />
    </svg>
  );
}

export function PageIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z" />
      <path d="M14 3v6h6M8 13h8M8 17h5" />
    </Icon>
  );
}

export function AllRecordsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </Icon>
  );
}

const VIEW_TYPE_ICON_MAP = {
  canvas: CanvasIcon,
  table: TableIcon,
  kanban: KanbanIcon,
  "all-records": AllRecordsIcon,
} as const;

export function ViewTypeIcon({ viewType, ...props }: IconProps & { viewType: "canvas" | "table" | "kanban" | "all-records" }) {
  const IconComponent = VIEW_TYPE_ICON_MAP[viewType];
  return <IconComponent {...props} />;
}

export function SettingsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </Icon>
  );
}

export function UndoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 7 4 12l5 5" />
      <path d="M4 12h10a6 6 0 0 1 6 6" />
    </Icon>
  );
}

export function RedoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m15 7 5 5-5 5" />
      <path d="M20 12H10a6 6 0 0 0-6 6" />
    </Icon>
  );
}

export function GroupIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4" y="7" width="13" height="13" rx="1" />
      <rect x="7" y="4" width="13" height="13" rx="1" />
    </Icon>
  );
}

export function UngroupIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 5H5v4M15 5h4v4M5 15v4h4M19 15v4h-4" />
      <rect x="8" y="8" width="8" height="8" rx="1" />
    </Icon>
  );
}

export function DuplicateIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="8" y="8" width="12" height="12" rx="1" />
      <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
    </Icon>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 5h6M9 5a2 2 0 1 0 4 0M7 7H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-2" />
      <rect x="8" y="3" width="8" height="4" rx="1" />
    </Icon>
  );
}

export function PasteIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 5h6M9 5a2 2 0 1 0 4 0M7 7H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-2" />
      <rect x="8" y="3" width="8" height="4" rx="1" />
      <path d="M9 12h6M9 16h4" />
    </Icon>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="11" cy="11" r="6" />
      <path d="m16 16 4 4" />
    </Icon>
  );
}

export function KeyboardIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M7 10h.01M10 10h.01M13 10h.01M16 10h.01M7 14h7M17 14h.01" />
    </Icon>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2" />
    </Icon>
  );
}

export function UnlockIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 7.5-2M12 14v2" />
    </Icon>
  );
}

export function FitViewIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5" />
      <path d="M8 8h8v8H8z" />
    </Icon>
  );
}

export function ZoomInIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="10.5" cy="10.5" r="5.5" />
      <path d="M10.5 8v5M8 10.5h5M15 15l4 4" />
    </Icon>
  );
}

export function ZoomOutIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="10.5" cy="10.5" r="5.5" />
      <path d="M8 10.5h5M15 15l4 4" />
    </Icon>
  );
}
