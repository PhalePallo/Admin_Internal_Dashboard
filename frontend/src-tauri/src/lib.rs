use serde::{Deserialize, Serialize};
use std::{fs, io::Write, path::PathBuf};
#[cfg(unix)]
use std::os::unix::fs::OpenOptionsExt;
use tauri::{AppHandle, Manager};

const AUTH_SESSION_FILE: &str = "auth-session.json";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredAuthUser {
  id: Option<String>,
  email: String,
  role: String,
  created_at: Option<String>,
  updated_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredAuthSession {
  token: String,
  user: StoredAuthUser,
}

fn session_file_path(app: &AppHandle) -> Result<PathBuf, String> {
  let app_data_dir = app
    .path()
    .app_data_dir()
    .map_err(|error| format!("Unable to resolve the app data directory: {error}"))?;

  fs::create_dir_all(&app_data_dir)
    .map_err(|error| format!("Unable to create the app data directory: {error}"))?;

  Ok(app_data_dir.join(AUTH_SESSION_FILE))
}

#[cfg(unix)]
fn write_session_file(path: &PathBuf, contents: &str) -> Result<(), String> {
  let mut file = std::fs::OpenOptions::new()
    .create(true)
    .truncate(true)
    .write(true)
    .mode(0o600)
    .open(path)
    .map_err(|error| format!("Unable to open the auth session file: {error}"))?;

  file
    .write_all(contents.as_bytes())
    .map_err(|error| format!("Unable to persist the auth session: {error}"))
}

#[cfg(not(unix))]
fn write_session_file(path: &PathBuf, contents: &str) -> Result<(), String> {
  fs::write(path, contents)
    .map_err(|error| format!("Unable to persist the auth session: {error}"))
}

#[tauri::command]
fn get_auth_session(app: AppHandle) -> Result<Option<StoredAuthSession>, String> {
  let path = session_file_path(&app)?;

  if !path.exists() {
    return Ok(None);
  }

  let contents = fs::read_to_string(&path)
    .map_err(|error| format!("Unable to read the auth session file: {error}"))?;

  match serde_json::from_str::<StoredAuthSession>(&contents) {
    Ok(session) => Ok(Some(session)),
    Err(error) => {
      let _ = fs::remove_file(&path);
      Err(format!("Unable to parse the auth session file: {error}"))
    }
  }
}

#[tauri::command]
fn set_auth_session(app: AppHandle, session: StoredAuthSession) -> Result<(), String> {
  let path = session_file_path(&app)?;
  let contents = serde_json::to_string(&session)
    .map_err(|error| format!("Unable to serialize the auth session: {error}"))?;

  write_session_file(&path, &contents)
}

#[tauri::command]
fn clear_auth_session(app: AppHandle) -> Result<(), String> {
  let path = session_file_path(&app)?;

  if path.exists() {
    fs::remove_file(path)
      .map_err(|error| format!("Unable to clear the auth session file: {error}"))?;
  }

  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      get_auth_session,
      set_auth_session,
      clear_auth_session
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
