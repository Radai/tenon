import { useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from "@tanstack/react-table";
import type { SchemaDefinition, TenonRecord } from "@tenon/core";
import { CellRenderer } from "./CellRenderer";

interface RecordTableProps {
  schema: SchemaDefinition;
  records: TenonRecord[];
  onEdit: (record: TenonRecord) => void;
  onDelete: (record: TenonRecord) => void;
}

const columnHelper = createColumnHelper<TenonRecord>();

export function RecordTable({
  schema,
  records,
  onEdit,
  onDelete,
}: RecordTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const columns = useMemo(() => {
    const cols = [
      columnHelper.display({
        id: "_actions",
        header: "",
        size: 60,
        cell: ({ row }) => {
          const record = row.original;
          const isConfirming = confirmDelete === record.$id;
          return (
            <div className="flex gap-1">
              <button
                onClick={() => onEdit(record)}
                className="text-xs text-neutral-500 hover:text-neutral-200"
                title="Edit"
              >
                ✎
              </button>
              {isConfirming ? (
                <>
                  <button
                    onClick={() => {
                      onDelete(record);
                      setConfirmDelete(null);
                    }}
                    className="text-xs text-red-400 hover:text-red-300"
                  >
                    Yes
                  </button>
                  <button
                    onClick={() => setConfirmDelete(null)}
                    className="text-xs text-neutral-500"
                  >
                    No
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setConfirmDelete(record.$id)}
                  className="text-xs text-neutral-500 hover:text-red-400"
                  title="Delete"
                >
                  ×
                </button>
              )}
            </div>
          );
        },
      }),
      ...schema.fields.map((field) =>
        columnHelper.accessor((row) => row[field.id], {
          id: field.id,
          header: field.label,
          size: columnSize(field.type),
          cell: ({ getValue }) => (
            <CellRenderer value={getValue()} fieldType={field.type} />
          ),
        }),
      ),
      columnHelper.accessor("$id", {
        header: "ID",
        size: 100,
        cell: ({ getValue }) => (
          <span className="font-mono text-xs text-neutral-600">
            {(getValue() as string).slice(-8)}
          </span>
        ),
      }),
    ];
    return cols;
  }, [schema.fields, confirmDelete, onEdit, onDelete]);

  const table = useReactTable({
    data: records,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <table className="w-full text-sm">
      <thead className="sticky top-0 bg-neutral-900">
        {table.getHeaderGroups().map((headerGroup) => (
          <tr key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <th
                key={header.id}
                className="border-b border-neutral-800 px-3 py-2 text-left text-xs font-medium text-neutral-400"
                style={{ width: header.getSize() }}
                onClick={header.column.getToggleSortingHandler()}
                role={header.column.getCanSort() ? "button" : undefined}
              >
                <span className="flex items-center gap-1">
                  {flexRender(
                    header.column.columnDef.header,
                    header.getContext(),
                  )}
                  {{
                    asc: " ↑",
                    desc: " ↓",
                  }[header.column.getIsSorted() as string] ?? ""}
                </span>
              </th>
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row) => (
          <tr
            key={row.id}
            className="border-b border-neutral-800/50 hover:bg-neutral-800/30"
            onDoubleClick={() => onEdit(row.original)}
          >
            {row.getVisibleCells().map((cell) => (
              <td key={cell.id} className="px-3 py-1.5">
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function columnSize(type: string): number {
  switch (type) {
    case "boolean":
      return 80;
    case "number":
      return 100;
    case "date":
      return 120;
    case "enum":
      return 120;
    case "tags":
      return 180;
    case "reference":
      return 140;
    case "rich-text":
      return 250;
    default:
      return 180;
  }
}
