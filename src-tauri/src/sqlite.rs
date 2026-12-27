//! A small read-only reader for SQLite files: enough to read a few short rows of a `.coypub` document.
//!
//! COYPU Builder's document is one SQLite database. The launcher needs one row and one short table of it, so
//! it reads the published file format directly instead of bundling a database engine. The file is untrusted:
//! every offset is checked, and pages, rows and bytes are limited. Nothing is ever written.

use crate::error::{AppError, AppResult};
use std::collections::HashMap;
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;

const MAGIC: &[u8; 16] = b"SQLite format 3\0";
/// Bytes of one row that are read. A row's large values (embedded files) come last and are not needed.
const MAX_ROW_BYTES: usize = 64 * 1024;
const MAX_PAGES: u32 = 50_000;
const MAX_DEPTH: u32 = 20;
const MAX_COLUMNS: usize = 500;
/// Longer texts of a row (embedded files) are not kept: none of the values the launcher needs is that long.
const MAX_TEXT: usize = 1024;

#[derive(Debug, Clone, PartialEq)]
pub enum Value {
    Null,
    Int(i64),
    Text(String),
    /// A real number, a blob, a long text, or a value beyond the part of the row that was read
    Other,
}

impl Value {
    pub fn text(&self) -> Option<&str> {
        match self {
            Value::Text(t) => Some(t),
            _ => None,
        }
    }

    pub fn int(&self) -> Option<i64> {
        match self {
            Value::Int(i) => Some(*i),
            _ => None,
        }
    }
}

pub type Row = HashMap<String, Value>;

pub struct Database {
    file: File,
    page_size: usize,
    usable: usize,
    pages: u32,
    budget: u32,
}

fn damaged(what: &str) -> AppError {
    AppError::new("parse", format!("SQLite: {what}"))
}

fn be16(b: &[u8], at: usize) -> AppResult<usize> {
    b.get(at..at + 2).map(|s| usize::from(u16::from_be_bytes([s[0], s[1]]))).ok_or_else(|| damaged("offset outside the page"))
}

fn be32(b: &[u8], at: usize) -> AppResult<u32> {
    b.get(at..at + 4).map(|s| u32::from_be_bytes([s[0], s[1], s[2], s[3]])).ok_or_else(|| damaged("offset outside the page"))
}

/// A variable-length integer and the position after it.
fn varint(b: &[u8], at: usize) -> AppResult<(u64, usize)> {
    let mut v: u64 = 0;
    for i in 0..9 {
        let byte = *b.get(at + i).ok_or_else(|| damaged("number cut off"))?;
        if i == 8 {
            return Ok(((v << 8) | u64::from(byte), at + 9));
        }
        v = (v << 7) | u64::from(byte & 0x7f);
        if byte & 0x80 == 0 {
            return Ok((v, at + i + 1));
        }
    }
    Err(damaged("number too long"))
}

impl Database {
    pub fn open(path: &Path) -> AppResult<Self> {
        let mut file = File::open(path)?;
        let len = file.metadata()?.len();
        let mut head = [0u8; 100];
        file.read_exact(&mut head).map_err(|_| damaged("not a database"))?;
        if &head[..16] != MAGIC {
            return Err(damaged("not a database"));
        }
        let page_size = match u16::from_be_bytes([head[16], head[17]]) {
            1 => 65_536,
            n if n >= 512 && n.is_power_of_two() => usize::from(n),
            _ => return Err(damaged("page size")),
        };
        let usable = page_size - usize::from(head[20]);
        if usable < 480 {
            return Err(damaged("page size"));
        }
        if be32(&head, 56)? > 1 {
            return Err(damaged("text encoding"));
        }
        let pages = u32::try_from(len / page_size as u64).unwrap_or(u32::MAX);
        Ok(Self { file, page_size, usable, pages, budget: MAX_PAGES })
    }

    fn page(&mut self, number: u32) -> AppResult<Vec<u8>> {
        if number == 0 || number > self.pages {
            return Err(damaged("page number"));
        }
        self.budget = self.budget.checked_sub(1).ok_or_else(|| damaged("too many pages"))?;
        self.file.seek(SeekFrom::Start(u64::from(number - 1) * self.page_size as u64))?;
        let mut buf = vec![0u8; self.page_size];
        self.file.read_exact(&mut buf)?;
        Ok(buf)
    }

    /// The first `MAX_ROW_BYTES` bytes of the payload of a leaf cell.
    fn payload(&mut self, page: &[u8], cell: usize) -> AppResult<Vec<u8>> {
        let (size, at) = varint(page, cell)?;
        let (_rowid, at) = varint(page, at)?;
        let size = usize::try_from(size).map_err(|_| damaged("row size"))?;
        let max_local = self.usable - 35;
        let local = if size <= max_local {
            size
        } else {
            let min_local = (self.usable - 12) * 32 / 255 - 23;
            let k = min_local + (size - min_local) % (self.usable - 4);
            if k <= max_local { k } else { min_local }
        };
        let end = at.checked_add(local).filter(|e| *e <= self.usable).ok_or_else(|| damaged("row outside the page"))?;
        let mut out = page[at..end].to_vec();
        if local < size {
            let wanted = size.min(MAX_ROW_BYTES);
            let mut next = be32(page, end)?;
            while out.len() < wanted {
                let overflow = self.page(next)?;
                let take = (size - out.len()).min(self.usable - 4);
                out.extend_from_slice(&overflow[4..4 + take]);
                next = be32(&overflow, 0)?;
            }
        }
        out.truncate(MAX_ROW_BYTES);
        Ok(out)
    }

    /// The rows of the table b-tree rooted at `root`, in order, at most `limit`.
    fn rows(&mut self, root: u32, limit: usize, max_text: usize) -> AppResult<Vec<Vec<Value>>> {
        let mut out = Vec::new();
        self.walk(root, 0, limit, max_text, &mut out)?;
        Ok(out)
    }

    fn walk(&mut self, number: u32, depth: u32, limit: usize, max_text: usize, out: &mut Vec<Vec<Value>>) -> AppResult<()> {
        if depth > MAX_DEPTH {
            return Err(damaged("tree too deep"));
        }
        let page = self.page(number)?;
        let head = if number == 1 { 100 } else { 0 };
        let kind = page[head];
        let cells = be16(&page, head + 3)?;
        let pointers = head + if kind == 5 { 12 } else { 8 };
        for i in 0..cells {
            if out.len() >= limit {
                return Ok(());
            }
            let cell = be16(&page, pointers + 2 * i)?;
            match kind {
                5 => {
                    let child = be32(&page, cell)?;
                    self.walk(child, depth + 1, limit, max_text, out)?;
                }
                13 => {
                    let payload = self.payload(&page, cell)?;
                    out.push(record(&payload, max_text)?);
                }
                _ => return Err(damaged("not a table page")),
            }
        }
        if kind == 5 {
            let last = be32(&page, head + 8)?;
            self.walk(last, depth + 1, limit, max_text, out)?;
        }
        Ok(())
    }

    /// Rows of the table `name` as column → value, at most `limit`; `None` when there is no such table.
    pub fn table(&mut self, name: &str, limit: usize) -> AppResult<Option<Vec<Row>>> {
        // sqlite_schema: type, name, tbl_name, rootpage, sql
        for entry in self.rows(1, 1000, MAX_ROW_BYTES)? {
            let is_table = entry.first().and_then(Value::text) == Some("table") && entry.get(1).and_then(Value::text) == Some(name);
            if !is_table {
                continue;
            }
            let root = entry.get(3).and_then(Value::int).and_then(|r| u32::try_from(r).ok()).ok_or_else(|| damaged("table root"))?;
            let columns = columns_of(entry.get(4).and_then(Value::text).ok_or_else(|| damaged("table definition"))?);
            let rows = self.rows(root, limit, MAX_TEXT)?;
            return Ok(Some(rows.into_iter().map(|r| columns.iter().cloned().zip(r).collect()).collect()));
        }
        Ok(None)
    }
}

/// Decode one record. A value that lies beyond the bytes at hand becomes `Other`.
fn record(b: &[u8], max_text: usize) -> AppResult<Vec<Value>> {
    let (head_len, mut at) = varint(b, 0)?;
    let head_len = usize::try_from(head_len).ok().filter(|n| *n <= b.len()).ok_or_else(|| damaged("row header"))?;
    let mut body = head_len;
    let mut out = Vec::new();
    while at < head_len {
        if out.len() >= MAX_COLUMNS {
            return Err(damaged("too many columns"));
        }
        let (serial, next) = varint(b, at)?;
        at = next;
        let size = match serial {
            0 | 8 | 9 => 0,
            1..=4 => serial as usize,
            5 => 6,
            6 | 7 => 8,
            10 | 11 => return Err(damaged("value type")),
            n => usize::try_from((n - 12) / 2).map_err(|_| damaged("value size"))?,
        };
        let end = body.checked_add(size).ok_or_else(|| damaged("value size"))?;
        let bytes = b.get(body..end);
        body = end;
        out.push(match (serial, bytes) {
            (0, _) => Value::Null,
            (8, _) => Value::Int(0),
            (9, _) => Value::Int(1),
            (1..=6, Some(s)) => {
                let negative = s[0] & 0x80 != 0;
                Value::Int(s.iter().fold(if negative { -1 } else { 0 }, |v: i64, x| (v << 8) | i64::from(*x)))
            }
            (n, Some(s)) if n >= 13 && n % 2 == 1 && s.len() <= max_text => Value::Text(String::from_utf8_lossy(s).into_owned()),
            _ => Value::Other,
        });
    }
    Ok(out)
}

/// The column names of a `CREATE TABLE` statement, in the order the rows store them.
fn columns_of(sql: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut depth = 0;
    let mut quote: Option<char> = None;
    let mut part = String::new();
    for c in sql.chars() {
        if let Some(q) = quote {
            if c == q {
                quote = None;
            }
            part.push(c);
            continue;
        }
        match c {
            '\'' | '"' | '`' => quote = Some(c),
            '(' => {
                depth += 1;
                if depth == 1 {
                    part.clear();
                    continue;
                }
            }
            ')' => {
                depth -= 1;
                if depth == 0 {
                    break;
                }
            }
            ',' if depth == 1 => {
                out.extend(column_name(&part));
                part.clear();
                continue;
            }
            _ => {}
        }
        part.push(c);
    }
    out.extend(column_name(&part));
    out
}

fn column_name(definition: &str) -> Option<String> {
    let first = definition.split_whitespace().next()?;
    // `PRIMARY KEY (a, b)` or `CHECK(…)` at the end of the list is a rule, not a column
    let word = first.split('(').next().unwrap_or(first).to_ascii_uppercase();
    if matches!(word.as_str(), "PRIMARY" | "UNIQUE" | "CHECK" | "FOREIGN" | "CONSTRAINT") {
        return None;
    }
    Some(first.trim_matches(|c| matches!(c, '"' | '`' | '\'' | '[' | ']')).to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    pub fn fixture(name: &str) -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures").join(name)
    }

    #[test]
    fn reads_rows_across_pages_and_long_rows() {
        let mut db = Database::open(&fixture("demo.coypub")).unwrap();
        let project = db.table("project", 1).unwrap().unwrap();
        assert_eq!(project[0]["name"].text(), Some("Demo line"));
        assert_eq!(project[0]["schema_version"].int(), Some(3));
        // columns that were added with ALTER TABLE come last
        assert_eq!(project[0]["revision"].int(), Some(300));
        let files = db.table("source_file", 1000).unwrap().unwrap();
        assert_eq!(files.len(), 60, "the table spans several pages");
        assert_eq!(files.iter().filter(|f| f["storage"].text() == Some("linked")).count(), 1);
        assert_eq!(files[59]["name"].text(), Some("file 59.xml"));
        assert_eq!(files[0]["companion_of"], Value::Null);
        assert!(db.table("no_such_table", 1).unwrap().is_none());
        assert_eq!(db.table("source_file", 5).unwrap().unwrap().len(), 5);
    }

    #[test]
    fn a_damaged_file_gives_an_error_and_never_a_panic() {
        let good = std::fs::read(fixture("demo.coypub")).unwrap();
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("x.coypub");
        for cut in [0, 50, 100, 600, good.len() / 2] {
            std::fs::write(&path, &good[..cut]).unwrap();
            let _ = Database::open(&path).and_then(|mut d| d.table("project", 1));
        }
        // flip bytes all over the file; any answer is fine as long as there is one
        for i in (0..good.len()).step_by(37) {
            let mut bad = good.clone();
            bad[i] ^= 0xff;
            std::fs::write(&path, &bad).unwrap();
            let _ = Database::open(&path).and_then(|mut d| d.table("source_file", 1000));
            let _ = Database::open(&path).and_then(|mut d| d.table("project", 1));
        }
        std::fs::write(&path, b"plain text, not a database").unwrap();
        assert!(Database::open(&path).is_err());
    }

    #[test]
    fn a_row_cannot_take_much_memory() {
        // header length, then one serial type per column
        let mut wide = vec![0x83, 0x72];
        wide.extend(std::iter::repeat_n(8u8, 496));
        assert_eq!(record(&wide, 10).unwrap().len(), 496);
        let mut wider = vec![0x84, 0x59];
        wider.extend(std::iter::repeat_n(8u8, 599));
        assert!(record(&wider, 10).is_err());
        let text = [3, 13 + 2 * 3, 13 + 2 * 4, b'a', b'b', b'c', b'd', b'e', b'f', b'g'];
        assert_eq!(record(&text, 3).unwrap(), [Value::Text("abc".into()), Value::Other]);
    }

    #[test]
    fn column_names_skip_table_rules() {
        let sql = "CREATE TABLE t ( id TEXT PRIMARY KEY, \"order\" INTEGER NOT NULL DEFAULT (1+2), k TEXT CHECK (k IN ('a,b', 'c')), PRIMARY KEY (id, k), CHECK ((k = 'x') = (id IS NOT NULL)))";
        assert_eq!(columns_of(sql), ["id", "order", "k"]);
    }

    /// `COYPUB_SAMPLE=<file> cargo test real_coypub` reads a document COYPU Builder saved.
    #[test]
    fn real_coypub_sample_if_configured() {
        let Ok(p) = std::env::var("COYPUB_SAMPLE") else { return };
        let mut db = Database::open(Path::new(&p)).unwrap();
        let row = &db.table("project", 1).unwrap().unwrap()[0];
        assert_eq!(row["app"].text(), Some("coypu-builder"));
        assert!(db.table("source_file", 1000).unwrap().is_some());
    }
}
