import { useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { SetupScreen } from "./components/auth/SetupScreen";
import { UnlockScreen } from "./components/auth/UnlockScreen";
import { VaultList } from "./components/vault/VaultList";
import { SettingsPanel } from "./components/settings/SettingsPanel";
import { Modal } from "./components/shared/Modal";
import { Toast, useToast } from "./components/shared/Toast";
import { useAutoLock } from "./hooks/useAutoLock";
import type { EntryInput, VaultState } from "./types";

export default function App() {
  const [state, setState] = useState<VaultState>("uninitialized");
  const [entries, setEntries] = useState<import("./types").Entry[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [autoLockMinutes, setAutoLockMinutes] = useState(5);
  const { showToast, ToastComponent } = useToast();

  useAutoLock({
    timeoutMinutes: autoLockMinutes,
    onLock: useCallback(async () => {
      try {
        await invoke("lock_vault");
        setState("locked");
        showToast("Vault locked due to inactivity", "info");
      } catch {}
    }, []),
    enabled: state === "unlocked" && autoLockMinutes > 0,
  });

  const checkInitialized = useCallback(async () => {
    const initialized = await invoke<boolean>("is_vault_initialized");
    setState(initialized ? "locked" : "uninitialized");
  }, []);

  const handleCreate = useCallback(async (password: string) => {
    await invoke("create_vault", { masterPassword: password });
    setState("unlocked");
    setEntries([]);
    showToast("Vault created successfully", "success");
  }, []);

  const handleUnlock = useCallback(async (password: string) => {
    const result = await invoke<import("./types").Entry[]>("unlock_vault", { masterPassword: password });
    setEntries(result);
    setState("unlocked");
  }, []);

  const handleLock = useCallback(async () => {
    await invoke("lock_vault");
    setState("locked");
    setEntries([]);
  }, []);

  const handleAddEntry = useCallback(async (input: EntryInput) => {
    await invoke<string>("add_entry", { entry: input });
    const updated = await invoke<import("./types").Entry[]>("list_entries");
    setEntries(updated);
    showToast("Entry added", "success");
  }, []);

  const handleUpdateEntry = useCallback(async (id: string, input: EntryInput) => {
    await invoke("update_entry", { id, entry: input });
    const updated = await invoke<import("./types").Entry[]>("list_entries");
    setEntries(updated);
    showToast("Entry updated", "success");
  }, []);

  const handleDeleteEntry = useCallback(async (id: string) => {
    await invoke("delete_entry", { id });
    setEntries((prev) => prev.filter((e) => e.id !== id));
    showToast("Entry deleted", "info");
  }, []);

  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim()) return entries;
    return await invoke<import("./types").Entry[]>("search_entries", { query });
  }, [entries]);

  const handleCopy = useCallback(async (text: string) => {
    await invoke("copy_to_clipboard", { text });
    showToast("Copied to clipboard", "success");
  }, []);

  const handleGeneratePassword = useCallback(async (options?: { passphrase?: boolean }) => {
    return await invoke<string>("generate_password", {
      options: {
        length: 20,
        use_uppercase: true,
        use_lowercase: true,
        use_numbers: true,
        use_symbols: !options?.passphrase,
        passphrase: options?.passphrase || false,
        word_count: 4,
      },
    });
  }, []);

  const handleExport = useCallback(async (format: string) => {
    try {
      const data = await invoke<string>("export_vault", { format });
      const blob = new Blob([data], {
        type: format === "csv" ? "text/csv" : "application/octet-stream",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vault-export.${format === "csv" ? "csv" : "json"}`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Export successful", "success");
    } catch {}
  }, []);

  const handleImport = useCallback(async () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      try {
        const [imported, skipped] = await invoke<[number, number]>("import_csv", {
          data: text,
          overwrite: false,
        });
        const updated = await invoke<import("./types").Entry[]>("list_entries");
        setEntries(updated);
        showToast(`Imported ${imported} entries${skipped > 0 ? `, skipped ${skipped} duplicates` : ""}`, "success");
      } catch (err) {
        showToast(typeof err === "string" ? err : "Import failed", "error");
      }
    };
    input.click();
  }, []);

  const handleSaveSettings = useCallback(async (settings: { theme: string; autoLockMinutes: number; clipboardClearSeconds: number }) => {
    await invoke("update_settings", { settings: JSON.stringify(settings) });
    setAutoLockMinutes(settings.autoLockMinutes);
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    if (settings.theme === "dark" || (settings.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      root.classList.add("dark");
    }
    showToast("Settings saved", "success");
  }, []);

  if (state === "uninitialized") {
    return (
      <>
        <SetupScreen onCreate={handleCreate} />
        {ToastComponent}
      </>
    );
  }

  if (state === "locked") {
    return (
      <>
        <UnlockScreen onUnlock={handleUnlock} />
        {ToastComponent}
      </>
    );
  }

  return (
    <>
      <VaultList
        entries={entries}
        onAdd={handleAddEntry}
        onUpdate={handleUpdateEntry}
        onDelete={handleDeleteEntry}
        onSearch={handleSearch}
        onCopy={handleCopy}
        onGeneratePassword={handleGeneratePassword}
        onLock={handleLock}
        onOpenSettings={() => setShowSettings(true)}
        onImport={handleImport}
        onExport={handleExport}
      />

      <Modal
        open={showSettings}
        onClose={() => setShowSettings(false)}
        title="Settings"
      >
        <SettingsPanel
          onClose={() => setShowSettings(false)}
          onSave={handleSaveSettings}
        />
      </Modal>

      {ToastComponent}
    </>
  );
}
