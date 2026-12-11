//! A small XML tree for BCF files, read with hard limits. Document type declarations are refused, so an
//! imported file cannot define entities ("billion laughs") or point to external resources; only the five
//! predefined entities and character references are accepted.

use crate::error::{AppError, AppResult};
use quick_xml::events::{BytesStart, Event};
use quick_xml::reader::Reader;
use quick_xml::XmlVersion;

const MAX_DEPTH: usize = 32;
const MAX_NODES: usize = 50_000;

#[derive(Debug, Default, Clone)]
pub struct Node {
    pub name: String,
    pub attrs: Vec<(String, String)>,
    pub children: Vec<Node>,
    pub text: String,
}

impl Node {
    pub fn attr(&self, name: &str) -> Option<&str> {
        self.attrs.iter().find(|(k, _)| k == name).map(|(_, v)| v.as_str())
    }

    pub fn child(&self, name: &str) -> Option<&Node> {
        self.children.iter().find(|c| c.name == name)
    }

    pub fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a Node> + 'a {
        self.children.iter().filter(move |c| c.name == name)
    }

    /// Trimmed text of a child element, `None` when missing or blank.
    pub fn text_of(&self, name: &str) -> Option<String> {
        self.child(name).map(|c| c.text.trim().to_string()).filter(|t| !t.is_empty())
    }
}

fn local(e: &BytesStart) -> String {
    e.local_name().as_ref().to_string()
}

fn start(e: &BytesStart) -> AppResult<Node> {
    let mut attrs = Vec::new();
    for a in e.attributes() {
        let a = a.map_err(|x| AppError::new("bad_bcf", x.to_string()))?;
        let key = a.key.local_name().as_ref().to_string();
        let value = a.normalized_value(XmlVersion::Implicit1_0).map_err(|x| AppError::new("bad_bcf", x.to_string()))?.into_owned();
        attrs.push((key, value));
    }
    Ok(Node { name: local(e), attrs, ..Node::default() })
}

pub fn parse(bytes: &[u8]) -> AppResult<Node> {
    let mut reader = Reader::from_reader(bytes);
    reader.config_mut().trim_text(false);
    let mut stack: Vec<Node> = Vec::new();
    let mut root: Option<Node> = None;
    let mut nodes = 0usize;
    let mut buf = Vec::new();
    loop {
        let ev = reader.read_event_into(&mut buf).map_err(|e| AppError::new("bad_bcf", e.to_string()))?;
        match ev {
            Event::DocType(_) => return Err(AppError::new("bad_bcf", "document type declarations are not accepted")),
            Event::Start(e) => {
                nodes += 1;
                if stack.len() >= MAX_DEPTH || nodes > MAX_NODES {
                    return Err(AppError::new("bad_bcf", "XML nested too deep or too large"));
                }
                stack.push(start(&e)?);
            }
            Event::Empty(e) => {
                nodes += 1;
                if nodes > MAX_NODES {
                    return Err(AppError::new("bad_bcf", "XML too large"));
                }
                let n = start(&e)?;
                match stack.last_mut() {
                    Some(parent) => parent.children.push(n),
                    None if root.is_none() => root = Some(n),
                    None => return Err(AppError::new("bad_bcf", "more than one root element")),
                }
            }
            Event::End(_) => {
                let n = stack.pop().ok_or_else(|| AppError::new("bad_bcf", "unbalanced XML"))?;
                match stack.last_mut() {
                    Some(parent) => parent.children.push(n),
                    None if root.is_none() => root = Some(n),
                    None => return Err(AppError::new("bad_bcf", "more than one root element")),
                }
            }
            Event::Text(t) => {
                if let Some(n) = stack.last_mut() {
                    n.text.push_str(&t.xml10_content());
                }
            }
            Event::CData(c) => {
                if let Some(n) = stack.last_mut() {
                    n.text.push_str(&c.into_inner());
                }
            }
            Event::GeneralRef(r) => {
                let ch = if r.is_char_ref() {
                    r.resolve_char_ref().ok().flatten().ok_or_else(|| AppError::new("bad_bcf", "invalid character reference"))?
                } else {
                    match r.as_ref() {
                        "amp" => '&',
                        "lt" => '<',
                        "gt" => '>',
                        "quot" => '"',
                        "apos" => '\'',
                        _ => return Err(AppError::new("bad_bcf", "unknown entity")),
                    }
                };
                if let Some(n) = stack.last_mut() {
                    n.text.push(ch);
                }
            }
            Event::Eof => break,
            _ => {}
        }
        buf.clear();
    }
    if !stack.is_empty() {
        return Err(AppError::new("bad_bcf", "unexpected end of XML"));
    }
    root.ok_or_else(|| AppError::new("bad_bcf", "empty XML"))
}

/// Escape text for element content and attribute values.
pub fn esc(s: &str) -> String {
    quick_xml::escape::escape(s).into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_text_entities_and_attributes() {
        let n = parse(br#"<?xml version="1.0"?><a x="1 &amp; 2"><b>A &lt;&#x10D;&gt; &amp; B</b><c/><b><![CDATA[<raw>]]></b></a>"#).unwrap();
        assert_eq!(n.name, "a");
        assert_eq!(n.attr("x"), Some("1 & 2"));
        assert_eq!(n.text_of("b").as_deref(), Some("A <č> & B"));
        assert_eq!(n.all("b").nth(1).unwrap().text, "<raw>");
    }

    #[test]
    fn refuses_dtds_and_unknown_entities() {
        let bomb = br#"<?xml version="1.0"?><!DOCTYPE l [<!ENTITY a "aaaa"><!ENTITY b "&a;&a;">]><l>&b;</l>"#;
        assert!(parse(bomb).is_err());
        let ext = br#"<?xml version="1.0"?><!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><x>&e;</x>"#;
        assert!(parse(ext).is_err());
        assert!(parse(b"<x>&nbsp;</x>").is_err());
        let deep = "<a>".repeat(40) + &"</a>".repeat(40);
        assert!(parse(deep.as_bytes()).is_err());
    }
}
