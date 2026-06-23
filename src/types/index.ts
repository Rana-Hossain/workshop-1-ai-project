export interface Entry {
  id: string;
  title: string;
  username: string;
  password: string;
  url?: string;
  notes?: string;
  created_at: number;
  updated_at: number;
}

export interface EntryInput {
  title: string;
  username: string;
  password: string;
  url?: string;
  notes?: string;
}

export interface PasswordOptions {
  length: number;
  use_uppercase: boolean;
  use_lowercase: boolean;
  use_numbers: boolean;
  use_symbols: boolean;
  passphrase: boolean;
  word_count: number;
}

export interface AppSettings {
  theme: "light" | "dark" | "system";
  autoLockMinutes: number;
  clipboardClearSeconds: number;
  generatorDefaults: PasswordOptions;
}

export type VaultState = "uninitialized" | "locked" | "unlocked";
