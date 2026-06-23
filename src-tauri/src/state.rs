use std::sync::Mutex;
use vault_core::Vault;

pub struct AppState {
    pub vault: Mutex<Option<Vault>>,
    pub vault_path: Mutex<Option<std::path::PathBuf>>,
    pub key: Mutex<Option<[u8; 32]>>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            vault: Mutex::new(None),
            vault_path: Mutex::new(None),
            key: Mutex::new(None),
        }
    }

    pub fn is_unlocked(&self) -> bool {
        self.vault.lock().map(|v| v.is_some()).unwrap_or(false)
    }

    pub fn lock(&self) -> Result<(), String> {
        *self.vault.lock().map_err(|e| e.to_string())? = None;
        *self.key.lock().map_err(|e| e.to_string())? = None;
        Ok(())
    }
}
