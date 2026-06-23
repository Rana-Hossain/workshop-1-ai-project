import { useState, useCallback, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Entry, EntryInput, VaultState } from "../types";

export function useVault() {
  const [state, setState] = useState<VaultState>("uninitialized");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    invoke<boolean>("is_vault_initialized")
      .then((initialized) => setState(initialized ? "locked" : "uninitialized"))
      .catch(() => setState("uninitialized"));
  }, []);

  const createVault = useCallback(async (masterPassword: string) => {
    setError(null);
    try {
      await invoke("create_vault", { masterPassword });
      setState("unlocked");
      setEntries([]);
    } catch (e) {
      setError(typeof e === "string" ? e : "Failed to create vault");
      throw e;
    }
  }, []);

  const unlockVault = useCallback(async (masterPassword: string) => {
    setError(null);
    try {
      const result = await invoke<Entry[]>("unlock_vault", { masterPassword });
      setEntries(result);
      setState("unlocked");
    } catch (e) {
      setError(typeof e === "string" ? e : "Failed to unlock vault");
      throw e;
    }
  }, []);

  const lockVault = useCallback(async () => {
    await invoke("lock_vault");
    setState("locked");
    setEntries([]);
  }, []);

  const addEntry = useCallback(async (entry: EntryInput) => {
    setError(null);
    try {
      await invoke<string>("add_entry", { entry });
      const updated = await invoke<Entry[]>("list_entries");
      setEntries(updated);
    } catch (e) {
      setError(typeof e === "string" ? e : "Failed to add entry");
      throw e;
    }
  }, []);

  const updateEntry = useCallback(async (id: string, entry: EntryInput) => {
    setError(null);
    try {
      await invoke("update_entry", { id, entry });
      const updated = await invoke<Entry[]>("list_entries");
      setEntries(updated);
    } catch (e) {
      setError(typeof e === "string" ? e : "Failed to update entry");
      throw e;
    }
  }, []);

  const deleteEntry = useCallback(async (id: string) => {
    setError(null);
    try {
      await invoke("delete_entry", { id });
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch (e) {
      setError(typeof e === "string" ? e : "Failed to delete entry");
      throw e;
    }
  }, []);

  const searchEntries = useCallback(async (query: string): Promise<Entry[]> => {
    if (!query.trim()) return entries;
    try {
      return await invoke<Entry[]>("search_entries", { query });
    } catch {
      return entries.filter(
        (e) =>
          e.title.toLowerCase().includes(query.toLowerCase()) ||
          e.username.toLowerCase().includes(query.toLowerCase()) ||
          (e.url || "").toLowerCase().includes(query.toLowerCase())
      );
    }
  }, [entries]);

  const generatePassword = useCallback(async (options: {
    length?: number;
    use_uppercase?: boolean;
    use_lowercase?: boolean;
    use_numbers?: boolean;
    use_symbols?: boolean;
    passphrase?: boolean;
    word_count?: number;
  }) => {
    return await invoke<string>("generate_password", { options });
  }, []);

  const copyToClipboard = useCallback(async (text: string) => {
    await invoke("copy_to_clipboard", { text });
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    state,
    entries,
    error,
    createVault,
    unlockVault,
    lockVault,
    addEntry,
    updateEntry,
    deleteEntry,
    searchEntries,
    generatePassword,
    copyToClipboard,
    clearError,
  };
}
