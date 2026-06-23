use serde::{Deserialize, Serialize};

const MAX_TITLE_LEN: usize = 256;
const MAX_USERNAME_LEN: usize = 256;
const MAX_PASSWORD_LEN: usize = 4096;
const MAX_URL_LEN: usize = 2048;
const MAX_NOTES_LEN: usize = 10000;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Entry {
    pub id: String,
    pub title: String,
    pub username: String,
    pub password: String,
    pub url: Option<String>,
    pub notes: Option<String>,
    pub created_at: u64,
    pub updated_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EntryInput {
    pub title: String,
    pub username: String,
    pub password: String,
    pub url: Option<String>,
    pub notes: Option<String>,
}

pub fn validate(input: &EntryInput) -> Result<(), String> {
    if input.title.trim().is_empty() {
        return Err("Title is required".to_string());
    }
    if input.username.trim().is_empty() {
        return Err("Username is required".to_string());
    }
    if input.password.is_empty() {
        return Err("Password is required".to_string());
    }
    if input.title.len() > MAX_TITLE_LEN {
        return Err(format!(
            "Title must be at most {} characters",
            MAX_TITLE_LEN
        ));
    }
    if input.username.len() > MAX_USERNAME_LEN {
        return Err(format!(
            "Username must be at most {} characters",
            MAX_USERNAME_LEN
        ));
    }
    if input.password.len() > MAX_PASSWORD_LEN {
        return Err(format!(
            "Password must be at most {} characters",
            MAX_PASSWORD_LEN
        ));
    }
    if let Some(ref url) = input.url {
        if url.len() > MAX_URL_LEN {
            return Err(format!("URL must be at most {} characters", MAX_URL_LEN));
        }
    }
    if let Some(ref notes) = input.notes {
        if notes.len() > MAX_NOTES_LEN {
            return Err(format!(
                "Notes must be at most {} characters",
                MAX_NOTES_LEN
            ));
        }
    }
    Ok(())
}

impl Entry {
    pub fn new(input: EntryInput) -> Self {
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();
        Self {
            id: uuid::Uuid::new_v4().to_string(),
            title: input.title,
            username: input.username,
            password: input.password,
            url: input.url,
            notes: input.notes,
            created_at: now,
            updated_at: now,
        }
    }

    pub fn update(&mut self, input: EntryInput) {
        self.title = input.title;
        self.username = input.username;
        self.password = input.password;
        self.url = input.url;
        self.notes = input.notes;
        self.updated_at = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn valid_input() -> EntryInput {
        EntryInput {
            title: "GitHub".to_string(),
            username: "user@example.com".to_string(),
            password: "s3cret!".to_string(),
            url: Some("https://github.com".to_string()),
            notes: Some("work account".to_string()),
        }
    }

    #[test]
    fn test_valid_entry_passes_validation() {
        assert!(validate(&valid_input()).is_ok());
    }

    #[test]
    fn test_empty_title_fails() {
        let input = EntryInput {
            title: "".to_string(),
            ..valid_input()
        };
        assert!(validate(&input).is_err());
    }

    #[test]
    fn test_empty_username_fails() {
        let input = EntryInput {
            username: "".to_string(),
            ..valid_input()
        };
        assert!(validate(&input).is_err());
    }

    #[test]
    fn test_empty_password_fails() {
        let input = EntryInput {
            password: "".to_string(),
            ..valid_input()
        };
        assert!(validate(&input).is_err());
    }

    #[test]
    fn test_whitespace_only_title_fails() {
        let input = EntryInput {
            title: "   ".to_string(),
            ..valid_input()
        };
        assert!(validate(&input).is_err());
    }

    #[test]
    fn test_entry_new_sets_id_and_timestamps() {
        let entry = Entry::new(valid_input());
        assert!(!entry.id.is_empty());
        assert!(entry.created_at > 0);
        assert_eq!(entry.created_at, entry.updated_at);
    }

    #[test]
    fn test_entry_update_changes_timestamp() {
        let mut entry = Entry::new(valid_input());
        std::thread::sleep(std::time::Duration::from_secs(1));
        entry.update(EntryInput {
            title: "Updated".to_string(),
            ..valid_input()
        });
        assert!(entry.updated_at > entry.created_at);
        assert_eq!(entry.title, "Updated");
    }
}
