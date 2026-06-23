import { useState, useCallback, useEffect } from "react";
import { Plus, LogOut, Download, Upload, Settings } from "lucide-react";
import type { Entry, EntryInput } from "../../types";
import { Button } from "../shared/Button";
import { Modal } from "../shared/Modal";
import { SearchBar } from "./SearchBar";
import { EntryCard } from "./EntryCard";
import { EntryForm } from "./EntryForm";
import { PasswordGenerator } from "../generator/PasswordGenerator";

interface VaultListProps {
  entries: Entry[];
  onAdd: (input: EntryInput) => Promise<void>;
  onUpdate: (id: string, input: EntryInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onSearch: (query: string) => Promise<Entry[]>;
  onCopy: (text: string) => Promise<void>;
  onGeneratePassword: (options?: { passphrase?: boolean }) => Promise<string>;
  onLock: () => Promise<void>;
  onOpenSettings: () => void;
  onImport: () => void;
  onExport: (format: string) => Promise<void>;
}

export function VaultList({
  entries,
  onAdd,
  onUpdate,
  onDelete,
  onSearch,
  onCopy,
  onGeneratePassword,
  onLock,
  onOpenSettings,
  onImport,
  onExport,
}: VaultListProps) {
  const [filteredEntries, setFilteredEntries] = useState<Entry[]>(entries);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    setFilteredEntries(entries);
  }, [entries]);
  const [editEntry, setEditEntry] = useState<Entry | null>(null);
  const [showGenerator, setShowGenerator] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const handleSearch = useCallback(
    async (query: string) => {
      if (!query) {
        setFilteredEntries(entries);
        return;
      }
      const results = await onSearch(query);
      setFilteredEntries(results);
    },
    [entries, onSearch]
  );

  const handleSave = async (input: EntryInput) => {
    if (editEntry) {
      await onUpdate(editEntry.id, input);
      setEditEntry(null);
    } else {
      await onAdd(input);
      setShowAddModal(false);
    }
  };

  const handleDelete = async () => {
    if (showDeleteConfirm) {
      await onDelete(showDeleteConfirm);
      setShowDeleteConfirm(null);
    }
  };

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
        <h1 className="text-lg font-semibold">Vault</h1>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setShowGenerator(true)} title="Generate Password">
            Generate
          </Button>
          <Button variant="ghost" size="sm" onClick={onImport} title="Import CSV">
            <Upload size={16} />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onExport("csv")} title="Export CSV">
            <Download size={16} />
          </Button>
          <Button variant="ghost" size="sm" onClick={onOpenSettings} title="Settings">
            <Settings size={16} />
          </Button>
          <Button variant="ghost" size="sm" onClick={onLock} title="Lock Vault">
            <LogOut size={16} />
          </Button>
        </div>
      </header>

      <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <SearchBar onSearch={handleSearch} />
          </div>
          <Button onClick={() => setShowAddModal(true)}>
            <Plus size={16} />
            Add Entry
          </Button>
        </div>
      </div>

      <main className="flex-1 overflow-y-auto p-4 space-y-2">
        {filteredEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
            <p className="text-lg font-medium">No entries found</p>
            <p className="text-sm mt-1">
              {entries.length === 0
                ? "Add your first password entry to get started"
                : "Try a different search term"}
            </p>
            {entries.length === 0 && (
              <Button
                variant="secondary"
                className="mt-4"
                onClick={() => setShowAddModal(true)}
              >
                <Plus size={16} />
                Add Entry
              </Button>
            )}
          </div>
        ) : (
          filteredEntries.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              onEdit={setEditEntry}
              onDelete={setShowDeleteConfirm}
              onCopy={onCopy}
            />
          ))
        )}
      </main>

      {/* Add Modal */}
      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Entry"
      >
        <EntryForm
          onSave={handleSave}
          onCancel={() => setShowAddModal(false)}
          onGeneratePassword={async () => {
            const pwd = await onGeneratePassword();
            return pwd;
          }}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={!!editEntry}
        onClose={() => setEditEntry(null)}
        title="Edit Entry"
      >
        {editEntry && (
          <EntryForm
            entry={editEntry}
            onSave={handleSave}
            onCancel={() => setEditEntry(null)}
            onGeneratePassword={async () => {
              const pwd = await onGeneratePassword();
              return pwd;
            }}
          />
        )}
      </Modal>

      {/* Password Generator Modal */}
      <Modal
        open={showGenerator}
        onClose={() => setShowGenerator(false)}
        title="Password Generator"
      >
        <PasswordGenerator
          onGenerate={onGeneratePassword}
          onCopy={onCopy}
          onClose={() => setShowGenerator(false)}
        />
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        open={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Delete Entry"
      >
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Are you sure you want to delete this entry? This action cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setShowDeleteConfirm(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
