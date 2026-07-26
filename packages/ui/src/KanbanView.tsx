import { useState } from "react";
import type { FieldDefinition, SchemaDefinition, TenonRecord } from "@tenon/core";
import {
  DndContext,
  DragOverlay,
  useDroppable,
  useDraggable,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";

export interface KanbanRecord {
  record: TenonRecord;
  schema: SchemaDefinition;
}

export interface KanbanColumn {
  value: string | null;
  label: string;
  records: KanbanRecord[];
}

export interface KanbanViewProps {
  columns: KanbanColumn[];
  groupByField: FieldDefinition;
  schemaColor: string;
  onCardMove: (recordId: string, newValue: string | null) => void;
  onCardClick: (recordId: string) => void;
}

function KanbanCard({
  item,
  onClick,
}: {
  item: KanbanRecord;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: item.record.$id,
  });

  const nameField = item.schema.fields.find((f) => f.type === "string");
  const name = nameField
    ? String(item.record[nameField.id] ?? "")
    : item.record.$id.slice(0, 10);

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      style={{ opacity: isDragging ? 0.3 : 1 }}
      className="flex items-center gap-2 rounded bg-neutral-800 px-3 py-2 text-sm text-neutral-200 cursor-grab active:cursor-grabbing hover:bg-neutral-750 border border-neutral-700/50"
    >
      <span
        className="inline-block h-2.5 w-2.5 rounded-sm flex-shrink-0"
        style={{ backgroundColor: item.schema.color }}
      />
      <span className="truncate">{name || "Unnamed"}</span>
    </div>
  );
}

function KanbanCardOverlay({ item }: { item: KanbanRecord }) {
  const nameField = item.schema.fields.find((f) => f.type === "string");
  const name = nameField
    ? String(item.record[nameField.id] ?? "")
    : item.record.$id.slice(0, 10);

  return (
    <div className="flex items-center gap-2 rounded bg-neutral-700 px-3 py-2 text-sm text-neutral-100 shadow-lg border border-neutral-600">
      <span
        className="inline-block h-2.5 w-2.5 rounded-sm flex-shrink-0"
        style={{ backgroundColor: item.schema.color }}
      />
      <span className="truncate">{name || "Unnamed"}</span>
    </div>
  );
}

function Column({
  column,
  schemaColor,
  onCardClick,
}: {
  column: KanbanColumn;
  schemaColor: string;
  onCardClick: (recordId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.value ?? "__null__" });

  return (
    <div
      ref={setNodeRef}
      className={`flex w-64 flex-shrink-0 flex-col rounded-lg border ${
        isOver
          ? "border-neutral-500 bg-neutral-800/80"
          : "border-neutral-800 bg-neutral-900/50"
      }`}
    >
      <div className="flex items-center gap-2 border-b border-neutral-800 px-3 py-2.5">
        <span
          className="inline-block h-2 w-2 rounded-full flex-shrink-0"
          style={{ backgroundColor: column.value === null ? "#6b7280" : schemaColor }}
        />
        <span className="text-xs font-medium text-neutral-300 truncate">
          {column.label}
        </span>
        <span className="ml-auto text-xs text-neutral-600">
          {column.records.length}
        </span>
      </div>
      <div className="flex-1 space-y-1.5 overflow-y-auto p-2">
        {column.records.map((item) => (
          <KanbanCard
            key={item.record.$id}
            item={item}
            onClick={() => onCardClick(item.record.$id)}
          />
        ))}
      </div>
    </div>
  );
}

export function KanbanView({
  columns,
  groupByField,
  schemaColor,
  onCardMove,
  onCardClick,
}: KanbanViewProps) {
  const [activeItem, setActiveItem] = useState<KanbanRecord | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const allRecords = columns.flatMap((c) => c.records);

  function handleDragStart(event: DragStartEvent) {
    const item = allRecords.find((r) => r.record.$id === event.active.id);
    setActiveItem(item ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveItem(null);
    const { active, over } = event;
    if (!over) return;

    const recordId = String(active.id);
    const targetValue = over.id === "__null__" ? null : String(over.id);

    const currentColumn = columns.find((c) =>
      c.records.some((r) => r.record.$id === recordId),
    );
    if (currentColumn && (currentColumn.value ?? "__null__") === (targetValue ?? "__null__")) return;

    onCardMove(recordId, targetValue);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-neutral-800 px-4 py-3">
        <span className="text-xs text-neutral-500">
          Grouped by <span className="text-neutral-400">{groupByField.label}</span>
        </span>
      </div>
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-4">
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="flex h-full gap-3">
            {columns.map((col) => (
              <Column
                key={col.value ?? "__null__"}
                column={col}
                schemaColor={schemaColor}
                onCardClick={onCardClick}
              />
            ))}
          </div>
          <DragOverlay>
            {activeItem ? <KanbanCardOverlay item={activeItem} /> : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
