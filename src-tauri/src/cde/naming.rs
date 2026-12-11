//! Information container IDs and the checks every value from the user interface or a file goes through.

use super::model::{FieldKind, Naming, Preset, State, Text};
use crate::error::{AppError, AppResult};
use serde::Serialize;
use std::collections::{BTreeMap, HashSet};

/// A problem with one field of a container ID; `code` is translated by the user interface.
#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct FieldProblem {
    pub key: String,
    pub code: &'static str,
}

/// `#` a digit, `A` a capital letter, `*` a capital letter or a digit; any other character stands for itself.
pub fn matches_pattern(pattern: &str, value: &str) -> bool {
    let p: Vec<char> = pattern.chars().collect();
    let v: Vec<char> = value.chars().collect();
    p.len() == v.len()
        && p.iter().zip(&v).all(|(&pc, &vc)| match pc {
            '#' => vc.is_ascii_digit(),
            'A' => vc.is_ascii_uppercase(),
            '*' => vc.is_ascii_uppercase() || vc.is_ascii_digit(),
            c => c == vc,
        })
}

fn field_chars_ok(v: &str) -> bool {
    v.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '.' || c == '-')
}

/// Check every field value of a container ID against the convention.
pub fn check_fields(naming: &Naming, values: &BTreeMap<String, String>) -> Vec<FieldProblem> {
    let mut out = Vec::new();
    for f in &naming.fields {
        let v = values.get(&f.key).map(|s| s.trim()).unwrap_or("");
        let problem = if v.is_empty() {
            (!f.optional).then_some("required")
        } else if v.contains(naming.delimiter.as_str()) {
            Some("delimiter")
        } else if !field_chars_ok(v) {
            Some("chars")
        } else {
            match f.kind {
                FieldKind::List if !f.values.iter().any(|c| c.code == v) => Some("not_in_list"),
                FieldKind::Pattern if !matches_pattern(&f.pattern, v) => Some("pattern"),
                FieldKind::Free if v.chars().count() < f.min_len as usize => Some("too_short"),
                FieldKind::Free if v.chars().count() > f.max_len as usize => Some("too_long"),
                _ => None,
            }
        };
        if let Some(code) = problem {
            out.push(FieldProblem { key: f.key.clone(), code });
        }
    }
    out
}

/// The container ID: the field values in order, joined by the delimiter (empty optional fields left out).
pub fn compose(naming: &Naming, values: &BTreeMap<String, String>) -> String {
    naming
        .fields
        .iter()
        .filter_map(|f| values.get(&f.key).map(|v| v.trim()).filter(|v| !v.is_empty()))
        .collect::<Vec<_>>()
        .join(&naming.delimiter)
}

/// A field's starting value: its default with `{project}` replaced by the project code.
pub fn default_value(default: &str, project_code: &str) -> String {
    default.replace("{project}", project_code)
}

// ------------------------------------------------------------------ text limits

/// Trim, drop characters XML cannot carry (and other control characters except tab and line breaks),
/// and refuse text longer than `max` characters.
pub fn clean_text(s: &str, max: usize, what: &str) -> AppResult<String> {
    let cleaned: String = s
        .trim()
        .chars()
        .filter(|&c| c == '\n' || c == '\t' || (!c.is_control() && c != '\u{FFFE}' && c != '\u{FFFF}'))
        .collect();
    if cleaned.chars().count() > max {
        return Err(AppError::new("too_long", format!("{what}: more than {max} characters")));
    }
    Ok(cleaned)
}

/// A one-line value (title, name, code): like [`clean_text`] without line breaks.
pub fn clean_line(s: &str, max: usize, what: &str) -> AppResult<String> {
    let one_line = s.replace(['\r', '\n', '\t'], " ");
    clean_text(&one_line, max, what)
}

/// A project code or preset ID: letters, digits, `-` and `_`.
pub fn clean_code(s: &str, max: usize, what: &str) -> AppResult<String> {
    let v = s.trim();
    if v.is_empty() || v.len() > max || !v.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
        return Err(AppError::new("bad_code", format!("{what}: 1–{max} letters, digits, '-' or '_'")));
    }
    Ok(v.to_string())
}

/// `YYYY-MM-DD` with a plausible month and day.
pub fn is_date(s: &str) -> bool {
    let b = s.as_bytes();
    if b.len() != 10 || b[4] != b'-' || b[7] != b'-' {
        return false;
    }
    let num = |r: std::ops::Range<usize>| s.get(r).and_then(|x| x.parse::<u32>().ok());
    matches!((num(0..4), num(5..7), num(8..10)), (Some(y), Some(m), Some(d)) if (1900..=2200).contains(&y) && (1..=12).contains(&m) && (1..=31).contains(&d))
}

/// A date-time as BCF writes it (`xs:dateTime`): checked loosely, only for characters and length.
pub fn is_datetime(s: &str) -> bool {
    (10..=40).contains(&s.len()) && s.chars().all(|c| c.is_ascii_digit() || "-:.TZ+".contains(c)) && s.as_bytes()[4] == b'-'
}

/// A lowercase UUID, as BCF requires for topic, comment and viewpoint GUIDs.
pub fn is_guid(s: &str) -> bool {
    let b = s.as_bytes();
    b.len() == 36
        && b.iter().enumerate().all(|(i, &c)| match i {
            8 | 13 | 18 | 23 => c == b'-',
            _ => c.is_ascii_digit() || (b'a'..=b'f').contains(&c),
        })
}

pub fn new_guid() -> String {
    uuid::Uuid::new_v4().to_string()
}

// ------------------------------------------------------------------ presets

/// A folder path inside the project, as presets give them: `/`-separated, no `..`, safe on every system.
pub fn is_safe_rel_folder(p: &str) -> bool {
    !p.is_empty() && p.len() <= 200 && p.split('/').all(super::safe::is_safe_component)
}

/// Column names of the delivery plan table, which naming fields must not reuse.
pub const RESERVED_KEYS: &[&str] =
    &["id", "containerid", "title", "description", "milestone", "due", "responsible", "state", "suitability", "revision", "done", "file"];

/// Refuse a preset that would produce unusable IDs, unsafe folders or files other tools reject.
pub fn validate_preset(p: &Preset) -> AppResult<()> {
    let bad = |m: String| Err(AppError::new("bad_preset", m));
    if p.schema != super::model::SCHEMA {
        return bad(format!("schema {} is not supported (expected {})", p.schema, super::model::SCHEMA));
    }
    if clean_code(&p.id, 48, "id").is_err() {
        return bad("id: 1–48 letters, digits, '-' or '_'".into());
    }
    for t in [&p.name, &p.description, &p.basis] {
        check_text(t, 2000)?;
    }
    if p.name.any().trim().is_empty() {
        return bad("name is empty".into());
    }
    let d = &p.naming.delimiter;
    if d.chars().count() != 1 || !matches!(d.as_str(), "-" | "_" | ".") {
        return bad("naming.delimiter must be '-', '_' or '.'".into());
    }
    if p.naming.fields.is_empty() || p.naming.fields.len() > 12 {
        return bad("naming.fields: 1 to 12 fields".into());
    }
    let mut keys = HashSet::new();
    for f in &p.naming.fields {
        if !f.key.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_') || f.key.is_empty() || f.key.len() > 24 {
            return bad(format!("naming field key '{}': lowercase letters, digits, '_'", f.key));
        }
        if RESERVED_KEYS.contains(&f.key.as_str()) {
            return bad(format!("naming field key '{}' is reserved for a column of the delivery plan", f.key));
        }
        if !keys.insert(f.key.as_str()) {
            return bad(format!("naming field '{}' appears twice", f.key));
        }
        check_text(&f.label, 200)?;
        check_text(&f.help, 1000)?;
        if f.min_len == 0 || f.min_len > f.max_len || f.max_len > 40 {
            return bad(format!("naming field '{}': 1 ≤ minLen ≤ maxLen ≤ 40", f.key));
        }
        match f.kind {
            FieldKind::List if f.values.is_empty() => return bad(format!("naming field '{}' has no values", f.key)),
            FieldKind::Pattern if f.pattern.is_empty() || f.pattern.len() > 40 || f.pattern.contains(d.as_str()) => {
                return bad(format!("naming field '{}': pattern is empty, too long or contains the delimiter", f.key))
            }
            _ => {}
        }
        if f.values.len() > 500 {
            return bad(format!("naming field '{}': more than 500 values", f.key));
        }
        for c in &f.values {
            if c.code.is_empty() || c.code.len() > 40 || c.code.contains(d.as_str()) || !field_chars_ok(&c.code) {
                return bad(format!("naming field '{}': value '{}' is empty, too long or has characters other than letters, digits, '_', '.' and '-'", f.key, c.code));
            }
            check_text(&c.label, 200)?;
        }
        if f.default.len() > 60 {
            return bad(format!("naming field '{}': default is too long", f.key));
        }
    }
    if p.suitability.is_empty() || p.suitability.len() > 100 {
        return bad("suitability: 1 to 100 codes".into());
    }
    for s in &p.suitability {
        if s.code.is_empty() || s.code.len() > 12 || !field_chars_ok(&s.code) {
            return bad(format!("suitability code '{}' is empty, too long or has unusual characters", s.code));
        }
        check_text(&s.label, 300)?;
    }
    for st in [State::Wip, State::Shared, State::Published] {
        if !p.suitability.iter().any(|s| s.state == st) {
            return bad(format!("suitability: no code for the '{}' state", st.as_str()));
        }
    }
    for r in [&p.revisions.wip, &p.revisions.shared, &p.revisions.published] {
        if r.is_empty() || r.len() > 20 || r.contains(['/', '\\']) {
            return bad("revisions: each pattern 1–20 characters".into());
        }
    }
    let sf = &p.state_folders;
    let mut seen = HashSet::new();
    for f in [&sf.wip, &sf.shared, &sf.published, &sf.archived] {
        if !is_safe_rel_folder(f) || f.starts_with(".coypu-cde") {
            return bad(format!("stateFolders: '{f}' is not a safe relative folder"));
        }
        if !seen.insert(f.to_lowercase()) {
            return bad(format!("stateFolders: '{f}' is used twice"));
        }
    }
    if p.folders.len() > 500 {
        return bad("folders: more than 500".into());
    }
    for f in &p.folders {
        if !is_safe_rel_folder(f) || f.starts_with(".coypu-cde") {
            return bad(format!("folders: '{f}' is not a safe relative folder"));
        }
    }
    if p.deliverables.len() > 1000 {
        return bad("deliverables: more than 1000".into());
    }
    for t in &p.deliverables {
        check_text(&t.title, 300)?;
        if t.fields.keys().any(|k| !keys.contains(k.as_str())) {
            return bad(format!("deliverable '{}' sets a field the naming convention does not have", t.title.any()));
        }
    }
    let lists = &p.bcf;
    if lists.topic_types.is_empty() || lists.topic_statuses.is_empty() {
        return bad("bcf: topicTypes and topicStatuses need at least one value".into());
    }
    for v in lists.topic_types.iter().chain(&lists.topic_statuses).chain(&lists.priorities).chain(&lists.labels).chain(&lists.stages) {
        if v.trim().is_empty() || v.chars().count() > 80 || v.chars().any(char::is_control) {
            return bad(format!("bcf: value '{v}' is empty, too long or has control characters"));
        }
    }
    Ok(())
}

fn check_text(t: &Text, max: usize) -> AppResult<()> {
    if let Text::Localized(m) = t {
        if m.keys().any(|k| k.len() > 5) {
            return Err(AppError::new("bad_preset", "language keys are codes like 'en' or 'cs'"));
        }
    }
    for s in t.strings() {
        if s.chars().count() > max || s.chars().any(|c| c.is_control() && c != '\n') {
            return Err(AppError::new("bad_preset", format!("text longer than {max} characters or with control characters")));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cde::presets::builtin;

    fn vals(pairs: &[(&str, &str)]) -> BTreeMap<String, String> {
        pairs.iter().map(|(k, v)| (k.to_string(), v.to_string())).collect()
    }

    #[test]
    fn patterns_match_digits_letters_and_literals() {
        assert!(matches_pattern("P##.##", "P01.02"));
        assert!(matches_pattern("C##", "C10"));
        assert!(!matches_pattern("C##", "C1"));
        assert!(!matches_pattern("P##", "p01"));
        assert!(matches_pattern("SO ##-##-##", "SO 01-11-01"));
        assert!(matches_pattern("****", "ZZ01"));
    }

    #[test]
    fn container_ids_are_checked_and_composed() {
        let p = builtin().into_iter().find(|p| p.id == "iso19650").unwrap();
        let ok = vals(&[("project", "TR092"), ("originator", "ABC"), ("volume", "ZZ"), ("level", "ZZ"), ("type", "DR"), ("role", "C"), ("number", "000001")]);
        assert_eq!(check_fields(&p.naming, &ok), vec![]);
        assert_eq!(compose(&p.naming, &ok), "TR092-ABC-ZZ-ZZ-DR-C-000001");
        let mut bad = ok.clone();
        bad.insert("type".into(), "XX".into());
        bad.insert("number".into(), "12".into());
        bad.insert("originator".into(), "A-B".into());
        let problems: Vec<_> = check_fields(&p.naming, &bad).into_iter().map(|f| (f.key, f.code)).collect();
        assert!(problems.contains(&("type".into(), "not_in_list")));
        assert!(problems.contains(&("number".into(), "pattern")));
        assert!(problems.contains(&("originator".into(), "delimiter")));
        bad.remove("project");
        assert!(check_fields(&p.naming, &bad).iter().any(|f| f.key == "project" && f.code == "required"));
    }

    #[test]
    fn every_builtin_preset_is_valid() {
        for p in builtin() {
            validate_preset(&p).unwrap_or_else(|e| panic!("{}: {e}", p.id));
            for t in &p.deliverables {
                for (k, v) in &t.fields {
                    let f = p.naming.fields.iter().find(|f| &f.key == k).unwrap();
                    if f.kind == FieldKind::List {
                        assert!(f.values.iter().any(|c| &c.code == v), "{}: template value {k}={v} is not in the list", p.id);
                    }
                }
            }
        }
    }

    #[test]
    fn unsafe_presets_are_refused() {
        let mut p = builtin().remove(0);
        p.state_folders.wip = "../outside".into();
        assert!(validate_preset(&p).is_err());
        let mut p = builtin().remove(0);
        p.folders.push("CON/x".into());
        assert!(validate_preset(&p).is_err());
        let mut p = builtin().remove(0);
        p.naming.delimiter = "/".into();
        assert!(validate_preset(&p).is_err());
    }

    #[test]
    fn text_is_cleaned_and_limited() {
        assert_eq!(clean_line(" a\tb\nc\u{7} ", 20, "t").unwrap(), "a b c");
        assert!(clean_text(&"x".repeat(11), 10, "t").is_err());
        assert!(is_date("2026-12-11"));
        assert!(!is_date("2026-13-01"));
        assert!(is_guid("bff0f7ed-6b0d-4aad-ab28-401cc1db7f6e"));
        assert!(!is_guid("BFF0F7ED-6B0D-4AAD-AB28-401CC1DB7F6E"));
    }
}
