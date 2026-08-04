#![cfg_attr(all(not(debug_assertions), target_os = "windows"), windows_subsystem = "windows")]

use base64::{engine::general_purpose, Engine as _};
use std::fs;

// Speichert Bytes (als Base64 von der Weboberflaeche uebergeben) ueber einen
// echten nativen "Speichern unter" Dialog. Noetig, weil die WebView den
// normalen <a download> Browser-Mechanismus fuer blob URLs nicht ausloest.
#[tauri::command]
fn save_bytes_as(suggested_name: String, base64_data: String) -> Result<String, String> {
    let bytes = general_purpose::STANDARD
        .decode(&base64_data)
        .map_err(|e| format!("Konnte Daten nicht dekodieren: {e}"))?;

    let is_zip = suggested_name.to_lowercase().ends_with(".zip");

    let mut dialog = rfd::FileDialog::new().set_file_name(&suggested_name);
    dialog = if is_zip {
        dialog.add_filter("ZIP Archiv", &["zip"])
    } else {
        dialog.add_filter("PNG Bild", &["png"])
    };

    match dialog.save_file() {
        Some(path) => {
            fs::write(&path, bytes).map_err(|e| format!("Konnte Datei nicht schreiben: {e}"))?;
            Ok(path.to_string_lossy().to_string())
        }
        None => Err("abgebrochen".to_string()),
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![save_bytes_as])
        .run(tauri::generate_context!())
        .expect("Fehler beim Starten der Tauri Anwendung");
}
