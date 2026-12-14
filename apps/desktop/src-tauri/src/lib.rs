//! The desktop shell. It opens one window on the built web game and does nothing else:
//! the game is the web build (ADR-0001), so there is no logic here to drift.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Ology");
}
