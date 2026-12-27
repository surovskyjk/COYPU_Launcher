//! Names: the pattern a project's containers follow, and which names and paths are safe on every system.

use crate::error::{AppError, AppResult};
use serde::Serialize;
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

pub const MAX_NAME: usize = 64;
const MAX_FIELDS: usize = 12;
const MAX_WIDTH: usize = 12;

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Field {
    pub name: String,
    /// Exactly this many characters
    pub width: Option<usize>,
}

#[derive(Debug, Clone, PartialEq)]
enum Part {
    Literal(String),
    Field(Field),
}

/// A parsed naming pattern such as `{project}-{type}-{number:4}`.
#[derive(Debug, Clone)]
pub struct Pattern(Vec<Part>);

fn bad(detail: impl Into<String>) -> AppError {
    AppError::new("bad_pattern", detail)
}

fn is_separator(c: char) -> bool {
    matches!(c, '-' | '_' | '.')
}

impl Pattern {
    pub fn parse(text: &str) -> AppResult<Self> {
        let mut parts: Vec<Part> = Vec::new();
        let mut rest = text;
        while !rest.is_empty() {
            if let Some(after) = rest.strip_prefix('{') {
                let end = after.find('}').ok_or_else(|| bad("{"))?;
                let field = Self::field(&after[..end])?;
                if matches!(parts.last(), Some(Part::Field(_))) {
                    return Err(bad(format!("}}{{{}", field.name)));
                }
                if parts.iter().any(|p| matches!(p, Part::Field(f) if f.name == field.name)) {
                    return Err(bad(field.name));
                }
                parts.push(Part::Field(field));
                rest = &after[end + 1..];
            } else {
                let end = rest.find('{').unwrap_or(rest.len());
                let literal = &rest[..end];
                if !literal.chars().all(|c| c.is_ascii_alphanumeric() || is_separator(c)) {
                    return Err(bad(literal));
                }
                // A field takes letters and digits, so what follows it must start with a separator
                if !parts.is_empty() && !literal.starts_with(is_separator) {
                    return Err(bad(literal));
                }
                parts.push(Part::Literal(literal.to_string()));
                rest = &rest[end..];
            }
        }
        let fields = parts.iter().filter(|p| matches!(p, Part::Field(_))).count();
        if fields == 0 || fields > MAX_FIELDS || text.len() > 200 {
            return Err(bad(text));
        }
        Ok(Self(parts))
    }

    fn field(text: &str) -> AppResult<Field> {
        let (name, width) = match text.split_once(':') {
            Some((n, w)) => (n, Some(w.parse::<usize>().ok().filter(|w| (1..=MAX_WIDTH).contains(w)).ok_or_else(|| bad(text))?)),
            None => (text, None),
        };
        let ok = name.len() <= 24 && name.starts_with(|c: char| c.is_ascii_lowercase()) && name.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_');
        if !ok {
            return Err(bad(text));
        }
        Ok(Field { name: name.to_string(), width })
    }

    pub fn fields(&self) -> Vec<Field> {
        self.0.iter().filter_map(|p| if let Part::Field(f) = p { Some(f.clone()) } else { None }).collect()
    }

    /// The name for the given values. `number` is filled up with zeros.
    pub fn render(&self, values: &BTreeMap<String, String>) -> AppResult<String> {
        let mut out = String::new();
        for part in &self.0 {
            match part {
                Part::Literal(l) => out.push_str(l),
                Part::Field(f) => {
                    let mut v = values.get(&f.name).map(|v| v.trim().to_string()).unwrap_or_default();
                    if f.name == "number" && !v.is_empty() && v.chars().all(|c| c.is_ascii_digit()) {
                        v = format!("{:0>width$}", v, width = f.width.unwrap_or(1));
                    }
                    if !fits(f, &v) {
                        return Err(AppError::new("bad_field", f.name.clone()));
                    }
                    out.push_str(&v);
                }
            }
        }
        if out.len() > MAX_NAME || !safe_name(&out) {
            return Err(AppError::new("bad_name", out));
        }
        Ok(out)
    }

    pub fn matches(&self, name: &str) -> bool {
        let mut rest = name;
        for part in &self.0 {
            match part {
                Part::Literal(l) => match rest.strip_prefix(l.as_str()) {
                    Some(r) => rest = r,
                    None => return false,
                },
                Part::Field(f) => {
                    let end = rest.find(|c: char| !c.is_ascii_alphanumeric()).unwrap_or(rest.len());
                    if !fits(f, &rest[..end]) {
                        return false;
                    }
                    rest = &rest[end..];
                }
            }
        }
        rest.is_empty()
    }
}

fn fits(f: &Field, v: &str) -> bool {
    !v.is_empty()
        && v.chars().all(|c| c.is_ascii_alphanumeric())
        && (f.name != "number" || v.chars().all(|c| c.is_ascii_digit()))
        && f.width.is_none_or(|w| v.len() == w)
}

/// A container name: ASCII letters, digits and separators, and safe as a file name.
pub fn safe_name(name: &str) -> bool {
    !name.is_empty() && name.len() <= MAX_NAME && name.chars().all(|c| c.is_ascii_alphanumeric() || is_separator(c)) && safe_component(name)
}

/// A character that nobody sees and that can make a name look like another one: control characters, marks that turn
/// the direction of the text (`b[U+202E]xslx.html` looks like `blmth.xlsx`), and some without a width.
pub fn deceptive(c: char) -> bool {
    c.is_control() || matches!(c, '\u{61c}' | '\u{200b}' | '\u{200e}' | '\u{200f}' | '\u{202a}'..='\u{202e}' | '\u{2060}'..='\u{2069}' | '\u{feff}')
}

/// One component of a path that means the same on Windows, Linux and macOS.
pub fn safe_component(c: &str) -> bool {
    if c.is_empty() || c.len() > 200 || c.ends_with(['.', ' ']) || c.starts_with(' ') || c == ".." {
        return false;
    }
    if c.chars().any(|c| deceptive(c) || matches!(c, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|')) {
        return false;
    }
    let stem = c.split('.').next().unwrap_or(c).trim_end().to_ascii_uppercase();
    let numbered = |p: &str| stem.strip_prefix(p).is_some_and(|n| n.chars().count() == 1 && n.chars().all(|c| c.is_ascii_digit() || matches!(c, '¹' | '²' | '³')));
    !(matches!(stem.as_str(), "CON" | "PRN" | "AUX" | "NUL" | "CONIN$" | "CONOUT$") || numbered("COM") || numbered("LPT"))
}

/// File types that can become a container, and the endings each can have: documents and data, never programs
/// or archives.
const TYPES: &[(&str, &[&str])] = &[
    ("landxml", &["xml", "landxml"]),
    ("coypu", &["coypu"]),
    ("coypuf", &["coypuf"]),
    ("coypub", &["coypub"]),
    ("ifc", &["ifc"]),
    ("csv", &["csv"]),
    ("tdu-project", &["json"]),
    ("json", &["json", "geojson"]),
    ("pdf", &["pdf"]),
    ("image", &["png", "jpg", "jpeg", "webp", "svg"]),
    ("html", &["html", "htm"]),
    ("dxf", &["dxf"]),
    ("gpkg", &["gpkg"]),
    ("xlsx", &["xlsx"]),
    ("docx", &["docx"]),
];

/// Whether a file of this name can hold this type. The type is `None` where it is not known yet.
pub fn known_type(file_name: &str, type_key: Option<&str>) -> bool {
    let Some((_, ending)) = file_name.rsplit_once('.') else { return false };
    TYPES.iter().any(|(key, endings)| type_key.is_none_or(|t| t == *key) && endings.iter().any(|e| e.eq_ignore_ascii_case(ending)))
}

/// The path of `rel` (parts separated by `/`) below `root`. Refuses unsafe parts and any symbolic link or
/// junction on the way, so a project folder that others can write to never leads outside itself.
pub fn inside(root: &Path, rel: &str) -> AppResult<PathBuf> {
    let refuse = || AppError::new("path_not_allowed", rel.to_string());
    let mut path = root.to_path_buf();
    for part in rel.split('/') {
        if !safe_component(part) {
            return Err(refuse());
        }
        path.push(part);
        if std::fs::symlink_metadata(&path).is_ok_and(|m| m.file_type().is_symlink()) {
            return Err(refuse());
        }
    }
    Ok(path)
}

/// Like [`inside`], and creates the folders that are missing.
pub fn ensure_dir(root: &Path, rel: &str) -> AppResult<PathBuf> {
    let path = inside(root, rel)?;
    std::fs::create_dir_all(&path)?;
    Ok(path)
}

/// A folder name for a project's name: keeps letters with diacritics, replaces what a file system refuses.
pub fn folder_name(name: &str) -> AppResult<String> {
    let s: String = name.trim().chars().map(|c| if deceptive(c) || matches!(c, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|') { '-' } else { c }).take(60).collect();
    let s = s.trim_matches([' ', '.']).to_string();
    if safe_component(&s) { Ok(s) } else { Err(AppError::new("bad_name", name.to_string())) }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn values(v: &[(&str, &str)]) -> BTreeMap<String, String> {
        v.iter().map(|(a, b)| (a.to_string(), b.to_string())).collect()
    }

    #[test]
    fn a_pattern_makes_and_recognises_names() {
        let p = Pattern::parse("{project}-{discipline}-{type:2}-{number:4}").unwrap();
        let name = p.render(&values(&[("project", "T092"), ("discipline", "TRK"), ("type", "M3"), ("number", "7")])).unwrap();
        assert_eq!(name, "T092-TRK-M3-0007");
        assert!(p.matches(&name));
        assert!(!p.matches("T092-TRK-M3-7"));
        assert!(!p.matches("T092-TRK-M3-0007-X"));
        assert_eq!(p.fields().len(), 4);
        for missing in [&[("project", "A")][..], &[("project", "A"), ("discipline", "B"), ("type", "ABC"), ("number", "1")], &[("project", "A/B"), ("discipline", "B"), ("type", "AB"), ("number", "1")], &[("project", "A"), ("discipline", "B"), ("type", "AB"), ("number", "x")]] {
            assert_eq!(p.render(&values(missing)).unwrap_err().code, "bad_field");
        }
    }

    #[test]
    fn patterns_that_cannot_be_read_back_are_refused() {
        for bad in ["", "plain", "{a}{b}", "{a}x{b}", "{a}-{a}", "{A}", "{a:0}", "{a:99}", "{a", "a/{b}", "{a} {b}", "{}"] {
            assert!(Pattern::parse(bad).is_err(), "{bad}");
        }
        assert!(Pattern::parse("SO.{a}-X{b}").is_ok());
    }

    #[test]
    fn unsafe_components_are_refused() {
        for bad in ["", ".", "..", "a/b", "a\\b", "C:", "a:b", "NUL", "nul.txt", "com1.xml", "a.", "a ", "a\n", "COM¹"] {
            assert!(!safe_component(bad), "{bad:?}");
        }
        for good in ["a", "P01.01", "com10", "console.xml", "Trať 092"] {
            assert!(safe_component(good), "{good}");
        }
        assert_eq!(folder_name(" Trať 092: Kralupy / Neratovice. ").unwrap(), "Trať 092- Kralupy - Neratovice");
        assert!(folder_name("...").is_err());
    }

    #[test]
    fn only_documents_and_data_are_known() {
        assert!(known_type("a.XML", Some("landxml")) && known_type("a.tdu.json", Some("tdu-project")) && known_type("a.pdf", None));
        for (name, key) in [("a.exe", None), ("a.pdf.exe", Some("pdf")), ("a.exe", Some("exe")), ("a.pdf", Some("dxf")), ("pdf", Some("pdf")), ("a.zip", None), ("a.lnk", Some("pdf"))] {
            assert!(!known_type(name, key), "{name}");
        }
    }

    #[test]
    fn paths_stay_inside_the_project() {
        let t = tempfile::tempdir().unwrap();
        assert!(inside(t.path(), "shared/A/P01/A.xml").is_ok());
        for bad in ["../x", "/etc/passwd", "shared//x", "shared/../../x", "C:/x", "a\\..\\b"] {
            assert_eq!(inside(t.path(), bad).unwrap_err().code, "path_not_allowed", "{bad}");
        }
        #[cfg(unix)]
        {
            std::os::unix::fs::symlink("/tmp", t.path().join("shared")).unwrap();
            assert!(inside(t.path(), "shared/A").is_err());
            assert!(ensure_dir(t.path(), "shared/A").is_err());
        }
        // A junction needs no special rights on Windows, so it is the likelier trap there
        #[cfg(windows)]
        {
            let outside = tempfile::tempdir().unwrap();
            let link = t.path().join("shared");
            let made = std::process::Command::new("cmd").args(["/C", "mklink", "/J"]).arg(&link).arg(outside.path()).output().unwrap();
            assert!(made.status.success() && link.is_dir(), "the junction was not made");
            assert!(inside(t.path(), "shared/A").is_err());
            assert!(ensure_dir(t.path(), "shared/A").is_err());
            assert_eq!(std::fs::read_dir(outside.path()).unwrap().count(), 0);
        }
    }
}
