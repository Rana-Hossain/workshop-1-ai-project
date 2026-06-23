use crate::crypto;
use crate::entry::{self, Entry, EntryInput};
use serde::{Deserialize, Serialize};

const SALT_LEN: usize = 16;
const NONCE_LEN: usize = 12;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultData {
    pub entries: Vec<Entry>,
    pub salt: Vec<u8>,
    pub nonce: Vec<u8>,
}

pub struct Vault {
    pub entries: Vec<Entry>,
    pub salt: [u8; SALT_LEN],
    pub nonce: [u8; NONCE_LEN],
    dirty: bool,
}

impl Vault {
    pub fn new() -> Self {
        Self {
            entries: Vec::new(),
            salt: crypto::generate_salt(),
            nonce: crypto::generate_nonce(),
            dirty: false,
        }
    }

    pub fn is_dirty(&self) -> bool {
        self.dirty
    }

    pub fn mark_clean(&mut self) {
        self.dirty = false;
    }

    pub fn add_entry(&mut self, input: EntryInput) -> Result<String, String> {
        entry::validate(&input)?;
        let entry = Entry::new(input);
        let id = entry.id.clone();
        self.entries.push(entry);
        self.dirty = true;
        Ok(id)
    }

    pub fn update_entry(&mut self, id: &str, input: EntryInput) -> Result<(), String> {
        entry::validate(&input)?;
        let index = self
            .entries
            .iter()
            .position(|e| e.id == id)
            .ok_or_else(|| "Entry not found".to_string())?;
        self.entries[index].update(input);
        self.dirty = true;
        Ok(())
    }

    pub fn delete_entry(&mut self, id: &str) -> Result<(), String> {
        let len_before = self.entries.len();
        self.entries.retain(|e| e.id != id);
        if self.entries.len() == len_before {
            return Err("Entry not found".to_string());
        }
        self.dirty = true;
        Ok(())
    }

    pub fn get_entry(&self, id: &str) -> Option<&Entry> {
        self.entries.iter().find(|e| e.id == id)
    }

    pub fn list_entries(&self) -> &[Entry] {
        &self.entries
    }

    pub fn search_entries(&self, query: &str) -> Vec<&Entry> {
        let query = query.to_lowercase();
        self.entries
            .iter()
            .filter(|e| {
                e.title.to_lowercase().contains(&query)
                    || e.username.to_lowercase().contains(&query)
                    || e.url
                        .as_deref()
                        .unwrap_or("")
                        .to_lowercase()
                        .contains(&query)
            })
            .collect()
    }

    pub fn entry_count(&self) -> usize {
        self.entries.len()
    }

    pub fn derive_key(&self, password: &str) -> Result<[u8; crypto::KEY_LEN], String> {
        crypto::derive_key(password, &self.salt)
    }

    pub fn encrypt_to_bytes(&self, key: &[u8; crypto::KEY_LEN]) -> Result<Vec<u8>, String> {
        let data = VaultData {
            entries: self.entries.clone(),
            salt: self.salt.to_vec(),
            nonce: self.nonce.to_vec(),
        };
        let json = serde_json::to_vec(&data).map_err(|e| format!("Serialization failed: {}", e))?;
        let (nonce, ciphertext, _tag) = crypto::encrypt(&json, key)?;
        let mut result = Vec::new();
        result.extend_from_slice(&self.salt);
        result.extend_from_slice(&nonce);
        result.extend_from_slice(&ciphertext);
        Ok(result)
    }

    pub fn decrypt_from_bytes(data: &[u8], password: &str) -> Result<Self, String> {
        if data.len() < SALT_LEN + NONCE_LEN + 16 {
            return Err("Vault file is too short or corrupted".to_string());
        }
        let salt: [u8; SALT_LEN] = data[..SALT_LEN]
            .try_into()
            .map_err(|_| "Invalid salt".to_string())?;
        let nonce: [u8; NONCE_LEN] = data[SALT_LEN..SALT_LEN + NONCE_LEN]
            .try_into()
            .map_err(|_| "Invalid nonce".to_string())?;
        let ciphertext = &data[SALT_LEN + NONCE_LEN..];
        let key = crypto::derive_key(password, &salt)?;
        let json = crypto::decrypt(ciphertext, &key, &nonce)?;
        let vault_data: VaultData =
            serde_json::from_slice(&json).map_err(|e| format!("Deserialization failed: {}", e))?;
        Ok(Self {
            entries: vault_data.entries,
            salt,
            nonce,
            dirty: false,
        })
    }

    pub fn export_entries(&self) -> Vec<crate::Entry> {
        self.entries.clone()
    }

    pub fn import_entries(&mut self, entries: Vec<Entry>, overwrite: bool) -> (usize, usize) {
        let mut imported = 0;
        let mut skipped = 0;
        for entry in entries {
            if let Some(pos) = self
                .entries
                .iter()
                .position(|e| e.title == entry.title && e.username == entry.username)
            {
                if overwrite {
                    self.entries[pos] = entry;
                    imported += 1;
                } else {
                    skipped += 1;
                }
            } else {
                self.entries.push(entry);
                imported += 1;
            }
        }
        if imported > 0 {
            self.dirty = true;
        }
        (imported, skipped)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_input(title: &str) -> EntryInput {
        EntryInput {
            title: title.to_string(),
            username: "user".to_string(),
            password: "pass".to_string(),
            url: None,
            notes: None,
        }
    }

    #[test]
    fn test_new_vault_is_empty() {
        let vault = Vault::new();
        assert_eq!(vault.entry_count(), 0);
        assert!(!vault.is_dirty());
    }

    #[test]
    fn test_add_entry_increases_count() {
        let mut vault = Vault::new();
        vault.add_entry(make_input("Test")).unwrap();
        assert_eq!(vault.entry_count(), 1);
        assert!(vault.is_dirty());
    }

    #[test]
    fn test_delete_entry_removes_it() {
        let mut vault = Vault::new();
        let id = vault.add_entry(make_input("Test")).unwrap();
        vault.mark_clean();
        vault.delete_entry(&id).unwrap();
        assert_eq!(vault.entry_count(), 0);
        assert!(vault.is_dirty());
    }

    #[test]
    fn test_update_entry_changes_title() {
        let mut vault = Vault::new();
        let id = vault.add_entry(make_input("Old")).unwrap();
        vault.update_entry(&id, make_input("New")).unwrap();
        assert_eq!(vault.get_entry(&id).unwrap().title, "New");
    }

    #[test]
    fn test_search_finds_by_title() {
        let mut vault = Vault::new();
        vault.add_entry(make_input("GitHub")).unwrap();
        vault.add_entry(make_input("Gmail")).unwrap();
        vault.add_entry(make_input("Bank")).unwrap();
        let results = vault.search_entries("git");
        assert_eq!(results.len(), 1);
        assert_eq!(results[0].title, "GitHub");
    }

    #[test]
    fn test_search_finds_by_username() {
        let mut vault = Vault::new();
        vault
            .add_entry(EntryInput {
                title: "Service".to_string(),
                username: "alice@example.com".to_string(),
                password: "pass".to_string(),
                url: None,
                notes: None,
            })
            .unwrap();
        let results = vault.search_entries("alice");
        assert_eq!(results.len(), 1);
    }

    #[test]
    fn test_encrypt_decrypt_round_trip() {
        let mut vault = Vault::new();
        vault.add_entry(make_input("Entry1")).unwrap();
        let key = vault.derive_key("master_password").unwrap();
        let encrypted = vault.encrypt_to_bytes(&key).unwrap();
        let decrypted = Vault::decrypt_from_bytes(&encrypted, "master_password").unwrap();
        assert_eq!(decrypted.entry_count(), 1);
        assert_eq!(decrypted.entries[0].title, "Entry1");
    }

    #[test]
    fn test_wrong_password_fails_decrypt() {
        let vault = Vault::new();
        let key = vault.derive_key("correct").unwrap();
        let encrypted = vault.encrypt_to_bytes(&key).unwrap();
        let result = Vault::decrypt_from_bytes(&encrypted, "wrong");
        assert!(result.is_err());
    }

    #[test]
    fn test_import_entries_merge() {
        let mut vault = Vault::new();
        vault
            .add_entry(EntryInput {
                title: "Existing".to_string(),
                username: "user".to_string(),
                password: "old_pass".to_string(),
                url: None,
                notes: None,
            })
            .unwrap();
        let new_entries = vec![
            Entry::new(EntryInput {
                title: "Existing".to_string(),
                username: "user".to_string(),
                password: "new_pass".to_string(),
                url: None,
                notes: None,
            }),
            Entry::new(EntryInput {
                title: "New".to_string(),
                username: "user2".to_string(),
                password: "pass2".to_string(),
                url: None,
                notes: None,
            }),
        ];
        let (imported, skipped) = vault.import_entries(new_entries, false);
        assert_eq!(imported, 1);
        assert_eq!(skipped, 1);
        assert_eq!(vault.entry_count(), 2);
    }

    #[test]
    fn test_import_entries_overwrite() {
        let mut vault = Vault::new();
        vault
            .add_entry(EntryInput {
                title: "Same".to_string(),
                username: "u".to_string(),
                password: "old".to_string(),
                url: None,
                notes: None,
            })
            .unwrap();
        let new_entries = vec![Entry::new(EntryInput {
            title: "Same".to_string(),
            username: "u".to_string(),
            password: "new".to_string(),
            url: None,
            notes: None,
        })];
        let (imported, skipped) = vault.import_entries(new_entries, true);
        assert_eq!(imported, 1);
        assert_eq!(skipped, 0);
        assert_eq!(vault.entries[0].password, "new");
    }
}
