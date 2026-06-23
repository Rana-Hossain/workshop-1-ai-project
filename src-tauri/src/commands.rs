use base64::{engine::general_purpose::STANDARD as BASE64, Engine};
use tauri::State;
use vault_core::entry::{Entry, EntryInput};
use vault_core::generator::{self, PasswordOptions};
use vault_core::storage::{self, atomic_write, read_file};
use vault_core::Vault;

use crate::state::AppState;

#[tauri::command]
pub fn create_vault(state: State<AppState>, master_password: String) -> Result<(), String> {
    let vault_path = storage::vault_file_path()?;
    let vault = Vault::new();
    let key = vault.derive_key(&master_password)?;
    let encrypted = vault.encrypt_to_bytes(&key)?;
    atomic_write(&vault_path, &encrypted)?;
    *state.vault.lock().map_err(|e| e.to_string())? = Some(vault);
    *state.key.lock().map_err(|e| e.to_string())? = Some(key);
    *state.vault_path.lock().map_err(|e| e.to_string())? = Some(vault_path);
    Ok(())
}

#[tauri::command]
pub fn unlock_vault(state: State<AppState>, master_password: String) -> Result<Vec<Entry>, String> {
    let vault_path = storage::vault_file_path()?;
    if !storage::file_exists(&vault_path) {
        return Err("Vault file not found. Create a vault first.".to_string());
    }
    let data = read_file(&vault_path)?;
    let vault = Vault::decrypt_from_bytes(&data, &master_password)?;
    let key = vault.derive_key(&master_password)?;
    let entries = vault.entries.clone();
    *state.vault.lock().map_err(|e| e.to_string())? = Some(vault);
    *state.key.lock().map_err(|e| e.to_string())? = Some(key);
    *state.vault_path.lock().map_err(|e| e.to_string())? = Some(vault_path);
    Ok(entries)
}

#[tauri::command]
pub fn lock_vault(state: State<AppState>) -> Result<(), String> {
    state.lock()
}

#[tauri::command]
pub fn is_vault_initialized() -> Result<bool, String> {
    let vault_path = storage::vault_file_path()?;
    Ok(storage::file_exists(&vault_path))
}

fn save_vault(state: &AppState) -> Result<(), String> {
    let vault = state.vault.lock().map_err(|e| e.to_string())?;
    let vault = vault.as_ref().ok_or("Vault is locked")?;
    let vault_path = state.vault_path.lock().map_err(|e| e.to_string())?;
    let vault_path = vault_path.as_ref().ok_or("Vault path not set")?;
    let key = state.key.lock().map_err(|e| e.to_string())?;
    let key = key.as_ref().ok_or("Encryption key not set")?;
    let encrypted = vault.encrypt_to_bytes(key)?;
    drop(vault);
    atomic_write(vault_path, &encrypted)
}

#[tauri::command]
pub fn list_entries(state: State<AppState>) -> Result<Vec<Entry>, String> {
    let vault = state.vault.lock().map_err(|e| e.to_string())?;
    let vault = vault.as_ref().ok_or("Vault is locked")?;
    Ok(vault.list_entries().to_vec())
}

#[tauri::command]
pub fn get_entry(state: State<AppState>, id: String) -> Result<Entry, String> {
    let vault = state.vault.lock().map_err(|e| e.to_string())?;
    let vault = vault.as_ref().ok_or("Vault is locked")?;
    vault
        .get_entry(&id)
        .cloned()
        .ok_or_else(|| "Entry not found".to_string())
}

#[tauri::command]
pub fn add_entry(state: State<AppState>, entry: EntryInput) -> Result<String, String> {
    let mut vault = state.vault.lock().map_err(|e| e.to_string())?;
    let vault = vault.as_mut().ok_or("Vault is locked")?;
    let id = vault.add_entry(entry)?;
    drop(vault);
    save_vault(&state)?;
    Ok(id)
}

#[tauri::command]
pub fn update_entry(state: State<AppState>, id: String, entry: EntryInput) -> Result<(), String> {
    let mut vault = state.vault.lock().map_err(|e| e.to_string())?;
    let vault = vault.as_mut().ok_or("Vault is locked")?;
    vault.update_entry(&id, entry)?;
    drop(vault);
    save_vault(&state)
}

#[tauri::command]
pub fn delete_entry(state: State<AppState>, id: String) -> Result<(), String> {
    let mut vault = state.vault.lock().map_err(|e| e.to_string())?;
    let vault = vault.as_mut().ok_or("Vault is locked")?;
    vault.delete_entry(&id)?;
    drop(vault);
    save_vault(&state)
}

#[tauri::command]
pub fn search_entries(state: State<AppState>, query: String) -> Result<Vec<Entry>, String> {
    let vault = state.vault.lock().map_err(|e| e.to_string())?;
    let vault = vault.as_ref().ok_or("Vault is locked")?;
    Ok(vault.search_entries(&query).into_iter().cloned().collect())
}

#[tauri::command]
pub fn generate_password(options: PasswordOptions) -> Result<String, String> {
    generator::generate_password(&options)
}

#[tauri::command]
pub fn export_vault(state: State<AppState>, format: String) -> Result<String, String> {
    let vault = state.vault.lock().map_err(|e| e.to_string())?;
    let vault = vault.as_ref().ok_or("Vault is locked")?;
    match format.as_str() {
        "encrypted_json" => {
            let key = state.key.lock().map_err(|e| e.to_string())?;
            let key = key.as_ref().ok_or("Encryption key not set")?;
            let data = vault.encrypt_to_bytes(key)?;
            Ok(BASE64.encode(&data))
        }
        "csv" => {
            let mut csv = String::from("title,username,password,url,notes\n");
            for entry in vault.list_entries() {
                csv.push_str(&format!(
                    "{},{},{},{},{}\n",
                    escape_csv(&entry.title),
                    escape_csv(&entry.username),
                    escape_csv(&entry.password),
                    escape_csv(entry.url.as_deref().unwrap_or("")),
                    escape_csv(entry.notes.as_deref().unwrap_or("")),
                ));
            }
            Ok(csv)
        }
        _ => Err("Unsupported export format".to_string()),
    }
}

#[tauri::command]
pub fn import_csv(
    state: State<AppState>,
    data: String,
    overwrite: bool,
) -> Result<(usize, usize), String> {
    let mut vault = state.vault.lock().map_err(|e| e.to_string())?;
    let vault = vault.as_mut().ok_or("Vault is locked")?;
    let mut reader = csv::ReaderBuilder::new()
        .flexible(true)
        .from_reader(data.as_bytes());
    let mut entries = Vec::new();
    for result in reader.records() {
        let record = result.map_err(|e| format!("CSV parse error: {}", e))?;
        let title = record.get(0).unwrap_or("").to_string();
        let username = record.get(1).unwrap_or("").to_string();
        let password = record.get(2).unwrap_or("").to_string();
        let url = record
            .get(3)
            .map(|s| s.to_string())
            .filter(|s| !s.is_empty());
        let notes = record
            .get(4)
            .map(|s| s.to_string())
            .filter(|s| !s.is_empty());
        entries.push(EntryInput {
            title,
            username,
            password,
            url,
            notes,
        });
    }
    let entry_objs: Vec<vault_core::Entry> =
        entries.into_iter().map(vault_core::Entry::new).collect();
    let (imported, skipped) = vault.import_entries(entry_objs, overwrite);
    drop(vault);
    save_vault(&state)?;
    Ok((imported, skipped))
}

fn escape_csv(s: &str) -> String {
    if s.contains(',') || s.contains('"') || s.contains('\n') {
        format!("\"{}\"", s.replace('"', "\"\""))
    } else {
        s.to_string()
    }
}

#[tauri::command]
pub fn get_settings() -> Result<String, String> {
    let config_path = storage::config_file_path();
    match config_path {
        Ok(path) if path.exists() => read_file(&path).map(|d| String::from_utf8_lossy(&d).to_string()),
        _ => Ok(r#"{"theme":"system","autoLockMinutes":5,"clipboardClearSeconds":30,"generatorDefaults":{"length":20,"useUppercase":true,"useLowercase":true,"useNumbers":true,"useSymbols":true,"passphrase":false,"wordCount":4}}"#.to_string()),
    }
}

#[tauri::command]
pub fn update_settings(settings: String) -> Result<(), String> {
    let config_path = storage::config_file_path()?;
    atomic_write(&config_path, settings.as_bytes())
}

#[tauri::command]
pub fn copy_to_clipboard(text: String) -> Result<(), String> {
    let mut clipboard = arboard::Clipboard::new().map_err(|e| format!("Clipboard error: {}", e))?;
    clipboard
        .set_text(text)
        .map_err(|e| format!("Failed to copy: {}", e))?;
    drop(clipboard);

    // Auto-clear clipboard after configured timeout
    if let Ok(config_path) = storage::config_file_path() {
        if let Ok(data) = read_file(&config_path) {
            if let Ok(settings) = serde_json::from_slice::<serde_json::Value>(&data) {
                let seconds = settings
                    .get("clipboardClearSeconds")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(30);
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(seconds));
                    if let Ok(mut cb) = arboard::Clipboard::new() {
                        let _ = cb.clear();
                    }
                });
            }
        }
    }

    Ok(())
}
