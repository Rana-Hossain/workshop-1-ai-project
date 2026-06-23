# Product Requirements Document: Vault — A Minimalist Desktop Password Manager

## 1. Executive Summary

Vault is a local-first desktop password manager built with Tauri that stores credentials securely on the user's machine. It provides a registration and login flow that creates or unlocks an encrypted vault using a master password, which is the sole credential. All cryptographic operations (key derivation with Argon2id, AES-256-GCM encryption/decryption) happen in the Rust backend — the frontend never touches secrets.

The MVP goal is a self-contained desktop application where a user can create a vault, unlock it, manage (add/edit/delete/search) password entries, generate strong passwords, import/export their data, and configure security preferences like auto-lock timeouts and clipboard clearing. The UI is built with React, TypeScript, and Tailwind CSS for a clean, minimalist experience.

## 2. Mission

**Mission:** Give individuals a dead-simple, secure place to store their passwords that never relies on a cloud server.

**Core Principles:**

- **Local-first by default** — The vault file lives on the user's machine. No accounts, no servers, no subscriptions.
- **Security at the architecture level** — Secrets never touch the frontend JavaScript runtime.
- **Minimalist UX** — Every screen does one thing well. No clutter, no settings overwhelm.
- **Open and auditable** — Uses standard, vetted cryptographic primitives (Argon2id, AES-256-GCM).
- **Portable** — The vault file is a single encrypted file. Backup is a file copy.

## 3. Target Users

### Persona 1: Privacy-Conscious Professional
- **Background:** Software engineer, designer, or technical writer
- **Comfort level:** Comfortable with computers, wary of cloud services
- **Needs:** Secure password storage without a monthly subscription or cloud dependency
- **Pain points:** Remembering dozens of unique passwords; trusting a third-party with all credentials; wanting a simple, fast tool

### Persona 2: Minimalist User
- **Background:** Non-technical professional who values simplicity
- **Comfort level:** Moderate — can use apps but doesn't want complexity
- **Needs:** A straightforward app to store and retrieve passwords
- **Pain points:** Overwhelmed by feature-rich password managers; wants something that "just works" with no sync, no teams, no onboarding wizard

### Persona 3: Security-Conscious Developer
- **Background:** Developer who wants to inspect and trust the tool
- **Comfort level:** High — may audit crypto or build from source
- **Needs:** Verifiable security; standard crypto primitives; local storage
- **Pain points:** Closed-source password managers; opaque encryption; forced cloud features

## 4. MVP Scope

### In Scope

#### Core Functionality
- ✅ First-run vault creation with master password setup
- ✅ Unlock flow with password verification
- ✅ Add, edit, delete password entries
- ✅ View entry details (with copy-to-clipboard for username/password)
- ✅ Search/filter entries by title, username, or URL
- ✅ Password generator (configurable length, character sets, passphrase mode)
- ✅ Auto-lock vault after configurable idle timeout (default 5 min)
- ✅ Lock vault on window blur
- ✅ Clipboard auto-clear after 30 seconds

#### Technical
- ✅ Rust backend for all crypto operations (Argon2id KDF, AES-256-GCM)
- ✅ Tauri IPC commands for vault operations
- ✅ Single encrypted vault file persistence
- ✅ Automatic vault file lock (prevent concurrent access corruption)

#### Import/Export
- ✅ Export vault as encrypted JSON
- ✅ Export entries as plaintext CSV (with security warning)
- ✅ Import entries from CSV (merge/skip/overwrite strategy)

#### Settings
- ✅ Configure auto-lock timeout
- ✅ Configure clipboard clear delay
- ✅ Toggle light/dark theme
- ✅ Configure password generator defaults

### Out of Scope (MVP)
- ❌ Cloud sync or backup
- ❌ Browser extension / auto-fill
- ❌ Mobile app
- ❌ YubiKey / hardware key support
- ❌ Biometric unlock (fingerprint, Face ID)
- ❌ TOTP (time-based one-time password) management
- ❌ Password health / breach checking
- ❌ Multi-vault or vault sharing
- ❌ System tray / background process (runs as normal window only)
- ❌ Windows Hello / macOS Touch ID integration

## 5. User Stories

### Primary Stories

1. **As a** new user, **I want to** create a vault by setting a master password on first launch, **so that** my credentials are protected from the start.
   - *Example:* Alice opens Vault for the first time. She sees a clean setup screen. She enters "MySecureMasterPass123!" twice and clicks "Create Vault." The app generates a salt, derives a key with Argon2id, encrypts an empty vault, and saves it to `~/.vault/vault.enc`.

2. **As a** returning user, **I want to** unlock my vault with my master password, **so that** I can access my stored credentials.
   - *Example:* Bob opens Vault. He sees a password input. He types his master password and clicks "Unlock." The app loads the vault file, derives the key, decrypts the vault, and shows the entry list.

3. **As a** user managing many accounts, **I want to** add a new password entry with title, username, password, URL, and notes, **so that** I can keep all my credentials organised.
   - *Example:* Carol signs up for a new service. She clicks "+" in Vault, fills in "Netflix", her email, a generated password, "netflix.com", and "Family account." She saves it — the entry appears in her vault list immediately.

4. **As a** user who needs to log in frequently, **I want to** copy my username or password to clipboard with one click, **so that** I can paste them into login forms quickly.
   - *Example:* Dan clicks the copy icon next to his Gmail username. A brief "Copied!" tooltip appears. After 30 seconds, the clipboard is automatically cleared.

5. **As a** user with many entries, **I want to** search and filter my vault by title or URL, **so that** I can find the right credential instantly.
   - *Example:* Eve types "bank" into the search bar. Vault filters the list in real time to show only entries matching "bank" in their title, username, or URL.

6. **As a** security-conscious user, **I want to** generate a strong random password with customisable length and character types, **so that** I don't reuse weak passwords across sites.
   - *Example:* Frank opens the password generator. He sets length to 20, enables uppercase, lowercase, numbers, and symbols. The app shows a strong password. He clicks "Copy & Use" and it's copied to clipboard.

7. **As a** user migrating from another password manager, **I want to** import my passwords from a CSV file, **so that** I don't have to manually re-enter every credential.
   - *Example:* Grace exports her passwords from Bitwarden as CSV. In Vault, she clicks "Import" and selects her CSV. Vault reads it, shows a preview of how many entries will be added, and imports them on confirmation.

8. **As a** user who leaves their desk, **I want to** the vault to auto-lock after a period of inactivity or when I switch windows, **so that** no one can access my passwords while I'm away.
   - *Example:* Henry unlocks Vault, works for a few minutes, then walks to get coffee. After 5 minutes of inactivity (no mouse/keyboard interaction in the app), Vault locks itself. When Henry returns, he must re-enter his master password.

### Technical User Stories

9. **As a** developer auditing this application, **I want to** all cryptographic operations to happen in a separate Rust crate with documented, test-covered functions, **so that** I can verify the security model independently.

10. **As a** systems administrator, **I want to** the vault to be a single portable file that can be backed up with standard file tools, **so that** users can protect their data without specialised procedures.

## 6. Core Architecture & Patterns

### High-Level Architecture

```
┌─────────────────────────────────────────────────┐
│                  Frontend (React + TS)           │
│  ┌──────────┐ ┌──────────┐ ┌────────────────┐   │
│  │ Auth Flow │ │ Vault    │ │ Settings       │   │
│  │ (setup/   │ │ List +   │ │ (themes,       │   │
│  │  unlock)  │ │ Search   │ │  timeouts)     │   │
│  └────┬─────┘ └────┬─────┘ └───────┬────────┘   │
│       │            │               │             │
│  ┌────▼────────────▼───────────────▼────────┐   │
│  │       Tauri IPC (invoke) Layer            │   │
│  └────────────────────┬──────────────────────┘   │
├───────────────────────┼─────────────────────────┤
│                  Rust Backend                    │
│  ┌────────────────────▼──────────────────────┐   │
│  │         Tauri Commands                    │   │
│  │  (create_vault, unlock, list, add, etc.)  │   │
│  └────────────┬────────────────┬─────────────┘   │
│               │                │                  │
│  ┌────────────▼──┐   ┌────────▼────────────┐     │
│  │  vault-core   │   │  vault-storage      │     │
│  │  (crypto      │   │  (file I/O,         │     │
│  │   primitives) │   │   serialisation)    │     │
│  └───────┬───────┘   └────────────────────┘     │
│          │                                       │
│  ┌───────▼─────────────────────────────────┐    │
│  │   encrypt/decrypt per field               │    │
│  │   Argon2id → AES-256-GCM                  │    │
│  └───────────────────────────────────────────┘    │
└────────────────────────────────────────────────────┘
```

### Directory Structure

```
vault/
├── src-tauri/                    # Rust backend
│   ├── src/
│   │   ├── main.rs               # Tauri entry point, command registration
│   │   ├── commands.rs           # All Tauri IPC command handlers
│   │   └── state.rs              # App state (locked/unlocked, vault path)
│   ├── vault-core/               # Crypto + vault logic crate
│   │   ├── Cargo.toml
│   │   └── src/
│   │       ├── lib.rs
│   │       ├── crypto.rs         # Argon2id, AES-256-GCM
│   │       ├── vault.rs          # Vault struct, encrypt/decrypt
│   │       ├── entry.rs          # Entry struct
│   │       ├── storage.rs        # File I/O, JSON serde
│   │       └── generator.rs      # Password generation
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   └── icons/
├── src/                           # Frontend (React + TS)
│   ├── main.tsx                   # Entry point
│   ├── App.tsx                    # Root component, auth gating
│   ├── components/
│   │   ├── auth/
│   │   │   ├── SetupScreen.tsx    # First-run vault creation
│   │   │   └── UnlockScreen.tsx   # Master password entry
│   │   ├── vault/
│   │   │   ├── VaultList.tsx      # Entry list with search
│   │   │   ├── EntryCard.tsx      # Single entry display
│   │   │   ├── EntryForm.tsx      # Add/edit entry form
│   │   │   └── SearchBar.tsx      # Debounced search input
│   │   ├── generator/
│   │   │   └── PasswordGenerator.tsx
│   │   ├── settings/
│   │   │   └── SettingsPanel.tsx
│   │   └── shared/
│   │       ├── Button.tsx
│   │       ├── Input.tsx
│   │       ├── Modal.tsx
│   │       └── Toast.tsx
│   ├── hooks/
│   │   ├── useVault.ts            # Tauri invoke wrappers
│   │   └── useAutoLock.ts        # Idle detection + lock
│   ├── types/
│   │   └── index.ts               # Shared TS types (Entry, VaultState)
│   ├── styles/
│   │   └── globals.css            # Tailwind base + theme vars
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── PRD.md
└── README.md
```

### Key Design Patterns

- **IPC Gateway** — All frontend-to-backend communication goes through typed Tauri commands. The frontend never imports crypto libraries.
- **State Machine** — App state is either `Uninitialized`, `Locked`, or `Unlocked`. UI renders conditionally based on state.
- **Repository Pattern** — `storage.rs` wraps all file I/O behind a `VaultRepository` trait, making it testable and swappable.
- **Optimistic UI** — After add/edit/delete, the frontend immediately updates its local entry list before the backend confirms (with fallback on error).

## 7. Features Specification

### 7.1 Vault Creation (First-Run Setup)

| Aspect | Detail |
|--------|--------|
| **Trigger** | No vault file found at `{app_data_dir}/vault.enc` |
| **UI** | Centered card with logo, "Create Your Vault" heading, password field, confirm field, strength indicator |
| **Validation** | Password length >= 8, passwords match, strength "medium" or better |
| **Backend flow** | Generate 16-byte random salt → Argon2id(key, salt, mem=64MB, iter=3, parallelism=4) → AES-256-GCM encrypt empty `Vec<Entry>` → write to file |
| **Edge case** | If write fails (disk full, permissions), show error screen with retry |

### 7.2 Vault Unlock

| Aspect | Detail |
|--------|--------|
| **Trigger** | Vault file exists, app launches in locked state |
| **UI** | Centered card with logo, "Unlock Vault" heading, password field (auto-focus), submit button |
| **Backend flow** | Load vault file → parse header (salt, nonce) → Argon2id(provided_password, stored_salt) → AES-256-GCM decrypt → if HMAC/authentication fails, return "wrong password" |
| **Edge case** | Wrong password → shake animation on input, clear field, show "Wrong password" message. After 3 failures, add 1-second delay before next attempt. |

### 7.3 Vault Entry CRUD

| Aspect | Detail |
|--------|--------|
| **List view** | Scrollable list of cards showing title, username preview, URL favicon (via Google S2 or similar), copy buttons |
| **Add** | Modal form: title (required), username (required), password (required, with generate button), URL (optional), notes (optional, textarea) |
| **Edit** | Same form as add, pre-filled. Save calls `update_entry`. |
| **Delete** | Confirmation dialog: "Delete [title]?" with Cancel/Delete buttons |
| **Storage** | On every mutation, the full encrypted vault is re-written to disk (since it's a single file). In future, incremental journaling could be added. |

### 7.4 Password Generator

| Aspect | Detail |
|--------|--------|
| **Trigger** | Button in entry form, or dedicated generator page |
| **UI** | Slider for length (8–64), toggle buttons for uppercase/lowercase/numbers/symbols, toggle for passphrase mode, regenerate button, copy button |
| **Passphrase mode** | 4–8 words from EFF long wordlist (7776 words), separated by hyphens |
| **Character mode** | Cryptographically secure random selection from enabled charsets |
| **Copy** | Copies to system clipboard, starts 30-second clear timer |

### 7.5 Search / Filter

| Aspect | Detail |
|--------|--------|
| **Trigger** | User types in search bar at top of vault list |
| **Behavior** | Debounced (300ms). Filters entries client-side by title, username, URL substring match (case-insensitive) |
| **Empty state** | "No entries found matching [query]" with clear search button |

### 7.6 Import / Export

**Export Encrypted JSON:**
- Serialises full vault (entries + metadata) to JSON
- Wraps in same AES-256-GCM envelope as vault file
- User chooses save location via native file dialog

**Export CSV (Plaintext):**
- Writes entries as CSV with columns: title, username, password, url, notes
- Warning dialog: "This file will contain your passwords in plaintext. Are you sure?"
- User chooses save location via native file dialog

**Import CSV:**
- User selects CSV file via native file dialog
- Parse columns (auto-detect header mapping: title, username, password, url, notes)
- Preview: "Found 12 entries. 3 match existing titles. (Skip / Overwrite / Cancel)"
- Merge/skip strategy: entries matching existing titles are skipped; new entries are added

### 7.7 Settings

| Setting | Default | Description |
|---------|---------|-------------|
| Auto-lock timeout | 5 min | Idle time before vault locks (options: 1/5/15/30 min, Never) |
| Clipboard clear | 30 sec | Time before copied password is cleared from clipboard (options: 15/30/60 sec, Never) |
| Theme | System | Light / Dark / System auto |
| Generator defaults | Length 20, all charsets | Default password generator settings |

### 7.8 Auto-Lock

- **Idle detection:** Track `mousemove`, `keydown`, `click` events within the Tauri webview. If no event fires within the configured timeout, lock the vault.
- **Window blur:** When the Tauri window loses focus (user switches to another app), immediately lock the vault.
- **On lock:** Clear in-memory decrypted vault, reset all frontend state, show unlock screen.

## 8. Technology Stack

### Backend (Rust)

| Dependency | Version | Purpose |
|-----------|---------|---------|
| `tauri` | 2.x | Desktop app framework |
| `argon2` | 0.5.x | Argon2id key derivation |
| `aes-gcm` | 0.10.x | AES-256-GCM symmetric encryption |
| `rand` | 0.8.x | Cryptographically secure random numbers |
| `serde` / `serde_json` | 1.x | Serialisation of vault entries |
| `uuid` | 1.x | Unique entry IDs |
| `clipboard` / `arboard` | latest | System clipboard access (for copy-to-clipboard) |
| `dirs` | 5.x | Platform-appropriate app data directories |

### Frontend

| Dependency | Version | Purpose |
|-----------|---------|---------|
| `react` | 18.x | UI framework |
| `typescript` | 5.x | Type safety |
| `tailwindcss` | 3.x | Utility-first CSS |
| `@tauri-apps/api` | 2.x | Tauri IPC from frontend |
| `lucide-react` | latest | Icon set (minimalist, consistent) |
| `@tailwindcss/forms` | latest | Base form styles |

### Dev / Build Tools

| Tool | Purpose |
|------|---------|
| `vite` | Frontend bundler (fast HMR) |
| `tauri-cli` (cargo) | Tauri build and dev commands |
| `cargo test` | Rust unit and integration tests |
| `vitest` | Frontend unit tests |
| `prettier` + `eslint` | Code formatting |

## 9. Security & Configuration

### Authentication

- **Model:** Zero-knowledge, local-only. The master password is never stored or transmitted anywhere.
- **Flow:** User enters master password → Argon2id(key, salt) → AES-256-GCM decrypt vault. If authentication tag verifies, the password was correct. If not, decryption fails silently.

### Key Derivation Parameters

| Parameter | Value |
|-----------|-------|
| Algorithm | Argon2id |
| Memory | 64 MB (configurable) |
| Iterations | 3 |
| Parallelism | 4 |
| Salt length | 16 bytes (random, per-vault) |
| Key length | 32 bytes (256 bits for AES-256) |

### Encryption Per Entry

| Parameter | Value |
|-----------|-------|
| Algorithm | AES-256-GCM |
| Nonce length | 12 bytes (random, per-encryption) |
| Additional authenticated data (AAD) | Entry UUID |
| Tag length | 16 bytes |

### Vault File Format

```
[16 bytes salt]
[12 bytes nonce]
[16 bytes auth tag]
[encrypted JSON payload]
```

### Configuration

Settings are stored in a plaintext JSON file at `{app_data_dir}/vault-config.json`:
- `theme` (string)
- `auto_lock_minutes` (number)
- `clipboard_clear_seconds` (number)
- `generator_defaults` (object)

This file contains no secrets. It is intentionally unencrypted to allow theme to render before vault unlock.

### Security Scope

**In scope:**
- ✅ Encrypted storage at rest
- ✅ Memory-safe key handling (Rust's ownership model)
- ✅ Clipboard timing attacks mitigated by auto-clear
- ✅ Brute-force resistance via Argon2id memory-hard KDF
- ✅ Authentication tag verification before any data exposure

**Out of scope (MVP):**
- ❌ Side-channel attacks (timing, power analysis)
- ❌ Keylogging / screen capture mitigation (OS responsibility)
- ❌ Physical access attacks (full disk encryption assumed)
- ❌ Memory dumps (OS swap encryption assumed)

## 10. API Specification

Since Vault uses Tauri IPC (not HTTP), the "API" is defined by Tauri commands. Below are the command signatures.

### `create_vault`

```
invoke('create_vault', { masterPassword: string })
  → { success: true }
  | { error: string }
```

**Flow:**
1. Generate 16-byte salt
2. Derive key via Argon2id(salt, masterPassword)
3. Generate 12-byte nonce
4. Encrypt empty entry list `[]` with AES-256-GCM
5. Write salt + nonce + tag + ciphertext to `{app_data_dir}/vault.enc`
6. Set app state to unlocked

### `unlock_vault`

```
invoke('unlock_vault', { masterPassword: string })
  → { entries: Entry[], vaultVersion: string }
  | { error: "wrong_password" | "vault_not_found" | "corrupt_vault" }
```

**Flow:**
1. Read vault file from `{app_data_dir}/vault.enc`
2. Parse salt (bytes 0-15), nonce (16-27), tag (28-43), ciphertext (44+)
3. Derive key via Argon2id(salt, masterPassword)
4. Decrypt with AES-256-GCM
5. If tag verification fails → return `wrong_password`
6. Deserialize JSON → `Vec<Entry>`
7. Set app state to unlocked, return entries

### `lock_vault`

```
invoke('lock_vault')
  → { success: true }
```

Clears in-memory vault state. Returns immediately.

### `list_entries`

```
invoke('list_entries')
  → { entries: Entry[] }
  | { error: "vault_locked" }
```

Returns all entries from the in-memory vault (must be unlocked). No file read needed.

### `add_entry`

```
invoke('add_entry', { entry: { title, username, password, url?, notes? } })
  → { id: string }
  | { error: "vault_locked" | "validation_failed" }
```

1. Generate UUID for entry
2. Add to in-memory vector
3. Re-encrypt full vault to disk
4. Return new entry ID

### `update_entry`

```
invoke('update_entry', { id: string, entry: { title, username, password, url?, notes? } })
  → { success: true }
  | { error: "vault_locked" | "entry_not_found" | "validation_failed" }
```

1. Find entry by ID in in-memory vector
2. Replace fields
3. Re-encrypt full vault to disk

### `delete_entry`

```
invoke('delete_entry', { id: string })
  → { success: true }
  | { error: "vault_locked" | "entry_not_found" }
```

1. Remove entry from in-memory vector
2. Re-encrypt vault to disk

### `generate_password`

```
invoke('generate_password', { options: { length?, useUppercase?, useLowercase?, useNumbers?, useSymbols?, passphrase?, wordCount? } })
  → { password: string }
```

- If `passphrase: true`, generate diceware-style passphrase with `wordCount` words (default 4).
- Otherwise, generate random string of `length` characters from enabled sets.

Always runs regardless of lock state.

### `export_vault`

```
invoke('export_vault', { format: "encrypted_json" | "csv" })
  → { data: number[] }   // byte array
  | { error: "vault_locked" }
```

- `encrypted_json`: Same encryption envelope as vault file. Writable to any file location.
- `csv`: Plaintext CSV. Frontend should show warning before writing.

### `import_csv`

```
invoke('import_csv', { data: number[] })   // byte array of CSV
  → { imported: number, skipped: number }
  | { error: "vault_locked" | "parse_failed" }
```

1. Parse CSV (headers: title, username, password, url, notes)
2. For each row where title+username matches existing, skip
3. Add new entries, re-encrypt vault

### `get_settings` / `update_settings`

```
invoke('get_settings')
  → { theme, autoLockMinutes, clipboardClearSeconds, generatorDefaults }

invoke('update_settings', { settings: { ... } })
  → { success: true }
```

Settings stored in unencrypted JSON config file.

### Type Definitions

```typescript
interface Entry {
  id: string;           // UUID v4
  title: string;
  username: string;
  password: string;
  url?: string;
  notes?: string;
  createdAt: number;    // unix timestamp ms
  updatedAt: number;    // unix timestamp ms
}

interface EntryInput {
  title: string;
  username: string;
  password: string;
  url?: string;
  notes?: string;
}

interface PasswordOptions {
  length?: number;            // 8-64, default 20
  useUppercase?: boolean;     // default true
  useLowercase?: boolean;     // default true
  useNumbers?: boolean;       // default true
  useSymbols?: boolean;       // default true
  passphrase?: boolean;       // default false
  wordCount?: number;         // 3-8, default 4 (passphrase only)
}

interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  autoLockMinutes: number;
  clipboardClearSeconds: number;
  generatorDefaults: PasswordOptions;
}
```

## 11. Success Criteria

### MVP Success Definition

The MVP is successful when a user can:
1. Install and launch Vault on their OS (macOS, Windows, or Linux)
2. Create a vault with a master password on first run
3. Unlock the vault on subsequent launches
4. Add, view, edit, and delete password entries
5. Search entries by title, username, or URL
6. Generate strong passwords with customisable options
7. Copy credentials to clipboard with automatic clearing
8. Configure auto-lock timeout and theme preference
9. Import passwords from a CSV file
10. Export their vault (encrypted JSON or plaintext CSV)

### Functional Requirements Checklist

- ✅ Vault creation works on first launch with password strength validation
- ✅ Vault unlock verifies password via cryptographic authentication (not stored hash comparison)
- ✅ Vault locks automatically after configurable idle timeout
- ✅ Vault locks immediately on window blur
- ✅ Entries persist across app restarts (encrypted at rest)
- ✅ Copy to clipboard works and clears after configured delay
- ✅ Password generator produces valid output for all option combinations
- ✅ CSV import handles standard formats (Bitwarden, LastPass exports)
- ✅ Export produces valid, reimportable encrypted JSON
- ✅ Settings persist across app restarts
- ✅ Wrong password displays clear error message and prevents brute force with progressive delay

### Quality Indicators

| Indicator | Target |
|-----------|--------|
| Rust test coverage (vault-core) | >= 90% |
| Frontend unit test coverage | >= 70% |
| Crypto round-trip tests (encrypt → decrypt matches input) | 100% pass |
| Wrong password rejection (1M+ iterations) | 100% fail (no false accepts) |
| App cold start (first launch after install) | < 3 seconds |
| Vault unlock (1000 entries) | < 2 seconds |
| Search response (1000 entries) | < 100ms (client-side, debounced) |
| Bundle size (installer) | < 30 MB |

### User Experience Goals

- Zero-configuration setup: launch → create password → done
- Every primary action reachable in ≤ 2 clicks
- No visible loading spinners on vault operations (except unlock)
- Consistent spacing, typography, and colour across light/dark themes
- Keyboard accessible (Tab navigation, Escape closes modals, Enter submits)

## 12. Implementation Phases

### Phase 1: Scaffold & Core Crypto (Estimated: 2–3 days)

**Goal:** Get a working Tauri app with vault creation and unlock.

**Deliverables:**
- ✅ `cargo tauri init` with React + TypeScript + Tailwind template
- ✅ `vault-core` Rust crate with Argon2id key derivation
- ✅ `vault-core` AES-256-GCM encrypt/decrypt round-trip tests
- ✅ Vault file format (salt, nonce, tag, ciphertext) implementation
- ✅ `create_vault` and `unlock_vault` Tauri commands
- ✅ Basic SetupScreen and UnlockScreen in React
- ✅ App state machine (Uninitialized → Locked → Unlocked)

**Validation:**
- `cargo test` passes with >= 90% coverage on vault-core
- Manual: launch app → create vault → close → reopen → unlock → see empty list

### Phase 2: Vault CRUD & Entry List (Estimated: 3–4 days)

**Goal:** Full entry management with a polished list UI.

**Deliverables:**
- ✅ Entry struct, add/edit/delete commands in Rust
- ✅ Vault list UI with search bar (debounced client-side filter)
- ✅ Entry card component (title, username preview, copy buttons)
- ✅ Add/Edit entry modal form (validation, password generator button)
- ✅ Delete with confirmation dialog
- ✅ Re-encrypt vault to disk after every mutation
- ✅ Optimistic UI updates

**Validation:**
- Manual: add 20 entries → search by title → edit one → delete one → restart app → all changes persisted

### Phase 3: Password Generator, Import/Export & Security UX (Estimated: 3–4 days)

**Goal:** Complete the feature set with generator, import/export, and security mechanics.

**Deliverables:**
- ✅ Password generator (character mode + passphrase mode)
- ✅ Generator UI modal with options and copy button
- ✅ Export encrypted JSON with native save dialog
- ✅ Export plaintext CSV with security warning
- ✅ Import CSV with header auto-detection and merge/skip preview
- ✅ Clipboard copy with auto-clear timer (30s)
- ✅ Auto-lock on idle timeout (configurable)
- ✅ Lock on window blur
- ✅ Wrong password shake animation and progressive delay

**Validation:**
- Manual: generate password → copy → wait 30s → verify clipboard cleared
- Manual: leave app idle for 5 min → verify locked on return
- Manual: import CSV with 50 entries → verify all imported correctly

### Phase 4: Settings, Theming & Polish (Estimated: 2–3 days)

**Goal:** Production-ready UI with settings, theming, and bundling.

**Deliverables:**
- ✅ Settings panel (theme, auto-lock timeout, clipboard clear, generator defaults)
- ✅ Light/Dark/System theme toggle with CSS variables
- ✅ Tailwind minimalist design pass (spacing, typography with Inter font, icons with lucide-react)
- ✅ Loading, empty, and error states for all screens
- ✅ `tauri build` configuration for macOS (.dmg), Windows (.exe), Linux (.AppImage)
- ✅ GitHub Actions CI: build matrix, cargo test, `tauri build`
- ✅ README with install instructions, screenshots, and security overview

**Validation:**
- Manual: toggle theme light → dark → system → restart → theme persists
- CI: `tauri build` produces installable artifacts for all 3 platforms
- Manual: install on macOS, Windows, Linux — verify app runs

## 13. Future Considerations

### Post-MVP Enhancements

- **Biometric unlock** — macOS Touch ID / Windows Hello integration via Tauri plugin
- **Auto-fill** — System-wide auto-fill via platform APIs (macOS AutoFill, Windows Credential Manager)
- **TOTP codes** — Time-based one-time password generation with QR code scan
- **Password health** — Detect weak, reused, or compromised passwords via Have I Been Pwned API (k-anonymity model)
- **Fuzzy search** — Better search with fuzzy matching (e.g., `fzf`-style) for typos
- **Folders / tags** — Organise entries into custom categories
- **Custom fields** — Allow user-defined key-value pairs per entry
- **Vault backups** — Automatic periodic backup of vault file to user-specified location
- **Encrypted sync** — Optional end-to-end encrypted sync via user-chosen cloud storage (Dropbox, iCloud, Nextcloud)
- **Browser extension** — Companion extension for auto-fill in web browsers (communicating via native messaging)
- **Keyboard shortcuts** — Cmd/Ctrl+K for search, Cmd/Ctrl+N for new entry, etc.

### Integration Opportunities

- **System tray** — Minimise to tray with quick-lock and quick-copy (deferred)
- **CLI tool** — `vault get github.com/username` in terminal (deferred)
- **SSH agent integration** — Store and serve SSH keys (deferred)

## 14. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| **Master password forgotten with no recovery** | Medium | High | Implement BIP39 recovery phrase in Phase 2. For MVP, clearly warn users during setup. |
| **Vault file corruption on write** | Low | Critical | Write to temp file first, then atomic rename. Keep one backup (`vault.enc.bak`). |
| **Argon2id parameters too slow on low-end hardware** | Medium | Medium | Make memory/time parameters configurable. Defaults target ~1s unlock on modern hardware. |
| **Clipboard API unreliable across platforms** | Low | Medium | Use Rust `arboard` crate for reliable clipboard access with platform-specific handling. |
| **Tauri 2.x API instability** | Low | Medium | Pin exact Tauri version in `Cargo.toml` and `package.json`. Test upgrades in CI. |

## 15. Appendix

### Key Dependencies

| Dependency | Link | Purpose |
|-----------|------|---------|
| Tauri | https://tauri.app | Desktop app framework |
| argon2 crate | https://crates.io/crates/argon2 | Argon2id key derivation |
| aes-gcm crate | https://crates.io/crates/aes-gcm | AES-256-GCM encryption |
| EFF wordlist | https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases | Diceware passphrase generator |
| lucide-react | https://lucide.dev | Icon set |
| Tailwind CSS | https://tailwindcss.com | Utility CSS framework |

### Glossary

| Term | Definition |
|------|------------|
| Master password | The single password the user remembers. Used to derive the encryption key. |
| Vault | The encrypted file containing all password entries. |
| Entry | A single credential record (title, username, password, URL, notes). |
| KDF | Key Derivation Function — Argon2id turns the master password into an AES key. |
| Salt | Random bytes stored with the vault to prevent rainbow table attacks. |
| Nonce | Random bytes used once per encryption, stored with the ciphertext. |

### Assumptions Made During PRD Creation

1. **Vault file format:** Assumed a custom binary format (salt + nonce + tag + ciphertext) rather than SQLCipher, since the number of entries is expected to be small (< 1000) and a full-file re-encrypt on every mutation is acceptable.
2. **EFF wordlist:** The long wordlist (~30KB) will be bundled in the Rust binary via `include_str!` macro.
3. **System tray:** Deferred. The app runs as a normal window only for MVP.
4. **Biometric unlock:** Deferred due to platform-specific complexity.
5. **Auto-fill:** Deferred. User manually copies credentials for MVP.
