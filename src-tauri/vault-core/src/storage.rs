use std::fs;
use std::io::Write;
use std::path::Path;

pub type Result<T> = std::result::Result<T, String>;

pub fn read_file(path: &Path) -> Result<Vec<u8>> {
    fs::read(path).map_err(|e| format!("Failed to read vault file: {}", e))
}

pub fn atomic_write(path: &Path, data: &[u8]) -> Result<()> {
    let temp_path = path.with_extension("tmp");
    let mut file =
        fs::File::create(&temp_path).map_err(|e| format!("Failed to create temp file: {}", e))?;
    file.write_all(data)
        .map_err(|e| format!("Failed to write temp file: {}", e))?;
    file.sync_all()
        .map_err(|e| format!("Failed to sync temp file: {}", e))?;
    drop(file);
    fs::rename(&temp_path, path).map_err(|e| format!("Failed to rename temp file: {}", e))?;
    Ok(())
}

pub fn file_exists(path: &Path) -> bool {
    path.exists()
}

pub fn vault_file_path() -> Result<std::path::PathBuf> {
    let data_dir = dirs_data_dir()?;
    fs::create_dir_all(&data_dir).map_err(|e| format!("Failed to create data directory: {}", e))?;
    Ok(data_dir.join("vault.enc"))
}

pub fn config_file_path() -> Result<std::path::PathBuf> {
    let data_dir = dirs_data_dir()?;
    fs::create_dir_all(&data_dir).map_err(|e| format!("Failed to create data directory: {}", e))?;
    Ok(data_dir.join("vault-config.json"))
}

fn dirs_data_dir() -> Result<std::path::PathBuf> {
    dirs::data_dir()
        .map(|d| d.join("vault"))
        .ok_or_else(|| "Could not determine data directory".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn test_atomic_write_and_read() {
        let dir = std::env::temp_dir().join("vault_test_atomic");
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let path = dir.join("test.enc");
        let data = b"hello vault";
        atomic_write(&path, data).unwrap();
        let read_data = read_file(&path).unwrap();
        assert_eq!(read_data, data);
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_atomic_write_does_not_create_partial_file() {
        let dir = std::env::temp_dir().join("vault_test_atomic_fail");
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let path = dir.join("test.enc");
        let tmp_path = dir.join("test.tmp");
        assert!(!tmp_path.exists());
        atomic_write(&path, b"data").unwrap();
        assert!(path.exists());
        assert!(!tmp_path.exists());
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_file_exists_returns_false_for_nonexistent() {
        let path = PathBuf::from("/tmp/nonexistent_vault_file_12345.enc");
        assert!(!file_exists(&path));
    }

    #[test]
    fn test_vault_file_path_creates_directory() {
        let path = vault_file_path().unwrap();
        assert!(path.parent().unwrap().exists());
    }
}
