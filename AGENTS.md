# AGENTS.md

This file provides guidance to AI agents when working with code in this repository.

## Project Overview

Vault is a local-first desktop password manager built with Tauri. It stores credentials in a single encrypted file on the user's machine. All cryptographic operations (Argon2id key derivation, AES-256-GCM encryption) happen in the Rust backend — the React/TypeScript frontend never touches secrets. The UI is designed to be clean and minimalist using Tailwind CSS.

## Tech Stack

| Technology | Purpose |
|------------|---------|
| Rust (Tauri 2.x) | Desktop app framework, backend commands, all crypto |
| React 18 + TypeScript 5.x | Frontend UI |
| Tailwind CSS 3.x | Utility-first styling |
| Vite | Frontend bundler |
| argon2 crate (Rust) | Argon2id key derivation |
| aes-gcm crate (Rust) | AES-256-GCM symmetric encryption |
| serde / serde_json (Rust) | Entry serialisation |
| arboard (Rust) | Clipboard access |
| lucide-react | Icon set |
| vitest | Frontend unit tests |

## Commands

```bash
# Development (start Tauri dev server with HMR)
cargo tauri dev

# Build for production
cargo tauri build

# Run Rust tests only
cargo test -p vault-core

# Run all Rust tests
cargo test

# Run frontend tests
npx vitest run

# Lint Rust code
cargo clippy

# Format Rust code
cargo fmt
```

## Project Structure

```
vault/
├── src-tauri/                    # Rust backend
│   ├── src/
│   │   ├── main.rs               # Tauri entry, command registration
│   │   ├── commands.rs           # All Tauri IPC command handlers
│   │   └── state.rs              # App state (locked/unlocked)
│   ├── vault-core/               # Crypto + vault logic crate
│   │   ├── Cargo.toml
│   │   └── src/
│   │       ├── lib.rs
│   │       ├── crypto.rs         # Argon2id, AES-256-GCM
│   │       ├── vault.rs          # Vault struct, encrypt/decrypt
│   │       ├── entry.rs          # Entry struct, validation
│   │       ├── storage.rs        # File I/O, JSON serde
│   │       └── generator.rs      # Password generation
│   ├── Cargo.toml
│   └── tauri.conf.json
├── src/                           # Frontend (React + TS)
│   ├── main.tsx
│   ├── App.tsx                    # Root, auth gating
│   ├── components/
│   │   ├── auth/
│   │   │   ├── SetupScreen.tsx
│   │   │   └── UnlockScreen.tsx
│   │   ├── vault/
│   │   │   ├── VaultList.tsx
│   │   │   ├── EntryCard.tsx
│   │   │   ├── EntryForm.tsx
│   │   │   └── SearchBar.tsx
│   │   ├── generator/
│   │   │   └── PasswordGenerator.tsx
│   │   ├── settings/
│   │   │   └── SettingsPanel.tsx
│   │   └── shared/
│   ├── hooks/
│   │   ├── useVault.ts
│   │   └── useAutoLock.ts
│   ├── types/
│   │   └── index.ts
│   └── styles/
│       └── globals.css
├── PRD.md
└── README.md
```

## Architecture

**Layered architecture with IPC boundary:**

- **Rust (vault-core crate):** All crypto primitives, vault file I/O, password generation. Exposes pure functions tested via `cargo test`.
- **Rust (src-tauri/commands.rs):** Tauri IPC command handlers that call vault-core. Each command maps to one frontend operation.
- **Frontend (React):** UI rendering and state only. Never imports crypto libraries. Communicates via `@tauri-apps/api` `invoke()` calls.

**State machine:** App state is `Uninitialized` → `Locked` or `Unlocked`. UI switches between auth screens and vault content based on state.

**Data flow:** Frontend `invoke('command', args)` → Tauri IPC → Rust command handler → vault-core function → encrypted vault file.

## Code Patterns

### Naming Conventions
- **Rust:** `snake_case` for functions/variables, `PascalCase` for types/traits/enums, `SCREAMING_SNAKE_CASE` for constants.
- **TypeScript/React:** `camelCase` for functions/variables, `PascalCase` for components/types/interfaces, `kebab-case` for filenames.
- **Tauri commands:** `snake_case` matching the Rust function name.

### File Organization
- One component per file in `src/components/<feature>/`.
- Shared/reusable components in `src/components/shared/`.
- Custom hooks in `src/hooks/`.
- Type definitions in `src/types/index.ts`.
- Rust commands in `src-tauri/src/commands.rs`, grouped by feature area.

### Error Handling
- **Rust:** Return `Result<T, String>` from vault-core; commands map to frontend-friendly error strings. Use custom error enums for vault-core.
- **Frontend:** Show error toasts for transient errors (wrong password, file I/O). No raw Rust errors exposed in UI.
- **Wrong password:** Return generic error to prevent enumeration. Add progressive delay after 3 failures.

### IPC Commands Pattern
```rust
#[tauri::command]
fn add_entry(state: State<AppState>, entry: EntryInput) -> Result<String, String> {
    let mut vault = state.vault.lock().map_err(|e| e.to_string())?;
    let id = vault.add_entry(entry)?;
    vault.save()?;
    Ok(id)
}
```

### Validation
- **Rust side:** Validate entry fields (title/username/password non-empty, length limits).
- **Frontend side:** Mirror validation for immediate UX feedback. Show field-level errors.
- **Password strength:** Check length and character diversity. Minimum "medium" for new master passwords.

### Security Rules
- Master password never stored or logged. Argon2id key derivation only.
- Secrets never logged (no `dbg!`/`println!` on entry fields).
- Clipboard cleared after configurable timeout (default 30s).
- Vault locked on window blur.
- All crypto in Rust — JS never has access to encryption keys.

## Testing

- **Rust unit tests:** Inline `#[cfg(test)] mod tests` in each `vault-core` source file. Run with `cargo test -p vault-core`. Target >= 90% coverage.
- **Rust integration tests:** Tests that exercise full vault create → entry add → re-open → verify flow. In `vault-core/tests/`.
- **Frontend tests:** Vitest in `src/__tests__/`. Test component rendering, form validation, hook logic.
- **Crypto round-trip tests:** Must pass 100%. `encrypt(data)` → `decrypt(ciphertext)` must equal `data`. Wrong key must fail authentication.

## Key Files

| File | Purpose |
|------|---------|
| `src-tauri/Cargo.toml` | Rust dependencies and workspace config |
| `src-tauri/tauri.conf.json` | Tauri window config, CSP, updater, icons |
| `src-tauri/vault-core/src/crypto.rs` | Argon2id and AES-256-GCM implementation |
| `src-tauri/vault-core/src/vault.rs` | Vault struct (encrypt/decrypt all entries) |
| `src-tauri/vault-core/src/storage.rs` | Vault file read/write (atomic write pattern) |
| `src-tauri/src/commands.rs` | All Tauri IPC command implementations |
| `src/types/index.ts` | Shared TypeScript types (Entry, EntryInput, PasswordOptions, AppSettings) |
| `src/hooks/useVault.ts` | Tauri invoke wrappers and vault state management |
| `PRD.md` | Full product requirements document |

## Validation

Before committing, run:

```bash
cargo clippy && cargo fmt --check && cargo test
```

## Agent skills

### Issue tracker

Issues live in GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

Using default labels: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: CONTEXT.md + docs/adr/ at repo root. See `docs/agents/domain.md`.

## Session Log

### 2026-06-23: Bug Hunt & Fixes (E2E prep)

Found and fixed 7 bugs:

**CRITICAL — Empty password key derivation in save_vault()**
- `commands.rs:53` called `vault.derive_key("")` on every mutation, re-encrypting the vault with a key derived from empty string. After first add/edit/delete/import, the vault became undecryptable with the original master password.
- Same bug in `export_vault` for `encrypted_json` format (line 124).
- **Fix:** Added `key: Mutex<Option<[u8; 32]>>` to `AppState` in `state.rs`. Populated on `create_vault` and `unlock_vault`. Used in `save_vault()` and `export_vault` instead of `derive_key("")`. Cleared on `lock()`.

**HIGH — Clipboard auto-clear not implemented**
- `copy_to_clipboard` (line 211-215) wrote to clipboard but never cleared it.
- **Fix:** After setting text, spawn a thread that reads `clipboardClearSeconds` from config file, sleeps, then calls `clipboard.clear()`.

**HIGH — Progressive delay is a no-op**
- `UnlockScreen.tsx:34`: `setTimeout(() => {}, delay)` created a timer that expires without doing anything.
- **Fix:** Replaced with `cooldown` state + `setInterval` countdown. Submit button is disabled during cooldown with "Wait N s..." text.

**HIGH — `.unwrap()` on poisoned Mutex**
- `state.rs:18,22`: `.unwrap()` on poisoned mutex causes panic.
- **Fix:** Changed to `.map_err(|e| e.to_string())?` in `lock()`, `.unwrap_or(false)` in `is_unlocked()`.

**HIGH — Dead code: std::mem::take on password**
- `commands.rs:81-82`: Took password from entry then immediately put it back. Cargo-cult security theater.
- **Fix:** Removed both lines.

**MEDIUM — filteredEntries not synced with entries prop**
- `VaultList.tsx`: When entries changed externally (add/update/delete), `filteredEntries` stayed stale.
- **Fix:** Added `useEffect(() => { setFilteredEntries(entries); }, [entries])`.
