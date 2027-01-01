//! Read-only previews of the files the COYPU tools exchange.
//!
//! Each reader extracts just enough to draw a plan view and list key facts; nothing is modified and
//! nothing leaves the computer.

use crate::error::{AppError, AppResult};
use quick_xml::events::{BytesStart, Event};
use quick_xml::XmlVersion;
use quick_xml::reader::Reader;
use serde::Serialize;
use std::fs;
use std::io::{BufReader, Read};
use std::path::Path;

const MAX_XML_BYTES: u64 = 512 * 1024 * 1024;
const MAX_JSON_BYTES: u64 = 256 * 1024 * 1024;
const MAX_IMAGE_BYTES: u64 = 20 * 1024 * 1024;
const MAX_TEXT_BYTES: usize = 256 * 1024;
const MAX_PLOT_POINTS: usize = 20_000;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileInfo {
    pub name: String,
    pub path: String,
    pub bytes: u64,
    pub modified: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum Preview {
    #[serde(rename_all = "camelCase")]
    LandXml { info: FileInfo, application: Option<String>, coordinate_system: Option<String>, linear_unit: Option<String>, alignments: Vec<AlignmentPreview> },
    #[serde(rename_all = "camelCase")]
    CoypuProject { info: FileInfo, application: Option<String>, format_version: Option<i64>, saved_at: Option<String>, metadata: Vec<(String, String)>, line: Option<LinePreview>, has_karto_dataset: bool },
    #[serde(rename_all = "camelCase")]
    FeederProject { info: FileInfo, version: Option<String>, app_version: Option<String>, project_name: Option<String>, work_epsg: Option<String>, step: Option<i64>, reference: Vec<[f64; 2]>, tangent_polygon: Vec<[f64; 2]>, pis: Vec<PiPreview> },
    #[serde(rename_all = "camelCase")]
    Table { info: FileInfo, delimiter: String, headers: Vec<String>, rows: Vec<Vec<String>>, total_rows: usize },
    #[serde(rename_all = "camelCase")]
    Json { info: FileInfo, summary: Vec<(String, String)>, text: String, truncated: bool },
    #[serde(rename_all = "camelCase")]
    Image { info: FileInfo, mime: String, data_base64: String },
    #[serde(rename_all = "camelCase")]
    Text { info: FileInfo, text: String, truncated: bool },
    #[serde(rename_all = "camelCase")]
    Other { info: FileInfo, type_key: String },
}

#[derive(Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AlignmentPreview {
    pub name: String,
    pub length: Option<f64>,
    pub sta_start: Option<f64>,
    pub counts: ElementCounts,
    pub min_radius: Option<f64>,
    /// Plan view: (easting, northing, element type 0 = line, 1 = spiral, 2 = curve)
    pub plan: Vec<[f64; 3]>,
    /// Curvature: (distance from the start in metres, 1/radius; right curves positive), linear between two points
    pub curvature: Vec<[f64; 2]>,
    /// Vertical profile: PVI (station, elevation)
    pub profile: Vec<[f64; 2]>,
    pub profile_name: Option<String>,
}

#[derive(Debug, Default, Serialize)]
pub struct ElementCounts {
    pub lines: u32,
    pub spirals: u32,
    pub curves: u32,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LinePreview {
    pub number: Option<String>,
    pub name: Option<String>,
    pub category: Option<String>,
    pub length_km: Option<f64>,
    pub lat_lon: Vec<[f64; 2]>,
    pub stops: Vec<StopPreview>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StopPreview {
    pub name: String,
    pub km: Option<f64>,
    pub lat: Option<f64>,
    pub lon: Option<f64>,
}

#[derive(Debug, Serialize)]
pub struct PiPreview {
    pub x: f64,
    pub y: f64,
    pub radius: f64,
}

pub fn file_info(path: &Path) -> AppResult<FileInfo> {
    let meta = fs::metadata(path)?;
    if !meta.is_file() {
        return Err(AppError::new("not_a_file", path.display().to_string()));
    }
    Ok(FileInfo {
        name: path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default(),
        path: path.display().to_string(),
        bytes: meta.len(),
        modified: meta.modified().ok().map(iso_time),
    })
}

pub fn iso_time(t: std::time::SystemTime) -> String {
    let secs = t.duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    let days = secs / 86_400;
    let (y, m, d) = civil_from_days(days as i64);
    let rem = secs % 86_400;
    format!("{y:04}-{m:02}-{d:02}T{:02}:{:02}:{:02}Z", rem / 3600, (rem % 3600) / 60, rem % 60)
}

// Howard Hinnant's days → civil date conversion (UTC)
fn civil_from_days(z: i64) -> (i64, u32, u32) {
    let z = z + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    (yoe + era * 400 + i64::from(m <= 2), m, d)
}

/// Which preview a file gets, from its name and (for XML) its first bytes.
pub fn type_key(path: &Path) -> String {
    let name = path.file_name().map(|n| n.to_string_lossy().to_ascii_lowercase()).unwrap_or_default();
    let ext = path.extension().map(|e| e.to_string_lossy().to_ascii_lowercase()).unwrap_or_default();
    if name.ends_with(".tdu.json") {
        return "tdu-project".into();
    }
    match ext.as_str() {
        "coypu" => "coypu".into(),
        "coypuf" => "coypuf".into(),
        "coypub" => "coypub".into(),
        "xml" | "landxml" => {
            if sniff(path, 4096).is_some_and(|head| head.contains("<LandXML")) {
                "landxml".into()
            } else {
                "xml".into()
            }
        }
        "csv" => "csv".into(),
        "json" | "geojson" => "json".into(),
        "png" | "jpg" | "jpeg" | "webp" | "svg" => "image".into(),
        "pdf" => "pdf".into(),
        "html" | "htm" => "html".into(),
        "txt" | "md" | "log" => "text".into(),
        "ifc" | "dxf" | "gpkg" | "shp" | "zip" | "xlsx" | "docx" => ext,
        _ => "other".into(),
    }
}

fn sniff(path: &Path, n: usize) -> Option<String> {
    let mut buf = vec![0u8; n];
    let mut f = fs::File::open(path).ok()?;
    let len = f.read(&mut buf).ok()?;
    Some(String::from_utf8_lossy(&buf[..len]).into_owned())
}

pub fn preview(path: &Path) -> AppResult<Preview> {
    let info = file_info(path)?;
    let key = type_key(path);
    match key.as_str() {
        "landxml" => landxml(path, info),
        "coypu" => coypu_project(path, info),
        "coypuf" => feeder_project(path, info),
        "csv" => table(path, info),
        "json" | "tdu-project" => json(path, info),
        "image" => image(path, info),
        "text" | "xml" => text(path, info),
        _ => Ok(Preview::Other { info, type_key: key }),
    }
}

// ---------------------------------------------------------------- LandXML

fn attr(e: &BytesStart, name: &[u8]) -> Option<String> {
    e.attributes()
        .flatten()
        .find(|a| a.key.as_ref().as_bytes() == name)
        .and_then(|a| a.normalized_value(XmlVersion::Implicit1_0).ok().map(|v| v.into_owned()))
}

fn attr_f(e: &BytesStart, name: &[u8]) -> Option<f64> {
    attr(e, name).and_then(|v| v.trim().parse().ok())
}

fn local_name(e: &BytesStart) -> Vec<u8> {
    e.local_name().as_ref().as_bytes().to_vec()
}

/// LandXML writes "northing easting". S-JTSK files sometimes carry positive Křovák values (X, Y), which
/// map to E = −Y, N = −X; everything else is taken as written.
fn point(text: &str, krovak_positive: bool) -> Option<[f64; 2]> {
    let mut it = text.split_whitespace().map(|t| t.parse::<f64>());
    let n = it.next()?.ok()?;
    let e = it.next()?.ok()?;
    if krovak_positive && n > 0.0 && e > 0.0 {
        Some([-e, -n])
    } else {
        Some([e, n])
    }
}

#[derive(Default)]
struct Element {
    kind: u8,
    start: Option<[f64; 2]>,
    end: Option<[f64; 2]>,
    center: Option<[f64; 2]>,
    pi: Option<[f64; 2]>,
    radius: Option<f64>,
    /// Radii at the ends of a spiral; infinite where it meets a straight
    spiral_radii: [Option<f64>; 2],
    length: Option<f64>,
    rot_cw: bool,
}

/// The angle an arc turns, in radians, positive to the left.
fn sweep(el: &Element, s: [f64; 2], e: [f64; 2], c: [f64; 2]) -> f64 {
    let a = ((e[1] - c[1]).atan2(e[0] - c[0]) - (s[1] - c[1]).atan2(s[0] - c[0])).rem_euclid(std::f64::consts::TAU);
    if el.rot_cw && a > 0.0 {
        a - std::f64::consts::TAU
    } else {
        a
    }
}

fn element_length(el: &Element) -> f64 {
    let measured = || {
        let (s, e) = (el.start?, el.end?);
        match (el.kind, el.center, el.radius) {
            (2, Some(c), Some(r)) => Some(sweep(el, s, e, c).abs() * r),
            _ => Some((e[0] - s[0]).hypot(e[1] - s[1])),
        }
    };
    el.length.or_else(measured).filter(|l| l.is_finite() && *l > 0.0).unwrap_or(0.0)
}

fn element_curvature(el: &Element, out: &mut Vec<[f64; 2]>) {
    let side = if el.rot_cw { 1.0 } else { -1.0 };
    let k = |r: Option<f64>| r.filter(|r| r.is_finite() && *r > 0.0).map_or(0.0, |r| side / r);
    let [k0, k1] = match el.kind {
        0 => [0.0, 0.0],
        1 => el.spiral_radii.map(k),
        _ => [k(el.radius); 2],
    };
    let from = out.last().map_or(0.0, |p| p[0]);
    for p in [[from, k0], [from + element_length(el), k1]] {
        if out.last() != Some(&p) {
            out.push(p);
        }
    }
}

fn element_points(el: &Element, out: &mut Vec<[f64; 3]>) {
    let (Some(s), Some(e)) = (el.start, el.end) else { return };
    let k = f64::from(el.kind);
    match el.kind {
        2 => {
            if let Some(c) = el.center {
                let a0 = (s[1] - c[1]).atan2(s[0] - c[0]);
                let r = ((s[0] - c[0]).hypot(s[1] - c[1]) + (e[0] - c[0]).hypot(e[1] - c[1])) / 2.0;
                let sweep = sweep(el, s, e, c);
                let n = ((sweep.abs() * r / 5.0).ceil() as usize).clamp(2, 200);
                for i in 0..=n {
                    let a = a0 + sweep * (i as f64) / (n as f64);
                    out.push([c[0] + r * a.cos(), c[1] + r * a.sin(), k]);
                }
                return;
            }
            out.push([s[0], s[1], k]);
            out.push([e[0], e[1], k]);
        }
        1 => {
            // Schematic: a quadratic Bézier through the spiral's PI follows the clothoid closely enough to see
            if let Some(p) = el.pi {
                for i in 0..=24 {
                    let t = f64::from(i) / 24.0;
                    let u = 1.0 - t;
                    out.push([u * u * s[0] + 2.0 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2.0 * u * t * p[1] + t * t * e[1], k]);
                }
                return;
            }
            out.push([s[0], s[1], k]);
            out.push([e[0], e[1], k]);
        }
        _ => {
            out.push([s[0], s[1], k]);
            out.push([e[0], e[1], k]);
        }
    }
}

fn thin<T: Copy>(v: Vec<T>, max: usize) -> Vec<T> {
    if v.len() <= max {
        return v;
    }
    let step = v.len().div_ceil(max);
    let last = *v.last().unwrap();
    let mut out: Vec<T> = v.into_iter().step_by(step).collect();
    out.push(last);
    out
}

/// Application, coordinate system, linear unit and the alignments of a LandXML file.
pub type LandXmlParts = (Option<String>, Option<String>, Option<String>, Vec<AlignmentPreview>);

pub fn landxml_from_reader<R: std::io::BufRead>(src: R) -> AppResult<LandXmlParts> {
    let mut reader = Reader::from_reader(src);
    reader.config_mut().trim_text(true);
    let mut buf = Vec::new();
    let mut application = None;
    let mut crs: Option<String> = None;
    let mut unit = None;
    let mut alignments: Vec<AlignmentPreview> = Vec::new();
    let mut current: Option<AlignmentPreview> = None;
    let mut element: Option<Element> = None;
    let mut point_tag: Option<Vec<u8>> = None;
    let mut in_profile = false;
    let mut pvi_tag = false;
    let mut krovak = false;

    loop {
        match reader.read_event_into(&mut buf)? {
            Event::Start(e) | Event::Empty(e) => {
                let name = local_name(&e);
                match name.as_slice() {
                    b"Application" => {
                        application = Some(format!("{} {}", attr(&e, b"name").unwrap_or_default(), attr(&e, b"version").unwrap_or_default()).trim().to_string());
                    }
                    b"CoordinateSystem" => {
                        let label = attr(&e, b"epsgCode").map(|c| format!("EPSG:{c}")).or_else(|| attr(&e, b"name")).or_else(|| attr(&e, b"horizontalCoordinateSystemName"));
                        let all = format!("{:?} {:?} {:?}", attr(&e, b"epsgCode"), attr(&e, b"name"), attr(&e, b"desc"));
                        krovak = all.contains("5514") || all.to_ascii_lowercase().contains("krovak") || all.contains("JTSK");
                        crs = label;
                    }
                    b"Metric" | b"Imperial" => unit = attr(&e, b"linearUnit"),
                    b"Alignment" => {
                        current = Some(AlignmentPreview {
                            name: attr(&e, b"name").unwrap_or_default(),
                            length: attr_f(&e, b"length"),
                            sta_start: attr_f(&e, b"staStart"),
                            ..Default::default()
                        });
                    }
                    b"Line" | b"Spiral" | b"Curve" if current.is_some() && !in_profile => {
                        let kind = match name.as_slice() {
                            b"Line" => 0,
                            b"Spiral" => 1,
                            _ => 2,
                        };
                        if let Some(a) = current.as_mut() {
                            match kind {
                                0 => a.counts.lines += 1,
                                1 => a.counts.spirals += 1,
                                _ => {
                                    a.counts.curves += 1;
                                    if let Some(r) = attr_f(&e, b"radius").filter(|r| r.is_finite() && *r > 0.0) {
                                        a.min_radius = Some(a.min_radius.map_or(r, |m: f64| m.min(r)));
                                    }
                                }
                            }
                        }
                        element = Some(Element {
                            kind,
                            radius: attr_f(&e, b"radius"),
                            spiral_radii: [attr_f(&e, b"radiusStart"), attr_f(&e, b"radiusEnd")],
                            length: attr_f(&e, b"length"),
                            rot_cw: attr(&e, b"rot").as_deref() == Some("cw"),
                            ..Default::default()
                        });
                    }
                    b"Start" | b"End" | b"Center" | b"PI" if element.is_some() => point_tag = Some(name),
                    b"Profile" => {
                        in_profile = true;
                        if let Some(a) = current.as_mut() {
                            a.profile_name = attr(&e, b"name");
                        }
                    }
                    b"ProfAlign" if in_profile => {
                        if let Some(a) = current.as_mut() {
                            if a.profile_name.is_none() {
                                a.profile_name = attr(&e, b"name");
                            }
                        }
                    }
                    b"PVI" | b"ParaCurve" | b"CircCurve" | b"UnsymParaCurve" if in_profile => pvi_tag = true,
                    _ => {}
                }
            }
            Event::Text(t) => {
                let text: String = t.as_ref().to_string();
                if let (Some(tag), Some(el)) = (point_tag.as_ref(), element.as_mut()) {
                    let p = point(&text, krovak);
                    match tag.as_slice() {
                        b"Start" => el.start = p,
                        b"End" => el.end = p,
                        b"Center" => el.center = p,
                        b"PI" => el.pi = p,
                        _ => {}
                    }
                } else if pvi_tag {
                    let mut it = text.split_whitespace().map(|t| t.parse::<f64>());
                    if let (Some(Ok(s)), Some(Ok(z))) = (it.next(), it.next()) {
                        if let Some(a) = current.as_mut() {
                            a.profile.push([s, z]);
                        }
                    }
                }
            }
            Event::End(e) => {
                let name = e.local_name().as_ref().as_bytes().to_vec();
                match name.as_slice() {
                    b"Start" | b"End" | b"Center" | b"PI" => point_tag = None,
                    b"Line" | b"Spiral" | b"Curve" if !in_profile => {
                        if let (Some(el), Some(a)) = (element.take(), current.as_mut()) {
                            element_points(&el, &mut a.plan);
                            element_curvature(&el, &mut a.curvature);
                        }
                    }
                    b"PVI" | b"ParaCurve" | b"CircCurve" | b"UnsymParaCurve" => pvi_tag = false,
                    b"Profile" => in_profile = false,
                    b"Alignment" => {
                        if let Some(mut a) = current.take() {
                            a.plan = thin(a.plan, MAX_PLOT_POINTS);
                            a.curvature = thin(a.curvature, MAX_PLOT_POINTS);
                            a.profile = thin(a.profile, MAX_PLOT_POINTS);
                            alignments.push(a);
                        }
                    }
                    _ => {}
                }
            }
            Event::Eof => break,
            _ => {}
        }
        buf.clear();
    }
    Ok((application, crs, unit, alignments))
}

fn landxml(path: &Path, info: FileInfo) -> AppResult<Preview> {
    if info.bytes > MAX_XML_BYTES {
        return Err(AppError::new("too_large", "file is too large to preview"));
    }
    let reader = BufReader::new(fs::File::open(path)?);
    let (application, coordinate_system, linear_unit, alignments) = landxml_from_reader(reader)?;
    Ok(Preview::LandXml { info, application, coordinate_system, linear_unit, alignments })
}

// ---------------------------------------------------------------- COYPU project (.coypu = ZIP with project.json)

fn read_zip_json(zip: &mut zip::ZipArchive<fs::File>, name: &str) -> AppResult<Option<serde_json::Value>> {
    let Ok(entry) = zip.by_name(name) else { return Ok(None) };
    if entry.size() > MAX_JSON_BYTES {
        return Err(AppError::new("too_large", format!("{name} is too large to preview")));
    }
    let mut s = String::new();
    entry.take(MAX_JSON_BYTES).read_to_string(&mut s)?;
    Ok(Some(parse_json_lenient(&s)?))
}

/// Parse JSON as Python's `json` module writes it: `NaN`, `Infinity` and `-Infinity` outside strings
/// become `null` (COYPU stores unbounded values that way).
pub fn parse_json_lenient(text: &str) -> serde_json::Result<serde_json::Value> {
    match serde_json::from_str(text) {
        Ok(v) => Ok(v),
        Err(e) if text.contains("NaN") || text.contains("Infinity") => serde_json::from_str(&replace_non_finite(text)).map_err(|_| e),
        Err(e) => Err(e),
    }
}

fn replace_non_finite(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let (mut in_str, mut escaped) = (false, false);
    let mut rest = text;
    while let Some(c) = rest.chars().next() {
        if in_str {
            if escaped {
                escaped = false;
            } else if c == '\\' {
                escaped = true;
            } else if c == '"' {
                in_str = false;
            }
        } else if c == '"' {
            in_str = true;
        } else {
            let token = ["-Infinity", "Infinity", "NaN"].into_iter().find(|t| rest.starts_with(t));
            if let Some(t) = token {
                out.push_str("null");
                rest = &rest[t.len()..];
                continue;
            }
        }
        out.push(c);
        rest = &rest[c.len_utf8()..];
    }
    out
}

fn str_of(v: &serde_json::Value, key: &str) -> Option<String> {
    match v.get(key)? {
        serde_json::Value::String(s) if !s.trim().is_empty() => Some(s.clone()),
        serde_json::Value::Number(n) => Some(n.to_string()),
        _ => None,
    }
}

fn f64_list(v: Option<&serde_json::Value>) -> Vec<f64> {
    v.and_then(|x| x.as_array()).map(|a| a.iter().map(|x| x.as_f64().unwrap_or(f64::NAN)).collect()).unwrap_or_default()
}

fn coypu_project(path: &Path, info: FileInfo) -> AppResult<Preview> {
    let mut zip = zip::ZipArchive::new(fs::File::open(path)?)?;
    let project = read_zip_json(&mut zip, "project.json")?.ok_or_else(|| AppError::new("parse", "project.json missing"))?;
    let application = project.get("application").map(|a| format!("{} {}", str_of(a, "name").unwrap_or_default(), str_of(a, "version").unwrap_or_default()).trim().to_string());
    let mut metadata = Vec::new();
    if let Some(serde_json::Value::Object(m)) = project.get("projectMetadata") {
        for (k, v) in m {
            let text = match v {
                serde_json::Value::String(s) => s.clone(),
                serde_json::Value::Number(n) => n.to_string(),
                serde_json::Value::Bool(b) => b.to_string(),
                _ => continue,
            };
            if !text.trim().is_empty() && text.len() < 300 {
                metadata.push((k.clone(), text));
            }
        }
    }
    let karto_entry = project.get("kartoDataset").and_then(|k| str_of(k, "entryName")).unwrap_or_else(|| "karto/dataset.json".into());
    let karto = read_zip_json(&mut zip, &karto_entry)?;
    let line = karto.as_ref().map(|ds| {
        let l = ds.get("line").cloned().unwrap_or_default();
        let c = ds.get("centerline");
        let lat = f64_list(c.and_then(|c| c.get("lat")));
        let lon = f64_list(c.and_then(|c| c.get("lon")));
        let lat_lon: Vec<[f64; 2]> = lat.iter().zip(lon.iter()).filter(|(a, b)| a.is_finite() && b.is_finite()).map(|(a, b)| [*a, *b]).collect();
        let stops = ds
            .get("stops")
            .and_then(|s| s.as_array())
            .map(|a| {
                a.iter()
                    .map(|s| StopPreview {
                        name: str_of(s, "stopName").unwrap_or_default(),
                        km: s.get("stationingKm").and_then(|v| v.as_f64()),
                        lat: s.get("lat").and_then(|v| v.as_f64()),
                        lon: s.get("lon").and_then(|v| v.as_f64()),
                    })
                    .take(2000)
                    .collect()
            })
            .unwrap_or_default();
        LinePreview {
            number: str_of(&l, "lineNumber"),
            name: str_of(&l, "lineName"),
            category: str_of(&l, "lineCategory"),
            length_km: l.get("lengthKm").and_then(|v| v.as_f64()),
            lat_lon: thin(lat_lon, MAX_PLOT_POINTS),
            stops,
        }
    });
    Ok(Preview::CoypuProject {
        info,
        application,
        format_version: project.get("formatVersion").and_then(|v| v.as_i64()),
        saved_at: str_of(&project, "savedAt"),
        metadata,
        has_karto_dataset: karto.is_some(),
        line,
    })
}

// ---------------------------------------------------------------- COYPU Feeder project (.coypuf, XML)

fn pnt_list(text: &str) -> Vec<[f64; 2]> {
    let nums: Vec<f64> = text.split_whitespace().filter_map(|t| t.parse().ok()).collect();
    nums.chunks_exact(2).map(|c| [c[0], c[1]]).collect()
}

fn feeder_project(path: &Path, info: FileInfo) -> AppResult<Preview> {
    if info.bytes > MAX_XML_BYTES {
        return Err(AppError::new("too_large", "file is too large to preview"));
    }
    let mut reader = Reader::from_reader(BufReader::new(fs::File::open(path)?));
    reader.config_mut().trim_text(true);
    let mut buf = Vec::new();
    let (mut version, mut app_version, mut project_name, mut work_epsg, mut step) = (None, None, None, None, None);
    let (mut reference, mut polygon, mut pis) = (Vec::new(), Vec::new(), Vec::new());
    let mut stack: Vec<Vec<u8>> = Vec::new();
    let mut root_seen = false;
    loop {
        match reader.read_event_into(&mut buf)? {
            Event::Start(e) | Event::Empty(e) if !root_seen => {
                if e.local_name().as_ref() != "CoypuProject" {
                    return Err(AppError::new("parse", "not a COYPU Feeder project"));
                }
                root_seen = true;
                version = attr(&e, b"version");
                app_version = attr(&e, b"appVersion");
                stack.push(b"CoypuProject".to_vec());
            }
            Event::Start(e) => {
                handle_feeder_tag(&e, &mut project_name, &mut work_epsg, &mut step, &mut pis);
                stack.push(local_name(&e));
            }
            Event::Empty(e) => handle_feeder_tag(&e, &mut project_name, &mut work_epsg, &mut step, &mut pis),
            Event::Text(t) => {
                let n = stack.len();
                if n >= 2 && stack[n - 1] == b"PntList2D" {
                    match stack[n - 2].as_slice() {
                        b"RefPolyline" => reference = pnt_list(t.as_ref()),
                        b"Vertices" => polygon = pnt_list(t.as_ref()),
                        _ => {}
                    }
                }
            }
            Event::End(_) => {
                stack.pop();
            }
            Event::Eof => break,
            _ => {}
        }
        buf.clear();
    }
    Ok(Preview::FeederProject {
        info,
        version,
        app_version,
        project_name,
        work_epsg,
        step,
        reference: thin(reference, MAX_PLOT_POINTS),
        tangent_polygon: thin(polygon, MAX_PLOT_POINTS),
        pis,
    })
}

fn handle_feeder_tag(e: &BytesStart, name: &mut Option<String>, epsg: &mut Option<String>, step: &mut Option<i64>, pis: &mut Vec<PiPreview>) {
    match e.local_name().as_ref().as_bytes() {
        b"Project" => {
            *name = attr(e, b"name");
            *epsg = attr(e, b"workEpsg");
            *step = attr(e, b"step").and_then(|s| s.parse().ok());
        }
        b"PI" if pis.len() < 20_000 => {
            if let (Some(x), Some(y)) = (attr_f(e, b"x"), attr_f(e, b"y")) {
                pis.push(PiPreview { x, y, radius: attr_f(e, b"radius").unwrap_or(0.0) });
            }
        }
        _ => {}
    }
}

// ---------------------------------------------------------------- CSV, JSON, images, text

fn read_text_prefix(path: &Path, limit: usize) -> AppResult<(String, bool)> {
    let f = fs::File::open(path)?;
    let mut bytes = Vec::new();
    f.take(limit as u64 + 1).read_to_end(&mut bytes)?;
    let truncated = bytes.len() > limit;
    bytes.truncate(limit);
    let text = String::from_utf8(bytes.clone()).unwrap_or_else(|_| bytes.iter().map(|&b| b as char).collect());
    Ok((text.trim_start_matches('\u{feff}').to_string(), truncated))
}

pub fn split_csv_line(line: &str, delim: char) -> Vec<String> {
    let mut out = Vec::new();
    let mut cur = String::new();
    let mut quoted = false;
    let mut chars = line.chars().peekable();
    while let Some(c) = chars.next() {
        match c {
            '"' if quoted && chars.peek() == Some(&'"') => {
                cur.push('"');
                chars.next();
            }
            '"' => quoted = !quoted,
            c if c == delim && !quoted => out.push(std::mem::take(&mut cur)),
            c => cur.push(c),
        }
    }
    out.push(cur);
    out
}

fn table(path: &Path, info: FileInfo) -> AppResult<Preview> {
    let (text, _) = read_text_prefix(path, 4 * 1024 * 1024)?;
    let first = text.lines().next().unwrap_or_default();
    let delim = [';', ',', '\t'].into_iter().max_by_key(|d| first.matches(*d).count()).unwrap_or(',');
    let mut lines = text.lines().filter(|l| !l.trim().is_empty());
    let headers = lines.next().map(|l| split_csv_line(l, delim)).unwrap_or_default();
    let all: Vec<&str> = lines.collect();
    let rows = all.iter().take(500).map(|l| split_csv_line(l, delim)).collect();
    Ok(Preview::Table { info, delimiter: delim.to_string(), headers, rows, total_rows: all.len() })
}

fn json(path: &Path, info: FileInfo) -> AppResult<Preview> {
    let (text, truncated) = read_text_prefix(path, MAX_TEXT_BYTES)?;
    let mut summary = Vec::new();
    if info.bytes <= 64 * 1024 * 1024 {
        if let Ok(v) = parse_json_lenient(&String::from_utf8_lossy(&fs::read(path)?)) {
            if let Some(obj) = v.as_object() {
                for (k, val) in obj.iter().take(40) {
                    let d = match val {
                        serde_json::Value::Array(a) => format!("[{}]", a.len()),
                        serde_json::Value::Object(o) => format!("{{{}}}", o.len()),
                        serde_json::Value::String(s) => s.chars().take(80).collect(),
                        other => other.to_string(),
                    };
                    summary.push((k.clone(), d));
                }
            }
        }
    }
    Ok(Preview::Json { info, summary, text, truncated })
}

fn image(path: &Path, info: FileInfo) -> AppResult<Preview> {
    if info.bytes > MAX_IMAGE_BYTES {
        return Ok(Preview::Other { info, type_key: "image".into() });
    }
    let ext = path.extension().map(|e| e.to_string_lossy().to_ascii_lowercase()).unwrap_or_default();
    let mime = match ext.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        // SVG is shown as text: an <img> would be safe, but its source is more useful to inspect
        _ => return text(path, info),
    };
    Ok(Preview::Image { data_base64: base64(&fs::read(path)?), mime: mime.into(), info })
}

fn text(path: &Path, info: FileInfo) -> AppResult<Preview> {
    let (text, truncated) = read_text_prefix(path, MAX_TEXT_BYTES)?;
    Ok(Preview::Text { info, text, truncated })
}

fn base64(data: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(data.len().div_ceil(3) * 4);
    for c in data.chunks(3) {
        let n = (u32::from(c[0]) << 16) | (u32::from(*c.get(1).unwrap_or(&0)) << 8) | u32::from(*c.get(2).unwrap_or(&0));
        out.push(T[(n >> 18) as usize & 63] as char);
        out.push(T[(n >> 12) as usize & 63] as char);
        out.push(if c.len() > 1 { T[(n >> 6) as usize & 63] as char } else { '=' });
        out.push(if c.len() > 2 { T[n as usize & 63] as char } else { '=' });
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn python_json_with_non_finite_numbers_is_read() {
        let v = parse_json_lenient(r#"{"a": [Infinity, -Infinity, NaN, 1.5], "s": "NaN and Infinity \" stay"}"#).unwrap();
        assert_eq!(v["a"], serde_json::json!([null, null, null, 1.5]));
        assert_eq!(v["s"], "NaN and Infinity \" stay");
        assert!(parse_json_lenient("{broken").is_err());
    }

    /// RUSTSEC-2026-0650: a nested private key of serde_json used to go around the limit of its depth, so a file
    /// could end the launcher while it was previewed.
    #[test]
    fn deeply_nested_json_gives_an_error_and_not_a_crash() {
        let mut nested = "1".to_string();
        for _ in 0..200 {
            let text = format!("{}{nested}{}", "[".repeat(120), "]".repeat(120)).replace('\\', "\\u005c").replace('"', "\\u0022");
            nested = format!(r#"{{"$serde_json::private::RawValue":"{text}"}}"#);
        }
        assert!(parse_json_lenient(&nested).is_err());
    }

    const SAMPLE: &str = r#"<?xml version="1.0"?>
<LandXML xmlns="http://www.landxml.org/schema/LandXML-1.2" version="1.2">
  <Units><Metric linearUnit="meter" areaUnit="squareMeter" volumeUnit="cubicMeter"/></Units>
  <CoordinateSystem epsgCode="5514" name="S-JTSK / Krovak East North"/>
  <Application name="COYPU Feeder" version="1.3.0"/>
  <Alignments>
    <Alignment name="Test" length="300" staStart="0">
      <CoordGeom>
        <Line length="100"><Start>-1000000 -700000</Start><End>-1000000 -699900</End></Line>
        <Spiral length="50" radiusStart="INF" radiusEnd="500" rot="ccw" spiType="clothoid">
          <Start>-1000000 -699900</Start><PI>-1000000 -699875</PI><End>-999998 -699850</End></Spiral>
        <Curve radius="500" length="100" rot="ccw"><Start>-999998 -699850</Start><Center>-999500 -699850</Center><End>-999990 -699750</End></Curve>
      </CoordGeom>
      <Profile name="P"><ProfAlign name="PA"><PVI>0 200</PVI><ParaCurve length="100">150 203</ParaCurve><PVI>300 201</PVI></ProfAlign></Profile>
    </Alignment>
  </Alignments>
</LandXML>"#;

    #[test]
    fn landxml_summary_and_geometry() {
        let (app, crs, unit, al) = landxml_from_reader(SAMPLE.as_bytes()).unwrap();
        assert_eq!(app.as_deref(), Some("COYPU Feeder 1.3.0"));
        assert_eq!(crs.as_deref(), Some("EPSG:5514"));
        assert_eq!(unit.as_deref(), Some("meter"));
        assert_eq!(al.len(), 1);
        let a = &al[0];
        assert_eq!(a.name, "Test");
        assert_eq!((a.counts.lines, a.counts.spirals, a.counts.curves), (1, 1, 1));
        assert_eq!(a.min_radius, Some(500.0));
        assert_eq!(a.profile.len(), 3);
        // Negative S-JTSK values are taken as written: easting first in the plan
        assert_eq!(a.plan[0], [-700000.0, -1000000.0, 0.0]);
        assert!(a.plan.iter().any(|p| p[2] == 2.0));
        // A straight of 100 m, 50 m of a transition, 100 m of a left curve with a radius of 500 m
        assert_eq!(a.curvature, [[0.0, 0.0], [100.0, 0.0], [150.0, -0.002], [250.0, -0.002]]);
    }

    #[test]
    fn curvature_of_an_arc_without_a_length_comes_from_its_points() {
        let right = Element { kind: 2, start: Some([0.0, 0.0]), end: Some([100.0, 100.0]), center: Some([100.0, 0.0]), radius: Some(100.0), rot_cw: true, ..Default::default() };
        let mut k = Vec::new();
        element_curvature(&right, &mut k);
        assert_eq!(k[0], [0.0, 0.01]);
        assert!((k[1][0] - 157.0796).abs() < 0.001 && k[1][1] == 0.01, "{k:?}");
        k.clear();
        element_curvature(&Element { rot_cw: false, ..right }, &mut k);
        assert!((k[1][0] - 471.2389).abs() < 0.001 && k[1][1] == -0.01, "{k:?}");
    }

    #[test]
    fn positive_krovak_values_are_flipped() {
        assert_eq!(point("1000000 700000", true), Some([-700000.0, -1000000.0]));
        assert_eq!(point("5550000 450000", false), Some([450000.0, 5550000.0]));
    }

    #[test]
    fn csv_splitting_handles_quotes() {
        assert_eq!(split_csv_line(r#"a;"b;c";"d""e""#, ';'), vec!["a", "b;c", "d\"e"]);
    }

    #[test]
    fn base64_matches_reference() {
        assert_eq!(base64(b"COYPU"), "Q09ZUFU=");
        assert_eq!(base64(b"ab"), "YWI=");
    }

    #[test]
    fn iso_time_is_utc() {
        let t = std::time::UNIX_EPOCH + std::time::Duration::from_secs(1_764_892_800);
        assert_eq!(iso_time(t), "2025-12-05T00:00:00Z");
    }

    /// Optional check against a real Feeder export: set COYPU_LANDXML_SAMPLE to a LandXML file.
    #[test]
    fn real_landxml_sample_if_configured() {
        let Ok(p) = std::env::var("COYPU_LANDXML_SAMPLE") else { return };
        let Preview::LandXml { alignments, .. } = preview(Path::new(&p)).unwrap() else { panic!("not LandXML") };
        assert!(!alignments.is_empty());
        assert!(alignments.iter().all(|a| a.plan.len() >= 2));
    }

    /// Optional check against a real COYPU project: set COYPU_PROJECT_SAMPLE to a .coypu file.
    #[test]
    fn real_coypu_project_if_configured() {
        let Ok(p) = std::env::var("COYPU_PROJECT_SAMPLE") else { return };
        let Preview::CoypuProject { line, .. } = preview(Path::new(&p)).unwrap() else { panic!("not a COYPU project") };
        eprintln!("SAMPLE line: {:?}", line.as_ref().map(|l| (&l.number, &l.name, l.stops.len(), l.lat_lon.len())));
    }
}
