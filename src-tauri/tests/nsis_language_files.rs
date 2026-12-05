//! Tauri's bundler copies every custom NSIS language file and prepends a UTF-8 byte order mark. A file
//! that already starts with one ends up with two, and makensis rejects its first line.

use std::fs;

const BOM: [u8; 3] = [0xEF, 0xBB, 0xBF];

#[test]
fn nsis_language_files_are_utf8_without_byte_order_mark() {
    let dir = concat!(env!("CARGO_MANIFEST_DIR"), "/nsis");
    let mut checked = 0;
    for entry in fs::read_dir(dir).expect("the nsis folder exists") {
        let path = entry.expect("readable folder entry").path();
        if path.extension().is_none_or(|ext| ext != "nsh") {
            continue;
        }
        let bytes = fs::read(&path).expect("readable language file");
        assert!(!bytes.starts_with(&BOM), "{} starts with a byte order mark", path.display());
        assert!(std::str::from_utf8(&bytes).is_ok(), "{} is not UTF-8", path.display());
        checked += 1;
    }
    assert!(checked > 0, "no NSIS language files in {dir}");
}
