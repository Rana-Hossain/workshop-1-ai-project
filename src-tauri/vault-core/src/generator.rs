use rand::Rng;

const UPPERCASE: &str = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWERCASE: &str = "abcdefghijklmnopqrstuvwxyz";
const NUMBERS: &str = "0123456789";
const SYMBOLS: &str = "!@#$%^&*()_+-=[]{}|;:,.<>?";

const EFF_WORDLIST: &str = include_str!("eff_large_wordlist.txt");

#[derive(Debug, Clone)]
pub struct PasswordOptions {
    pub length: usize,
    pub use_uppercase: bool,
    pub use_lowercase: bool,
    pub use_numbers: bool,
    pub use_symbols: bool,
    pub passphrase: bool,
    pub word_count: usize,
}

impl Default for PasswordOptions {
    fn default() -> Self {
        Self {
            length: 20,
            use_uppercase: true,
            use_lowercase: true,
            use_numbers: true,
            use_symbols: true,
            passphrase: false,
            word_count: 4,
        }
    }
}

pub fn generate_password(options: &PasswordOptions) -> Result<String, String> {
    if options.passphrase {
        return generate_passphrase(options.word_count);
    }
    let mut charset = String::new();
    if options.use_uppercase {
        charset.push_str(UPPERCASE);
    }
    if options.use_lowercase {
        charset.push_str(LOWERCASE);
    }
    if options.use_numbers {
        charset.push_str(NUMBERS);
    }
    if options.use_symbols {
        charset.push_str(SYMBOLS);
    }
    if charset.is_empty() {
        return Err("At least one character set must be selected".to_string());
    }
    if options.length < 4 {
        return Err("Password length must be at least 4 characters".to_string());
    }
    if options.length > 128 {
        return Err("Password length must be at most 128 characters".to_string());
    }
    let password: String = (0..options.length)
        .map(|_| {
            let idx = rand::thread_rng().gen_range(0..charset.len());
            charset.chars().nth(idx).unwrap()
        })
        .collect();
    Ok(password)
}

fn generate_passphrase(word_count: usize) -> Result<String, String> {
    if word_count < 3 || word_count > 8 {
        return Err("Passphrase word count must be between 3 and 8".to_string());
    }
    let words: Vec<&str> = EFF_WORDLIST.lines().collect();
    if words.is_empty() {
        return Err("Wordlist is empty".to_string());
    }
    let selected: Vec<&str> = (0..word_count)
        .map(|_| {
            let idx = rand::thread_rng().gen_range(0..words.len());
            let line = words[idx];
            line.split_whitespace().nth(1).unwrap_or(line)
        })
        .collect();
    Ok(selected.join("-"))
}

pub fn get_available_words_count() -> usize {
    EFF_WORDLIST.lines().count()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_generate_password_default_length() {
        let opts = PasswordOptions::default();
        let password = generate_password(&opts).unwrap();
        assert!(!password.is_empty());
    }

    #[test]
    fn test_generate_password_uses_only_selected_charsets() {
        let opts = PasswordOptions {
            length: 50,
            use_uppercase: true,
            use_lowercase: false,
            use_numbers: false,
            use_symbols: false,
            passphrase: false,
            word_count: 4,
        };
        let password = generate_password(&opts).unwrap();
        assert!(password.chars().all(|c| c.is_uppercase()));
    }

    #[test]
    fn test_generate_password_min_length() {
        let opts = PasswordOptions {
            length: 4,
            ..Default::default()
        };
        let password = generate_password(&opts).unwrap();
        assert_eq!(password.len(), 4);
    }

    #[test]
    fn test_generate_password_too_short_fails() {
        let opts = PasswordOptions {
            length: 2,
            ..Default::default()
        };
        assert!(generate_password(&opts).is_err());
    }

    #[test]
    fn test_no_charset_selected_fails() {
        let opts = PasswordOptions {
            length: 10,
            use_uppercase: false,
            use_lowercase: false,
            use_numbers: false,
            use_symbols: false,
            passphrase: false,
            word_count: 4,
        };
        assert!(generate_password(&opts).is_err());
    }

    #[test]
    fn test_generate_passphrase_default() {
        let password = generate_passphrase(4).unwrap();
        let parts: Vec<&str> = password.split('-').collect();
        assert_eq!(parts.len(), 4);
        assert!(parts.iter().all(|w| !w.is_empty()));
    }

    #[test]
    fn test_generate_passphrase_word_count_bounds() {
        assert!(generate_passphrase(2).is_err());
        assert!(generate_passphrase(3).is_ok());
        assert!(generate_passphrase(8).is_ok());
        assert!(generate_passphrase(9).is_err());
    }

    #[test]
    fn test_passwords_are_random() {
        let opts = PasswordOptions::default();
        let p1 = generate_password(&opts).unwrap();
        let p2 = generate_password(&opts).unwrap();
        assert_ne!(p1, p2);
    }

    #[test]
    fn test_get_available_words() {
        let count = get_available_words_count();
        assert!(count > 7000);
    }
}
