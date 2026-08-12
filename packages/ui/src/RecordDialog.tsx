import type { SchemaDefinition, TenonRecord } from "@tenon/core";
import { RecordForm } from "./RecordForm";

interface RecordDialogProps {
  schema: SchemaDefinition;
  record?: TenonRecord;
  onSave: (data: Record<string, unknown>) => Promise<void>;
  onClose: () => void;
}

export function RecordDialog({
  schema,
  record,
  onSave,
  onClose,
}: RecordDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div
        className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-lg border border-neutral-800 bg-neutral-900 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <RecordForm
          schema={schema}
          record={record}
          onSave={onSave}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}
