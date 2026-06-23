import { Globe, Pencil, Trash2 } from "lucide-react";
import type { Entry } from "../../types";
import { CopyButton } from "../shared/CopyButton";

interface EntryCardProps {
  entry: Entry;
  onEdit: (entry: Entry) => void;
  onDelete: (id: string) => void;
  onCopy: (text: string) => Promise<void>;
}

export function EntryCard({ entry, onEdit, onDelete, onCopy }: EntryCardProps) {
  return (
    <div className="card flex items-center gap-4 group hover:shadow-md transition-shadow">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
        <Globe size={18} className="text-gray-500" />
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-sm truncate">{entry.title}</h3>
        <p className="text-xs text-gray-500 truncate">{entry.username}</p>
        {entry.url && (
          <p className="text-xs text-vault-500 truncate">{entry.url}</p>
        )}
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <CopyButton text={entry.username} onCopy={onCopy} />
        <CopyButton text={entry.password} onCopy={onCopy} />
        <button
          onClick={() => onEdit(entry)}
          className="btn-ghost p-1.5 rounded-lg"
          title="Edit"
        >
          <Pencil size={14} />
        </button>
        <button
          onClick={() => onDelete(entry.id)}
          className="btn-ghost p-1.5 rounded-lg text-red-500 hover:text-red-600"
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
