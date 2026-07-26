use std::fs;
use std::io::Write;
use std::path::PathBuf;
use std::sync::mpsc;
use std::thread;
use std::time::Duration;

use notify::{Config, EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use serde::Serialize;
use tauri::Emitter;

/// Atomic write: write to .tmp, fsync, rename.
/// Guarantees the file is either fully written or untouched.
#[tauri::command]
fn atomic_write(path: String, contents: String) -> Result<(), String> {
    let target = PathBuf::from(&path);
    let tmp = target.with_extension("tmp");

    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("mkdir failed: {e}"))?;
    }

    let mut file = fs::File::create(&tmp).map_err(|e| format!("create tmp failed: {e}"))?;
    file.write_all(contents.as_bytes())
        .map_err(|e| format!("write failed: {e}"))?;
    file.sync_all()
        .map_err(|e| format!("fsync failed: {e}"))?;
    drop(file);

    fs::rename(&tmp, &target).map_err(|e| format!("rename failed: {e}"))?;

    Ok(())
}

/// Read a file's contents as a UTF-8 string.
#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| format!("read failed: {e}"))
}

/// Read a file as raw bytes.
#[tauri::command]
fn read_binary_file(path: String) -> Result<Vec<u8>, String> {
    fs::read(&path).map_err(|e| format!("read failed: {e}"))
}

/// Atomic write for binary data: write to .tmp, fsync, rename.
#[tauri::command]
fn atomic_write_binary(path: String, contents: Vec<u8>) -> Result<(), String> {
    let target = PathBuf::from(&path);
    let tmp = target.with_extension("tmp");

    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("mkdir failed: {e}"))?;
    }

    let mut file = fs::File::create(&tmp).map_err(|e| format!("create tmp failed: {e}"))?;
    file.write_all(&contents)
        .map_err(|e| format!("write failed: {e}"))?;
    file.sync_all()
        .map_err(|e| format!("fsync failed: {e}"))?;
    drop(file);

    fs::rename(&tmp, &target).map_err(|e| format!("rename failed: {e}"))?;

    Ok(())
}

/// List directory entries (files only, non-recursive).
#[tauri::command]
fn list_dir(path: String) -> Result<Vec<String>, String> {
    let entries = fs::read_dir(&path).map_err(|e| format!("readdir failed: {e}"))?;
    let mut names = Vec::new();
    for entry in entries {
        let entry = entry.map_err(|e| format!("entry error: {e}"))?;
        if entry.file_type().map_or(false, |t| t.is_file()) {
            if let Some(name) = entry.file_name().to_str() {
                names.push(name.to_string());
            }
        }
    }
    names.sort();
    Ok(names)
}

#[derive(Clone, Serialize)]
struct FileEvent {
    kind: String,
    paths: Vec<String>,
}

/// Start watching a directory. Emits "file-changed" events to the frontend.
/// Watcher lives on a background thread and runs until the app exits.
#[tauri::command]
fn start_watch(path: String, app: tauri::AppHandle) -> Result<(), String> {
    let watch_path = PathBuf::from(&path);

    fs::create_dir_all(&watch_path).map_err(|e| format!("mkdir failed: {e}"))?;

    let (tx, rx) = mpsc::channel();

    let mut watcher = RecommendedWatcher::new(tx, Config::default())
        .map_err(|e| format!("watcher init failed: {e}"))?;

    watcher
        .watch(&watch_path, RecursiveMode::Recursive)
        .map_err(|e| format!("watch failed: {e}"))?;

    thread::spawn(move || {
        let _watcher = watcher; // prevent drop
        for result in rx {
            match result {
                Ok(event) => {
                    let kind = match event.kind {
                        EventKind::Create(_) => "create",
                        EventKind::Modify(_) => "modify",
                        EventKind::Remove(_) => "remove",
                        _ => continue,
                    };
                    let paths: Vec<String> =
                        event.paths.iter().filter_map(|p| p.to_str().map(String::from)).collect();
                    let _ = app.emit("file-changed", FileEvent {
                        kind: kind.to_string(),
                        paths,
                    });
                }
                Err(e) => {
                    eprintln!("watch error: {e}");
                }
            }
        }
    });

    Ok(())
}

/// Delete a file.
#[tauri::command]
fn delete_file(path: String) -> Result<(), String> {
    fs::remove_file(&path).map_err(|e| format!("delete failed: {e}"))
}

/// Check if a file or directory exists.
#[tauri::command]
fn file_exists(path: String) -> bool {
    PathBuf::from(&path).exists()
}

/// List subdirectory names (non-recursive).
#[tauri::command]
fn list_dirs(path: String) -> Result<Vec<String>, String> {
    let entries = fs::read_dir(&path).map_err(|e| format!("readdir failed: {e}"))?;
    let mut names = Vec::new();
    for entry in entries {
        let entry = entry.map_err(|e| format!("entry error: {e}"))?;
        if entry.file_type().map_or(false, |t| t.is_dir()) {
            if let Some(name) = entry.file_name().to_str() {
                names.push(name.to_string());
            }
        }
    }
    names.sort();
    Ok(names)
}

/// Create a directory and all parent directories.
#[tauri::command]
fn ensure_dir(path: String) -> Result<(), String> {
    fs::create_dir_all(&path).map_err(|e| format!("mkdir failed: {e}"))
}

/// Simulate an external process editing a file after a delay.
/// Writes directly (not via atomic_write) to mimic an external editor.
#[tauri::command]
fn simulate_external_edit(path: String, contents: String, delay_ms: u64) -> Result<(), String> {
    let target = PathBuf::from(&path);

    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("mkdir failed: {e}"))?;
    }

    thread::spawn(move || {
        thread::sleep(Duration::from_millis(delay_ms));
        if let Err(e) = fs::write(&target, contents.as_bytes()) {
            eprintln!("simulate_external_edit failed: {e}");
        }
    });

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_http::init())
        .invoke_handler(tauri::generate_handler![
            atomic_write,
            atomic_write_binary,
            read_file,
            read_binary_file,
            delete_file,
            file_exists,
            list_dir,
            list_dirs,
            ensure_dir,
            start_watch,
            simulate_external_edit,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Tenon");
}
