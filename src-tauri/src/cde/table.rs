//! The delivery plan as a CSV table: semicolon-separated UTF-8 with a byte order mark, which spreadsheet
//! programs open correctly in Czech and German settings. Cells that a spreadsheet would run as a formula
//! are written with a leading apostrophe (CSV injection, CWE-1236) and read back without it.

use super::model::{Deliverable, Preset};
use super::naming::compose;
use super::store::DeliverableInput;
use crate::error::{AppError, AppResult};
use std::collections::HashMap;

const MAX_ROWS: usize = 10_000;
const MAX_CELLS: usize = 200;

fn fixed_after() -> [&'static str; 11] {
    ["title", "description", "milestone", "due", "responsible", "state", "suitability", "revision", "done", "file", "containerId"]
}

fn cell(s: &str) -> String {
    let guarded = if s.starts_with(['=', '+', '-', '@', '\t', '\r']) { format!("'{s}") } else { s.to_string() };
    if guarded.contains([';', '"', '\n', '\r', ',']) {
        format!("\"{}\"", guarded.replace('"', "\"\""))
    } else {
        guarded
    }
}

pub fn export(p: &Preset, items: &[Deliverable]) -> String {
    let mut header: Vec<String> = vec!["id".into()];
    header.extend(p.naming.fields.iter().map(|f| f.key.clone()));
    header.extend(fixed_after().iter().map(|s| s.to_string()));
    let mut out = String::from("\u{FEFF}");
    out.push_str(&header.iter().map(|h| cell(h)).collect::<Vec<_>>().join(";"));
    out.push_str("\r\n");
    for d in items {
        let mut row: Vec<String> = vec![d.id.clone()];
        row.extend(p.naming.fields.iter().map(|f| d.fields.get(&f.key).cloned().unwrap_or_default()));
        row.extend([
            d.title.clone(),
            d.description.clone(),
            d.milestone.clone(),
            d.due.clone(),
            d.responsible.clone(),
            d.state.as_str().to_string(),
            d.suitability.clone(),
            d.revision.clone(),
            if d.done { "1".into() } else { "0".into() },
            d.file.clone().unwrap_or_default(),
            compose(&p.naming, &d.fields),
        ]);
        out.push_str(&row.iter().map(|c| cell(c)).collect::<Vec<_>>().join(";"));
        out.push_str("\r\n");
    }
    out
}

#[derive(Debug, Clone)]
pub struct Row {
    /// Line of the file the row starts on (1-based, the header is line 1)
    pub line: usize,
    pub cells: HashMap<String, String>,
}

fn records(text: &str, delim: char) -> AppResult<Vec<(usize, Vec<String>)>> {
    let mut out = Vec::new();
    let mut row: Vec<String> = Vec::new();
    let mut field = String::new();
    let mut quoted = false;
    let mut line = 1;
    let mut start = 1;
    let mut chars = text.chars().peekable();
    while let Some(c) = chars.next() {
        if quoted {
            match c {
                '"' if chars.peek() == Some(&'"') => {
                    chars.next();
                    field.push('"');
                }
                '"' => quoted = false,
                '\n' => {
                    line += 1;
                    field.push('\n');
                }
                c => field.push(c),
            }
            continue;
        }
        match c {
            '"' if field.is_empty() => quoted = true,
            c if c == delim => row.push(std::mem::take(&mut field)),
            '\r' => {}
            '\n' => {
                row.push(std::mem::take(&mut field));
                out.push((start, std::mem::take(&mut row)));
                line += 1;
                start = line;
            }
            c => field.push(c),
        }
        if out.len() > MAX_ROWS + 1 || row.len() > MAX_CELLS {
            return Err(AppError::new("too_large", format!("more than {MAX_ROWS} rows or {MAX_CELLS} columns")));
        }
    }
    if quoted {
        return Err(AppError::new("parse", "a quoted cell is not closed"));
    }
    if !field.is_empty() || !row.is_empty() {
        row.push(field);
        out.push((start, row));
    }
    Ok(out)
}

fn unguard(s: &str) -> String {
    let t = s.trim();
    match t.strip_prefix('\'') {
        Some(rest) if rest.starts_with(['=', '+', '-', '@', '\t', '\r']) => rest.to_string(),
        _ => t.to_string(),
    }
}

/// Rows of a CSV file with a header line; the delimiter (`;`, `,` or tab) is taken from the header.
pub fn parse(text: &str) -> AppResult<Vec<Row>> {
    let text = text.strip_prefix('\u{FEFF}').unwrap_or(text);
    let first = text.lines().next().unwrap_or("");
    let delim = [';', ',', '\t'].into_iter().max_by_key(|d| first.matches(*d).count()).unwrap_or(';');
    let mut recs = records(text, delim)?.into_iter();
    let Some((_, header)) = recs.next() else { return Ok(Vec::new()) };
    let header: Vec<String> = header.iter().map(|h| h.trim().to_string()).collect();
    if !header.iter().any(|h| h == "title") {
        return Err(AppError::new("parse", "the table has no 'title' column"));
    }
    Ok(recs
        .filter(|(_, cells)| cells.iter().any(|c| !c.trim().is_empty()))
        .map(|(line, cells)| Row { line, cells: header.iter().cloned().zip(cells.iter().map(|c| unguard(c))).collect() })
        .collect())
}

/// What a row asks for, in the form an edit in the user interface takes.
pub fn input_of(p: &Preset, row: &Row) -> DeliverableInput {
    let get = |k: &str| row.cells.get(k).cloned().unwrap_or_default();
    DeliverableInput {
        id: Some(get("id")).filter(|s| !s.is_empty()),
        fields: p.naming.fields.iter().filter_map(|f| row.cells.get(&f.key).map(|v| (f.key.clone(), v.clone()))).collect(),
        title: get("title"),
        description: get("description"),
        milestone: get("milestone"),
        due: get("due"),
        responsible: get("responsible"),
        done: matches!(get("done").to_lowercase().as_str(), "1" | "true" | "yes" | "ano" | "ja" | "x"),
        file: Some(get("file")).filter(|s| !s.is_empty()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cde::model::State;
    use crate::cde::presets;
    use std::collections::BTreeMap;

    #[test]
    fn round_trip_and_formula_guard() {
        let p = presets::builtin().into_iter().find(|p| p.id == "simple").unwrap();
        let d = Deliverable {
            id: "x1".into(),
            fields: BTreeMap::from([("type".to_string(), "DR".to_string())]),
            title: "=HYPERLINK(\"http://x\")".into(),
            description: "two;\nlines \"quoted\"".into(),
            milestone: "-3".into(),
            due: "2027-01-31".into(),
            responsible: "Novák".into(),
            state: State::Wip,
            suitability: "S0".into(),
            revision: String::new(),
            done: true,
            file: None,
            history: vec![],
            created_at: String::new(),
            modified_at: String::new(),
        };
        let csv = export(&p, std::slice::from_ref(&d));
        assert!(csv.starts_with('\u{FEFF}'));
        assert!(csv.contains("\"'=HYPERLINK(\"\"http://x\"\")\""));
        assert!(csv.contains("'-3"));
        let rows = parse(&csv).unwrap();
        assert_eq!(rows.len(), 1);
        let input = input_of(&p, &rows[0]);
        assert_eq!(input.title, d.title);
        assert_eq!(input.description, d.description);
        assert_eq!(input.milestone, "-3");
        assert_eq!(input.fields.get("type").map(String::as_str), Some("DR"));
        assert!(input.done);
    }

    #[test]
    fn comma_tables_and_line_numbers() {
        let rows = parse("title,due\nA,2027-01-01\n\n\"B\nb\",\nC,\n").unwrap();
        assert_eq!(rows.len(), 3);
        assert_eq!(rows[1].cells["title"], "B\nb");
        assert_eq!((rows[0].line, rows[1].line, rows[2].line), (2, 4, 6));
        assert!(parse("name;x\n1;2\n").is_err());
        assert!(parse("title\n\"open").is_err());
    }
}
