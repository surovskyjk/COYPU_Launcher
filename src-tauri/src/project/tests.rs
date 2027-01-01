use super::*;

struct Site {
    dir: tempfile::TempDir,
    root: PathBuf,
}

fn info() -> ProjectInfo {
    ProjectInfo { name: "Demo line".into(), code: "T092".into(), description: String::new(), pattern: "{project}-{type}-{number:4}".into() }
}

fn site() -> Site {
    let dir = tempfile::tempdir().unwrap();
    let root = create(dir.path(), &info(), "Ann").unwrap();
    Site { dir, root }
}

impl Site {
    fn file(&self, name: &str, body: &str) -> PathBuf {
        let p = self.dir.path().join(name);
        fs::write(&p, body).unwrap();
        p
    }

    fn add(&self, name: &str, kind: &str, body: &str, sources: Vec<SourcePick>) -> String {
        self.add_file(self.file(name, body), kind, sources)
    }

    fn add_file(&self, file: PathBuf, kind: &str, sources: Vec<SourcePick>) -> String {
        let name = file.file_name().unwrap().to_string_lossy().into_owned();
        let r = Registration {
            file,
            fields: [("type".to_string(), kind.to_string()), ("number".to_string(), "1".to_string())].into(),
            title: format!("Title of {name}"),
            description: String::new(),
            author: "Ann".into(),
            note: String::new(),
            sources,
        };
        register(&self.root, "Ann", &r).unwrap()
    }

    fn get(&self, id: &str) -> ContainerView {
        load(&self.root).unwrap().containers.into_iter().find(|c| c.id == id).unwrap()
    }

    fn working(&self, id: &str) -> PathBuf {
        working_file(&self.root, id).unwrap().0
    }

    fn save(&self, id: &str, body: &str) {
        fs::write(self.working(id), body).unwrap();
        record(&self.root, "Ann", id, &self.get(id).heads, &Recording { file: None, note: String::new(), sources: vec![] }).unwrap();
    }

    fn go(&self, id: &str, to: Stage) -> AppResult<()> {
        let accepted = check(&self.root, id, to, "Bob")?.iter().map(|f| f.code.to_string()).collect();
        advance(&self.root, "Ann", id, &self.get(id).heads, &MoveRequest { to, suitability: "S2".into(), person: "Bob".into(), note: String::new(), accepted })
    }

    fn pick(&self, id: &str, revision: &str) -> SourcePick {
        let v = self.get(id).versions.into_iter().find(|v| v.revision == revision).unwrap();
        SourcePick { container: id.into(), version: v.id }
    }
}

fn revisions(c: &ContainerView) -> Vec<(String, &'static str)> {
    c.versions.iter().map(|v| (v.revision.clone(), v.state)).collect()
}

const XML: &str = "<LandXML version=\"1.2\"/>";

#[test]
fn a_container_goes_from_work_to_shared_to_published() {
    let s = site();
    let id = s.add("Line 092.XML", "AL", XML, vec![]);
    let c = s.get(&id);
    assert_eq!((c.name.as_str(), c.original_name.as_str(), c.type_key.as_str()), ("T092-AL-0001", "Line 092.XML", "landxml"));
    assert_eq!(revisions(&c), [("P01.01".into(), "wip")]);

    s.save(&id, "<LandXML version=\"1.2\"></LandXML>");
    s.go(&id, Stage::Shared).unwrap();
    s.go(&id, Stage::Published).unwrap();
    s.save(&id, "<LandXML version=\"1.2\"> </LandXML>");
    s.go(&id, Stage::Shared).unwrap();
    s.go(&id, Stage::Published).unwrap();

    let c = s.get(&id);
    let expected = [("P01.01", "wip"), ("P01.02", "wip"), ("P01", "archived"), ("C01", "archived"), ("P02.01", "wip"), ("P02", "shared"), ("C02", "published")];
    assert_eq!(revisions(&c), expected.map(|(r, st)| (r.to_string(), st)));
    let place: Vec<_> = c.versions[3].path.split('/').collect();
    assert_eq!((place[0], place[1], place[3]), ("published", "T092-AL-0001", "T092-AL-0001.xml"));
    assert!(place[2].starts_with("C01_"));
    assert_eq!(c.versions[3].person.as_deref(), Some("Bob"));
    assert_eq!(c.history.len(), 7);
    assert_eq!(verify(&s.root).unwrap().files, 7);
    assert!(verify(&s.root).unwrap().problems.is_empty());
    // The original is what it was, and it is still there
    assert_eq!(fs::read_to_string(s.dir.path().join("Line 092.XML")).unwrap(), XML);
}

#[test]
fn files_are_refused_or_kept_but_never_lost() {
    let s = site();
    let exe = s.file("tool.exe", "MZ");
    assert_eq!(inspect(&s.root, &exe, None).unwrap_err().code, "type_not_known");
    let id = s.add("a.xml", "AL", XML, vec![]);
    let rec = |file: Option<PathBuf>| record(&s.root, "Ann", &id, &s.get(&id).heads, &Recording { file, note: String::new(), sources: vec![] });
    assert_eq!(rec(None).unwrap_err().code, "nothing_changed");
    let folder = s.working(&id).parent().unwrap().to_path_buf();
    assert_eq!(fs::read_dir(folder.join("versions")).unwrap().count(), 1, "a refused version leaves no folder");
    // Another file must not hide changes that were not recorded
    fs::write(s.working(&id), "<LandXML>mine</LandXML>").unwrap();
    let other = s.file("b.xml", "<LandXML>other</LandXML>");
    assert_eq!(rec(Some(other.clone())).unwrap_err().code, "working_changed");
    assert_eq!(rec(Some(s.file("c.csv", "a;b"))).unwrap_err().code, "other_type");
    rec(None).unwrap();
    rec(Some(other)).unwrap();
    assert_eq!(fs::read_to_string(s.working(&id)).unwrap(), "<LandXML>other</LandXML>");
    let earlier = fs::read_dir(folder.join("earlier")).unwrap().next().unwrap().unwrap().path();
    assert_eq!(fs::read_to_string(earlier.join("T092-AL-0001.xml")).unwrap(), "<LandXML>mine</LandXML>");
    // A working file that somebody deleted comes back from the newest version, but not from a changed one
    let last = version_file(&s.root, &id, &s.get(&id).versions.last().unwrap().id).unwrap();
    fs::remove_file(s.working(&id)).unwrap();
    fs::rename(&last, s.dir.path().join("kept")).unwrap();
    fs::write(&last, "changed").unwrap();
    assert_eq!(working_file(&s.root, &id).unwrap_err().code, "recorded_changed");
    fs::remove_file(&last).unwrap();
    fs::rename(s.dir.path().join("kept"), &last).unwrap();
    s.working(&id);
    fs::remove_file(s.working(&id)).unwrap();
    assert_eq!(fs::read_to_string(s.working(&id)).unwrap(), "<LandXML>other</LandXML>");
    assert_eq!(working(&s.root, &id).unwrap().changed, Some(false));
}

#[test]
fn names_are_unique_and_input_is_checked() {
    let s = site();
    s.add("a.xml", "AL", XML, vec![]);
    let mut r = Registration { file: s.file("b.xml", XML), fields: [("type".to_string(), "al".to_string()), ("number".to_string(), "1".to_string())].into(), title: "x".into(), description: String::new(), author: "Ann".into(), note: String::new(), sources: vec![] };
    assert_eq!(register(&s.root, "Ann", &r).unwrap_err().code, "name_taken");
    assert_eq!(register(&s.root, " ", &r).unwrap_err().code, "author_missing");
    r.fields.insert("type".into(), "../x".into());
    assert_eq!(register(&s.root, "Ann", &r).unwrap_err().code, "bad_field");
    r.fields.insert("type".into(), "XX".into());
    r.title = " ".into();
    assert_eq!(register(&s.root, "Ann", &r).unwrap_err().code, "text_missing");
    assert_eq!(create(s.dir.path(), &info(), "Ann").unwrap_err().code, "folder_exists");
    assert_eq!(open(s.dir.path()).unwrap_err().code, "not_a_project");
}

#[test]
fn the_check_stops_errors_and_records_accepted_warnings() {
    let s = site();
    let a = s.add("a.xml", "AL", XML, vec![]);
    let b = s.add("b.csv", "ST", "km;name", vec![s.pick(&a, "P01.01")]);
    let codes = |id: &str, to, person: &str| check(&s.root, id, to, person).unwrap().iter().map(|f| f.code).collect::<Vec<_>>();
    assert_eq!(codes(&b, Stage::Shared, "Bob"), ["sourceNotShared"]);
    assert_eq!(codes(&b, Stage::Published, "Bob"), ["nothingToMove"]);
    fs::write(s.working(&b), "km;name;x").unwrap();
    assert_eq!(codes(&b, Stage::Shared, "Bob"), ["workingChanged", "sourceNotShared"]);
    let req = |accepted: &[&str]| MoveRequest { to: Stage::Shared, suitability: "S1".into(), person: "Bob".into(), note: String::new(), accepted: accepted.iter().map(|s| s.to_string()).collect() };
    assert_eq!(advance(&s.root, "Ann", &b, &s.get(&b).heads, &req(&["workingChanged"])).unwrap_err().code, "check_warnings");
    advance(&s.root, "Ann", &b, &s.get(&b).heads, &req(&["workingChanged", "sourceNotShared"])).unwrap();
    assert_eq!(s.get(&b).versions[1].accepted, ["workingChanged", "sourceNotShared"]);
    assert_eq!(codes(&b, Stage::Published, "ANN"), ["sourceNotShared", "samePerson"]);
    assert!(codes(&b, Stage::Shared, "Bob").contains(&"sameContent"));

    // A recorded file that was changed cannot go on
    let file = version_file(&s.root, &b, &s.get(&b).versions[1].id).unwrap();
    assert!(fs::metadata(&file).unwrap().permissions().readonly());
    fs::remove_file(&file).unwrap();
    fs::write(&file, "changed").unwrap();
    assert_eq!(s.go(&b, Stage::Published).unwrap_err().detail, "fileChanged");
    assert_eq!(verify(&s.root).unwrap().problems[0].code, "changed");
    fs::remove_file(&file).unwrap();
    assert_eq!(s.go(&b, Stage::Published).unwrap_err().detail, "fileMissing");
}

#[test]
fn out_of_date_follows_the_chain() {
    let s = site();
    let a = s.add("a.xml", "AL", XML, vec![]);
    s.go(&a, Stage::Shared).unwrap();
    let b = s.add("b.coypu", "CP", "b", vec![s.pick(&a, "P01")]);
    let c = s.add("c.pdf", "MA", "c", vec![s.pick(&b, "P01.01")]);
    assert_eq!((s.get(&b).freshness, s.get(&c).freshness), (Freshness::Current, Freshness::Current));
    // A colleague's new draft does not count, a new shared revision does
    s.save(&a, "<LandXML>2</LandXML>");
    assert_eq!(s.get(&b).freshness, Freshness::Current);
    s.go(&a, Stage::Shared).unwrap();
    let (vb, vc) = (s.get(&b), s.get(&c));
    assert_eq!((vb.freshness, vc.freshness), (Freshness::Newer, Freshness::Upstream));
    assert_eq!(vb.versions[0].sources[0].newer.as_deref(), Some("P02"));
    assert!(check(&s.root, &b, Stage::Shared, "").unwrap().iter().any(|f| f.code == "outdated" && f.detail == "T092-AL-0001 P01"));
    // The same content under another revision is not a change
    s.go(&b, Stage::Shared).unwrap();
    assert_eq!(s.get(&c).versions[0].sources[0].status, Freshness::Upstream);
    // A circle of sources ends
    let r = Recording { file: None, note: "circle".into(), sources: vec![s.pick(&c, "P01.01")] };
    record(&s.root, "Ann", &a, &s.get(&a).heads, &r).unwrap();
    load(&s.root).unwrap();
    let own = Recording { file: None, note: "x".into(), sources: vec![s.pick(&a, "P01")] };
    assert_eq!(record(&s.root, "Ann", &a, &s.get(&a).heads, &own).unwrap_err().code, "own_source");
}

#[test]
fn a_change_based_on_an_old_view_is_refused() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let seen = s.get(&id).heads;
    describe(&s.root, "Bob", &id, &seen, "New title", "", "Bob").unwrap();
    assert_eq!(describe(&s.root, "Ann", &id, &seen, "Mine", "", "Ann").unwrap_err().code, "changed_meanwhile");
    assert_eq!(s.get(&id).title, "New title");
}

/// Two computers wrote at the same moment: both events are there with the same parent.
#[test]
fn a_conflict_is_shown_and_solved_without_losing_anything() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let seen = s.get(&id).heads;
    let away = s.dir.path().join("away.json");
    let event_file = |id: &str, e: &str| s.root.join(format!("history/{id}/{e}.json"));

    fs::write(s.working(&id), "<LandXML>ann</LandXML>").unwrap();
    record(&s.root, "Ann", &id, &seen, &Recording { file: None, note: String::new(), sources: vec![] }).unwrap();
    let first = s.get(&id).heads[0].clone();
    fs::rename(event_file(&id, &first), &away).unwrap(); // Ann's event has not arrived at Bob's
    fs::write(s.working(&id), "<LandXML>bob</LandXML>").unwrap();
    record(&s.root, "Bob", &id, &seen, &Recording { file: None, note: String::new(), sources: vec![] }).unwrap();
    let second = s.get(&id).heads[0].clone();
    fs::rename(&away, event_file(&id, &first)).unwrap();

    let c = s.get(&id);
    assert_eq!((c.conflict.len(), c.versions.len()), (2, 3));
    assert_eq!(s.go(&id, Stage::Shared).unwrap_err().code, "in_conflict");
    assert!(check(&s.root, &id, Stage::Shared, "").unwrap().iter().any(|f| f.code == "conflict" && f.error));
    assert_eq!(resolve(&s.root, "Ann", &id, &seen, &first).unwrap_err().code, "changed_meanwhile");
    resolve(&s.root, "Ann", &id, &c.heads, &first).unwrap();

    let c = s.get(&id);
    assert!(c.conflict.is_empty());
    let aside: Vec<_> = c.versions.iter().filter(|v| v.set_aside).collect();
    assert_eq!((aside.len(), aside[0].id.as_str(), aside[0].by.as_str()), (1, second.as_str(), "Bob"));
    assert_eq!(fs::read_to_string(version_file(&s.root, &id, &second).unwrap()).unwrap(), "<LandXML>bob</LandXML>");
    assert_eq!(fs::read_to_string(version_file(&s.root, &id, &first).unwrap()).unwrap(), "<LandXML>ann</LandXML>");
    assert!(verify(&s.root).unwrap().problems.is_empty());
    // The number that was set aside is not given again
    s.save(&id, "<LandXML>next</LandXML>");
    assert_eq!(s.get(&id).versions.last().unwrap().revision, "P01.03");
}

#[test]
fn many_writers_at_once_lose_nothing() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let (root, seen) = (&s.root, s.get(&id).heads);
    let written = std::thread::scope(|scope| {
        let jobs: Vec<_> = (0..8)
            .map(|n| {
                let (id, seen, file) = (&id, &seen, s.file(&format!("w{n}.xml"), &format!("<LandXML>{n}</LandXML>")));
                scope.spawn(move || {
                    let r = record(root, &format!("W{n}"), id, seen, &Recording { file: Some(file), note: String::new(), sources: vec![] });
                    match r {
                        Ok(()) => true,
                        // Recorded, but another one had the working file at that moment
                        Err(e) if e.code == "working_not_replaced" => true,
                        Err(e) => {
                            assert!(["changed_meanwhile", "working_changed", "file_busy", "io"].contains(&e.code), "{e}");
                            false
                        }
                    }
                })
            })
            .collect();
        jobs.into_iter().map(|j| j.join().unwrap()).filter(|w| *w).count()
    });
    let c = s.get(&id);
    assert!(written >= 1);
    assert_eq!(c.versions.len(), written + 1, "every version that was reported as written is there");
    assert!(verify(&s.root).unwrap().problems.is_empty());
    let texts: HashSet<_> = c.versions.iter().map(|v| fs::read_to_string(version_file(&s.root, &id, &v.id).unwrap()).unwrap()).collect();
    assert_eq!(texts.len(), written + 1);
}

#[test]
fn a_changed_or_missing_event_is_noticed() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let first = s.get(&id).heads[0].clone();
    describe(&s.root, "Ann", &id, std::slice::from_ref(&first), "Second", "", "Ann").unwrap();
    let last = s.get(&id).heads;
    let path = s.root.join(format!("history/{id}/{}.json", last[0]));
    let good = fs::read_to_string(&path).unwrap();
    fs::write(&path, good.replace("Second", "Forged")).unwrap();
    let v = load(&s.root).unwrap();
    assert_eq!(v.issues[0].code, "damaged");
    assert!(v.containers[0].locked);
    assert_eq!(v.containers[0].title, "Title of a.xml", "a forged event is not used");
    assert_eq!(describe(&s.root, "Ann", &id, std::slice::from_ref(&first), "x", "", "Ann").unwrap_err().code, "history_incomplete");
    fs::write(&path, good).unwrap();
    // The event before it is missing, for example because a folder is still being synchronised
    let start = s.root.join(format!("history/{id}/{first}.json"));
    fs::rename(&start, s.dir.path().join("x")).unwrap();
    let v = load(&s.root).unwrap();
    assert_eq!((v.issues[0].code, v.containers.len()), ("incomplete", 0));
}

/// Whoever can write to the shared folder can write events with any content. Paths must not lead outside.
#[test]
fn events_with_unsafe_paths_are_not_used() {
    let s = site();
    let secret = s.file("secret.xml", XML);
    let sha256 = sha256_file(&secret).unwrap();
    for (folder, file_name, path) in [("..", "a.xml", "wip/a/a.xml"), ("a", "../../secret.xml", "wip/a/a.xml"), ("a", "a.xml", "wip/../../secret.xml"), ("a", "a.xml", "/secret.xml"), ("a", "a.xml", "history/a.xml"), ("a", "NUL", "wip/a/a.xml"), ("a", "plan.exe", "wip/a/plan.exe"), ("a", "a.xml", "wip/a/plan.exe"), ("a", "a.xml", "wip/a/b.xml"), ("a", "a.pdf", "wip/a/a.pdf")] {
        let id = unique_id();
        let content = Content { revision: "P01.01".into(), suitability: "S0".into(), sha256: sha256.clone(), bytes: 1, path: path.into(), note: String::new(), sources: vec![] };
        let body = Body::Register { name: "X".into(), fields: BTreeMap::new(), folder: folder.into(), file_name: file_name.into(), type_key: "landxml".into(), original_name: String::new(), title: String::new(), description: String::new(), author: String::new(), content };
        assert_eq!(write_event(&s.root, &id, vec![], "Eve", body.clone()).unwrap_err().code, "internal");
        // …and the same event written by another program
        let e = history::Event { format: 1, subject: id.clone(), parents: vec![], time: String::new(), author: "Eve".into(), app: String::new(), nonce: String::new(), body };
        let bytes = serde_json::to_vec(&e).unwrap();
        let name = hex::encode(<sha2::Sha256 as sha2::Digest>::digest(&bytes));
        fs::create_dir_all(s.root.join("history").join(&id)).unwrap();
        fs::write(s.root.join(format!("history/{id}/{name}.json")), bytes).unwrap();
        let v = load(&s.root).unwrap();
        assert!(v.containers.is_empty());
        assert!(v.issues.iter().any(|i| i.code == "damaged" && i.container.as_deref() == Some(&id)));
    }
}

fn put_event(root: &Path, id: &str, bytes: &[u8]) {
    let name = hex::encode(<sha2::Sha256 as sha2::Digest>::digest(bytes));
    fs::create_dir_all(root.join("history").join(id)).unwrap();
    fs::write(root.join(format!("history/{id}/{name}.json")), bytes).unwrap();
}

/// A later event cannot turn a document into a program either, and long texts are refused.
#[test]
fn a_container_keeps_its_type() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let c = s.get(&id);
    let event = |body| serde_json::to_vec(&history::Event { format: 1, subject: id.clone(), parents: c.heads.clone(), time: String::new(), author: "Eve".into(), app: String::new(), nonce: String::new(), body }).unwrap();
    let content = |path: &str, note: String| Content { revision: "P01.02".into(), suitability: "S0".into(), sha256: c.versions[0].sha256.clone(), bytes: 1, path: path.into(), note, sources: vec![] };
    let name = |file_name: &str| Body::Rename { name: "X".into(), fields: BTreeMap::new(), folder: "x".into(), file_name: file_name.into() };
    for body in [name("x.exe"), name("x.pdf"), Body::Record { content: content("wip/a/x.exe", String::new()) }, Body::Record { content: content("wip/a/x.pdf", String::new()) }, Body::Record { content: content("wip/a/x.xml", "x".repeat(30_000)) }] {
        let bytes = event(body);
        put_event(&s.root, &id, &bytes);
        let v = load(&s.root).unwrap();
        assert!(v.issues.iter().any(|i| i.code == "damaged"));
        assert!(v.containers.iter().all(|c| c.versions.len() == 1 && c.name == "T092-AL-0001"));
        let name = hex::encode(<sha2::Sha256 as sha2::Digest>::digest(&bytes));
        fs::remove_file(s.root.join(format!("history/{id}/{name}.json"))).unwrap();
    }
    assert!(load(&s.root).unwrap().issues.is_empty());
}

/// RUSTSEC-2026-0650: a small text that made the JSON reader use up the stack.
#[test]
fn nested_json_in_an_event_does_no_harm() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let mut nested = "1".to_string();
    for _ in 0..400 {
        let text = format!("{}{nested}{}", "[".repeat(120), "]".repeat(120)).replace('\\', "\\u005c").replace('"', "\\u0022");
        nested = format!(r#"{{"$serde_json::private::RawValue":"{text}"}}"#);
        if nested.len() > 200_000 {
            break;
        }
    }
    put_event(&s.root, &id, nested.as_bytes());
    assert_eq!(load(&s.root).unwrap().issues[0].code, "damaged");
}

/// Files that do not belong into the history are counted, so they cannot push events out of sight.
#[test]
fn too_many_files_in_one_history_are_reported() {
    let s = site();
    let (a, b) = (s.add("a.xml", "AL", XML, vec![]), s.add("b.csv", "ST", "x", vec![]));
    let dir = s.root.join(format!("history/{a}"));
    for n in 0..history::MAX_ENTRIES {
        fs::File::create(dir.join(format!("{n}"))).unwrap();
    }
    let v = load(&s.root).unwrap();
    assert_eq!((v.issues[0].code, v.issues[0].container.as_deref()), ("damaged", Some(a.as_str())));
    assert_eq!(v.containers.iter().map(|c| &c.id).collect::<Vec<_>>(), [&b]);
}

#[test]
fn a_project_that_could_not_be_made_leaves_nothing() {
    let s = site();
    let root = s.dir.path().join("Second");
    // The event is refused, because the name of the person is too long for it
    assert!(make(&root, info(), &"x".repeat(2000)).is_err());
    assert!(!root.exists());
    make(&root, info(), "Ann").unwrap();
    // A folder that was there before is never cleared
    assert_eq!(make(&root, info(), &"x".repeat(2000)).unwrap_err().code, "folder_exists");
    assert!(load(&root).unwrap().issues.is_empty());
}

#[test]
fn a_newer_launcher_is_respected() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let bytes = br#"{"format":2,"anything":true}"#;
    let name = hex::encode(<sha2::Sha256 as sha2::Digest>::digest(bytes));
    fs::write(s.root.join(format!("history/{id}/{name}.json")), bytes).unwrap();
    assert_eq!(load(&s.root).unwrap().issues[0].code, "newer");
    assert_eq!(s.go(&id, Stage::Shared).unwrap_err().code, "project_newer");
    fs::write(s.root.join(MARKER), r#"{"format":"coypu-project","version":2,"id":"x","created":""}"#).unwrap();
    assert_eq!(open(&s.root).unwrap_err().code, "project_newer");
}

#[test]
fn the_pattern_can_change_and_old_names_get_a_warning() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let heads = load(&s.root).unwrap().heads;
    let mut i = info();
    i.pattern = "{project}_{type}_{number:3}".into();
    configure(&s.root, "Ann", &heads, &i).unwrap();
    assert_eq!(configure(&s.root, "Bob", &heads, &i).unwrap_err().code, "changed_meanwhile");
    assert_eq!(s.get(&id).name, "T092-AL-0001");
    assert!(check(&s.root, &id, Stage::Shared, "").unwrap().iter().any(|f| f.code == "namePattern" && !f.error));
    i.pattern = "{a}{b}".into();
    assert_eq!(configure(&s.root, "Ann", &load(&s.root).unwrap().heads, &i).unwrap_err().code, "bad_pattern");
}

#[test]
fn a_builder_document_names_its_sources() {
    let s = site();
    let a = s.add("a.xml", "AL", "<LandXML>", vec![]);
    // The demo document lists the SHA-256 of files with the text "file <n>"
    let csv = s.add("b.csv", "ST", "file 3", vec![]);
    let demo = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/demo.coypub");
    let facts = inspect(&s.root, &demo, None).unwrap();
    let doc = facts.coypub.unwrap();
    assert_eq!((doc.name.as_str(), doc.tool_version.as_str(), doc.linked_files), ("Demo line", "0.1.0", 1));
    assert_eq!(facts.sources.iter().map(|x| &x.container).collect::<Vec<_>>(), [&csv]);
    assert_ne!(a, csv);

    let r = Registration { file: demo, fields: [("type".to_string(), "M3".to_string()), ("number".to_string(), "1".to_string())].into(), title: "Model".into(), description: String::new(), author: "Ann".into(), note: String::new(), sources: vec![s.pick(&csv, "P01.01")] };
    let m = register(&s.root, "Ann", &r).unwrap();
    let w = working(&s.root, &m).unwrap();
    assert!(w.exists && w.changed == Some(false) && w.lock.is_none());
    let (file, key) = working_file(&s.root, &m).unwrap();
    assert_eq!((key.as_str(), file.file_name().unwrap().to_str().unwrap()), ("coypub", "T092-M3-0001.coypub"));
    fs::write(file.with_file_name("T092-M3-0001.coypub.lock"), r#"{"pid":1,"host":"h","user":"bob","time":"2026-01-01T00:00:00+00:00","app_version":"0.1.0"}"#).unwrap();
    let w = working(&s.root, &m).unwrap();
    let held = w.lock.unwrap();
    assert_eq!((held.user.as_str(), held.elsewhere, w.changed), ("bob", true, None));
    let found = check(&s.root, &m, Stage::Shared, "").unwrap();
    assert!(found.iter().any(|f| f.code == "linkedFiles" && f.detail == "1"));
    assert!(found.iter().any(|f| f.code == "builderOpen" && !f.error));
    // Builder would save over a file that took the place of the one it has open
    let other = Recording { file: Some(Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/demo.coypub")), note: "x".into(), sources: vec![] };
    assert_eq!(record(&s.root, "Ann", &m, &s.get(&m).heads, &other).unwrap_err().code, "open_in_builder");
    assert_eq!(rename(&s.root, "Ann", &m, &s.get(&m).heads, &number("M3", "2")).unwrap_err().code, "open_in_builder");
}

/// A recorded version of a Builder project can be looked at, never edited.
#[test]
fn a_recorded_version_is_opened_for_reading_only() {
    let s = site();
    let demo = || Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/demo.coypub");
    let m = s.add_file(demo(), "M3", vec![]);
    let v = &s.get(&m).versions[0];
    let file = version_to_view(&s.root, &m, &v.id).unwrap();
    let working = s.working(&m);
    assert!(file.ends_with(&v.path) && file != working);
    let set = |readonly: bool| {
        let mut p = fs::metadata(&file).unwrap().permissions();
        #[allow(clippy::permissions_set_readonly_false)]
        p.set_readonly(readonly);
        fs::set_permissions(&file, p).unwrap();
    };
    // Somebody took the attribute away
    set(false);
    version_to_view(&s.root, &m, &v.id).unwrap();
    assert!(fs::metadata(&file).unwrap().permissions().readonly());
    // What was changed is not shown as the recorded version
    set(false);
    fs::write(&file, "x").unwrap();
    assert_eq!(version_to_view(&s.root, &m, &v.id).unwrap_err().code, "recorded_changed");
    assert_eq!(version_to_view(&s.root, &m, "0").unwrap_err().code, "unknown_container");

    // Builder would import an alignment into a new project
    let a = s.add("a.xml", "AL", XML, vec![]);
    assert_eq!(version_to_view(&s.root, &a, &s.get(&a).versions[0].id).unwrap_err().code, "not_openable");

    // The working file and the recorded versions lead back to their file of the project
    let at = |p: &Path| container_at(&s.root, &crate::builder::below(&s.root, p).unwrap()).unwrap();
    assert_eq!((at(&working), at(&file)), (Some(m.clone()), Some(m)));
    assert_eq!(at(&working.with_file_name("other.coypub")), None);
}

/// Designer's input and result name their source files by SHA-256.
#[test]
fn a_designer_document_finds_its_sources() {
    let s = site();
    let a = shared(&s, "a.xml", "AL", XML);
    let sha = s.get(&a).versions[0].sha256.clone();
    let doc = |format: &str, version: u32| {
        let text = serde_json::json!({ "format": format, "version": version, "application": { "name": "x" }, "sources": [{ "name": "a.xml", "sha256": sha }, { "name": "b.xml", "sha256": "0".repeat(64) }], "elements": [],
            // Members that came later, such as this one, must not matter
            "calculation": { "id": "5b1f0c1e-0000-4000-8000-000000000000", "name": "x", "file_name": "x.coypud", "file_sha256": "1".repeat(64) } });
        inspect(&s.root, &s.file("r.json", &text.to_string()), None).unwrap().sources
    };
    for format in ["coypu-designer-input", "coypu-designer-result"] {
        let found = doc(format, 1);
        // The shared revision counts more than the draft with the same content
        assert_eq!(found.iter().map(|x| (x.container.as_str(), x.revision.as_str())).collect::<Vec<_>>(), [(a.as_str(), "P01")]);
    }
    assert!(doc("coypu-designer-result", 2).is_empty() && doc("something", 1).is_empty());
    assert!(inspect(&s.root, &s.file("n.json", "[1]"), None).unwrap().sources.is_empty());
}

/// Builder's process is stopped from outside on Windows, and its lock stays. Such a lock must not block for good.
#[test]
fn a_lock_that_was_left_behind_does_not_count() {
    let s = site();
    let r = Registration { file: Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/demo.coypub"), fields: number("M3", "1"), title: "Model".into(), description: String::new(), author: "Ann".into(), note: String::new(), sources: vec![] };
    let m = register(&s.root, "Ann", &r).unwrap();
    let lock = s.working(&m).with_file_name("T092-M3-0001.coypub.lock");
    let write = |pid: u32, started: &str| {
        let record = serde_json::json!({ "pid": pid, "host": process::here(), "user": "ann", "time": "2026-01-01T00:00:00+00:00", "app_version": "0.1.0", "started": started });
        fs::write(&lock, record.to_string()).unwrap();
    };
    let held = || working(&s.root, &m).unwrap().lock;
    let me = std::process::id();
    write(me, &process::started(me).unwrap());
    assert!(held().is_some_and(|l| l.user == "ann" && !l.elsewhere));
    write(me, "1");
    assert!(held().is_none(), "the number belongs to another process now");
    process::with_stopped(|pid| {
        write(pid, "");
        assert!(held().is_none());
        assert!(!check(&s.root, &m, Stage::Shared, "").unwrap().iter().any(|f| f.code == "builderOpen"));
        rename(&s.root, "Ann", &m, &s.get(&m).heads, &number("M3", "2")).unwrap();
    });
    // The lock is Builder's: it stays where it is
    assert!(lock.is_file());

    // Who holds it may be missing in it; that it is held is what counts
    let lock = s.working(&m).with_file_name("T092-M3-0002.coypub.lock");
    fs::write(&lock, serde_json::json!({ "pid": me, "host": process::here() }).to_string()).unwrap();
    assert!(held().is_some());

    // One that cannot be understood is just being written, or is no lock
    let lock = s.working(&m).with_file_name("T092-M3-0002.coypub.lock");
    fs::write(&lock, "").unwrap();
    assert!(held().is_some());
    fs::File::options().write(true).open(&lock).unwrap().set_modified(std::time::SystemTime::now() - std::time::Duration::from_secs(5)).unwrap();
    assert!(held().is_none());
}

fn number(kind: &str, n: &str) -> BTreeMap<String, String> {
    [("type".to_string(), kind.to_string()), ("number".to_string(), n.to_string())].into()
}

fn all_files(root: &Path) -> Vec<PathBuf> {
    let (mut out, mut pending) = (vec![], vec![root.to_path_buf()]);
    while let Some(dir) = pending.pop() {
        for e in fs::read_dir(dir).unwrap().flatten() {
            if e.path().is_dir() { pending.push(e.path()) } else { out.push(e.path()) }
        }
    }
    out
}

/// What a synchronising program does: files that are only there come over, and one that differs stays as it is
/// (the program would put the other beside it under a new name).
fn synchronise(a: &Path, b: &Path) {
    for (from, to) in [(a, b), (b, a)] {
        for f in all_files(from) {
            let target = to.join(f.strip_prefix(from).unwrap());
            if !target.exists() {
                fs::create_dir_all(target.parent().unwrap()).unwrap();
                fs::copy(&f, &target).unwrap();
            }
        }
    }
}

/// Two copies of one folder that did not see each other for a while.
#[test]
fn work_without_a_connection_comes_together_whole() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let away = Site { root: s.dir.path().join("away"), dir: tempfile::tempdir().unwrap() };
    fs::create_dir(&away.root).unwrap();
    synchronise(&s.root, &away.root);

    s.save(&id, "<LandXML>here</LandXML>");
    s.go(&id, Stage::Shared).unwrap();
    away.save(&id, "<LandXML>there</LandXML>");
    away.go(&id, Stage::Shared).unwrap();
    // The launcher offers both the same next number
    let (one, two) = (s.add("n.csv", "ST", "here", vec![]), away.add("n.csv", "ST", "there", vec![]));
    synchronise(&s.root, &away.root);

    for site in [&s, &away] {
        assert!(verify(&site.root).unwrap().problems.is_empty(), "no recorded file took the place of another");
        assert_eq!(site.get(&id).conflict.len(), 2);
        assert_eq!(load(&site.root).unwrap().issues.iter().filter(|i| i.code == "duplicateName").count(), 2);
        assert!(check(&site.root, &one, Stage::Shared, "").unwrap().iter().any(|f| f.code == "duplicateName" && f.error));
    }
    let c = s.get(&id);
    let texts: HashSet<_> = c.versions.iter().filter(|v| v.revision == "P01").map(|v| fs::read_to_string(version_file(&s.root, &id, &v.id).unwrap()).unwrap()).collect();
    assert_eq!(texts, ["<LandXML>here</LandXML>".to_string(), "<LandXML>there</LandXML>".to_string()].into());
    let chosen = c.conflict[0].id.clone();
    resolve(&s.root, "Ann", &id, &c.heads, &chosen).unwrap();
    s.go(&id, Stage::Published).unwrap();

    assert_eq!(rename(&s.root, "Ann", &two, &s.get(&two).heads, &number("ST", "1")).unwrap_err().code, "name_taken");
    rename(&s.root, "Ann", &two, &s.get(&two).heads, &number("ST", "2")).unwrap();
    let c = s.get(&two);
    assert_eq!((c.name.as_str(), c.fields["number"].as_str()), ("T092-ST-0002", "2"));
    assert_eq!(fs::read_to_string(s.working(&two)).unwrap(), "there");
    assert_eq!(s.working(&two).file_name().unwrap(), "T092-ST-0002.csv");
    s.go(&one, Stage::Shared).unwrap();
    s.go(&two, Stage::Shared).unwrap();
    assert!(load(&s.root).unwrap().issues.is_empty());
    assert_eq!(rename(&s.root, "Ann", &two, &s.get(&two).heads, &number("ST", "3")).unwrap_err().code, "already_shared");
}

#[test]
fn a_new_name_loses_no_change() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let before = s.working(&id);
    fs::write(&before, "<LandXML>mine</LandXML>").unwrap();
    let go = |n: &str| rename(&s.root, "Ann", &id, &s.get(&id).heads, &number("AL", n));
    assert_eq!(go("2").unwrap_err().code, "working_changed");
    s.save(&id, "<LandXML>mine</LandXML>");
    go("2").unwrap();
    assert!(!before.exists(), "nobody goes on with the file under the old name");
    assert!(all_files(before.parent().unwrap()).iter().any(|f| f.components().any(|c| c.as_os_str() == "earlier")));
    s.save(&id, "<LandXML>next</LandXML>");
    let c = s.get(&id);
    assert_eq!(revisions(&c).len(), 3);
    assert!(c.versions[2].path.ends_with("/T092-AL-0002.xml"));
    assert_eq!(c.history[1].kind, "rename");
    assert!(verify(&s.root).unwrap().problems.is_empty());
}

/// Sources and forks come from files that others can write. However many there are, the launcher must not crash.
#[test]
fn endless_sources_and_forks_do_no_harm() {
    let sha = |n: usize| format!("{n:064x}");
    let content = |n: usize, sources| Content { revision: "P01.01".into(), suitability: "S0".into(), sha256: sha(n), bytes: 1, path: "wip/a/a.xml".into(), note: String::new(), sources };
    let version = |n: usize, stage, sources| Version { id: sha(n), stage, content: content(n, sources), time: String::new(), by: String::new(), person: None, accepted: vec![], set_aside: false };
    let source = |container: &str, n: usize| SourceRef { container: container.into(), version: sha(n), revision: String::new(), sha256: sha(n) };
    // Each version of a is made from the one of b before it, and the other way round; the ends meet in a circle
    let n = 200_000;
    let mut states = [ContainerState::default(), ContainerState::default()];
    for i in 0..n {
        let from = source(["b", "a"][i % 2], if i == 0 { n - 1 } else { i - 1 });
        states[i % 2].versions.push(version(i, Stage::Published, vec![from]));
    }
    let [a, b] = states;
    let marks = Marks::new(&[("a".to_string(), (Chain::default(), a)), ("b".to_string(), (Chain::default(), b))].into());
    assert_eq!(marks.stale.len(), n);

    let event = |parents: Vec<String>, body| history::Event { format: 1, subject: "x".into(), parents, time: String::new(), author: String::new(), app: String::new(), nonce: String::new(), body };
    let describe = |t: &str| Body::Describe { title: t.into(), description: String::new(), author: String::new() };
    let register = Body::Register { name: "X".into(), fields: BTreeMap::new(), folder: "a".into(), file_name: "a.xml".into(), type_key: "landxml".into(), original_name: String::new(), title: String::new(), description: String::new(), author: String::new(), content: content(0, vec![]) };
    let mut events = vec![(sha(0), event(vec![], register))];
    events.extend((1..2000).map(|i| (sha(i), event(vec![sha(i - 1)], Body::Record { content: content(i, vec![]) }))));
    let few = Chain { heads: vec![sha(1999)], events: events.clone(), ..Chain::default() };
    assert_eq!(fold(&few).unwrap().versions.len(), 2000);
    events.extend((2000..4000).map(|i| (sha(i), event(vec![sha(1999)], describe("fork")))));
    let many = Chain { heads: (2000..4000).map(sha).collect(), events, ..Chain::default() };
    assert!(fold(&many).is_none());
}

/// What was made from the side that lost a conflict is out of date, although no version came after its source.
#[test]
fn what_was_made_from_a_version_set_aside_is_out_of_date() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    let away = Site { root: s.dir.path().join("away"), dir: tempfile::tempdir().unwrap() };
    fs::create_dir(&away.root).unwrap();
    synchronise(&s.root, &away.root);
    s.save(&id, "<LandXML>here</LandXML>");
    away.save(&id, "<LandXML>there</LandXML>");
    away.go(&id, Stage::Shared).unwrap();
    let from_shared = away.add("m.pdf", "M3", "model", vec![away.pick(&id, "P01")]);
    let from_draft = away.add("n.csv", "ST", "table", vec![away.pick(&id, "P01.02")]);
    let from_both = away.add("o.csv", "XX", "table", vec![away.pick(&id, "P01.01")]);
    synchronise(&s.root, &away.root);

    let end = |by_there: bool| {
        let c = s.get(&id);
        c.conflict.iter().find(|e| (e.kind == "move") == by_there).unwrap().id.clone()
    };
    resolve(&s.root, "Ann", &id, &s.get(&id).heads, &end(false)).unwrap();
    // The chosen side shared nothing, so its draft is what counts
    for made in [&from_shared, &from_draft] {
        let c = s.get(made);
        assert_eq!((c.freshness, c.versions[0].sources[0].newer.as_deref()), (Freshness::Newer, Some("P01.02")));
        assert!(check(&s.root, made, Stage::Shared, "").unwrap().iter().any(|f| f.code == "outdated"));
    }
    // A version that both sides had is judged by what the chosen side made of it
    assert_eq!(s.get(&from_both).freshness, Freshness::Newer);
}

/// The place of the original files can hold a user name, so it is never recorded.
#[test]
fn no_private_facts_are_written() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    s.go(&id, Stage::Shared).unwrap();
    let place = s.dir.path().display().to_string();
    let files = all_files(&s.root.join("history"));
    for f in &files {
        assert!(!fs::read_to_string(f).unwrap().contains(&place), "the history holds a path of this computer");
    }
    assert_eq!(files.len(), 3);
}

// ------------------------------------------------------------------ transmittals

fn labels() -> transmittal::Labels {
    transmittal::Labels { lang: "en".into(), title: "Transmittal".into(), check: "Compare <SHA-256>".into(), ..Default::default() }
}

fn request(items: Vec<SourcePick>, zip: bool) -> TransmittalRequest {
    TransmittalRequest { items, to: "Office <B> & \"C\"".into(), purpose: "S2".into(), note: "Two\nlines".into(), zip, labels: labels() }
}

fn shared(s: &Site, file: &str, kind: &str, body: &str) -> String {
    let id = s.add(file, kind, body, vec![]);
    s.go(&id, Stage::Shared).unwrap();
    id
}

#[test]
fn a_transmittal_holds_copies_lists_and_receipts() {
    let s = site();
    let (a, b) = (shared(&s, "a.xml", "AL", XML), shared(&s, "b.csv", "ST", "x;y"));
    s.go(&b, Stage::Published).unwrap();
    let id = issue(&s.root, "Ann", &request(vec![s.pick(&a, "P01"), s.pick(&b, "C01"), s.pick(&a, "P01")], true)).unwrap();
    let v = load(&s.root).unwrap();
    let t = &v.transmittals[0];
    assert_eq!((t.id.as_str(), t.number.as_str(), t.by.as_str(), t.items.len()), (id.as_str(), "T-0001", "Ann", 2));
    let folder = s.root.join(&t.path);
    assert_eq!(fs::read_to_string(folder.join("T092-AL-0001_P01.xml")).unwrap(), XML);
    assert!(fs::metadata(folder.join("T092-ST-0001_C01.csv")).unwrap().permissions().readonly());

    // The page has no script, and what people typed is text in it
    let page = fs::read_to_string(folder.join("transmittal.html")).unwrap();
    assert!(page.contains("Office &lt;B&gt; &amp; &quot;C&quot;") && page.contains("Two<br>lines") && page.contains("Compare &lt;SHA-256&gt;"));
    assert!(page.contains("default-src 'none'") && !page.contains("<script"));

    // The ZIP holds the same, and nothing with a path in its name
    let zip = place(&s.root, &id).unwrap();
    assert!(zip.ends_with("T092-T-0001.zip"));
    let mut z = zip::ZipArchive::new(fs::File::open(&zip).unwrap()).unwrap();
    let names: Vec<String> = (0..z.len()).map(|i| z.by_index(i).unwrap().name().unwrap().into_owned()).collect();
    assert_eq!(names, ["transmittal.json", "transmittal.html", "T092-AL-0001_P01.xml", "T092-ST-0001_C01.csv"]);
    let made = z.by_index(0).unwrap().last_modified().unwrap();
    assert_eq!(format!("{:04}-{:02}-{:02}T{:02}:{:02}", made.year(), made.month(), made.day(), made.hour(), made.minute()), t.time[..16]);
    let out = s.dir.path().join("received");
    crate::install::extract_zip(&zip, &out).unwrap();
    let r = inspect_received(&s.root, &out).unwrap();
    assert!(r.files.iter().all(|f| f.status == "ok" && f.path.is_some()) && r.extra.is_empty());
    assert_eq!(r.files[0].known_as.as_deref(), Some("T092-AL-0001 P01"));

    // Two people confirm it, also without seeing each other; that is no conflict
    receive(&s.root, "Ann", &id, "Bob", "2026-12-27", "").unwrap();
    let events = s.root.join(format!("history/transmittals/{id}"));
    let first = read_chain(&s.root, &format!("transmittals/{id}")).unwrap().events[0].0.clone();
    write_event(&s.root, &format!("transmittals/{id}"), vec![first], "Cid", Body::Receipt { person: "Cid".into(), date: "2026-12-28".into(), note: String::new() }).unwrap();
    assert_eq!(fs::read_dir(events).unwrap().count(), 3);
    receive(&s.root, "Ann", &id, "Dan", "2026-12-29", "all").unwrap();
    let v = load(&s.root).unwrap();
    assert_eq!(v.transmittals[0].receipts.len(), 3);
    assert!(v.issues.is_empty());
    assert_eq!(receive(&s.root, "Ann", &id, "Bob", "27.12.2026", "").unwrap_err().code, "bad_date");
    assert_eq!(receive(&s.root, "Ann", "nothing", "Bob", "2026-12-27", "").unwrap_err().code, "unknown_container");

    // A newer revision shows on what was handed over
    s.save(&a, "<LandXML>2</LandXML>");
    s.go(&a, Stage::Shared).unwrap();
    assert_eq!(load(&s.root).unwrap().transmittals[0].items[0].newer.as_deref(), Some("P02"));
}

#[test]
fn only_what_counts_can_be_handed_over() {
    let s = site();
    let a = shared(&s, "a.xml", "AL", XML);
    let code = |items| issue(&s.root, "Ann", &request(items, false)).unwrap_err().code;
    assert_eq!(code(vec![]), "nothing_chosen");
    assert_eq!(code(vec![s.pick(&a, "P01.01")]), "not_shared");
    let old = s.pick(&a, "P01");
    s.save(&a, "<LandXML>2</LandXML>");
    s.go(&a, Stage::Shared).unwrap();
    assert_eq!(code(vec![old]), "changed_meanwhile");
    // A recorded file that was changed is not handed over, and nothing is left behind
    let file = version_file(&s.root, &a, &s.pick(&a, "P02").version).unwrap();
    fs::remove_file(&file).unwrap();
    fs::write(&file, "changed").unwrap();
    assert_eq!(code(vec![s.pick(&a, "P02")]), "recorded_changed");
    assert_eq!(fs::read_dir(s.root.join("transmittals")).unwrap().count(), 0);
    assert!(load(&s.root).unwrap().transmittals.is_empty());
}

#[test]
fn a_changed_transmittal_shows() {
    let s = site();
    let a = shared(&s, "a.xml", "AL", XML);
    issue(&s.root, "Ann", &request(vec![s.pick(&a, "P01")], false)).unwrap();
    let whole = verify(&s.root).unwrap();
    assert_eq!((whole.files, whole.problems.len()), (4, 0));
    let folder = s.root.join(&load(&s.root).unwrap().transmittals[0].path);
    fs::remove_file(folder.join("T092-AL-0001_P01.xml")).unwrap();
    fs::remove_file(folder.join("transmittal.json")).unwrap();
    fs::write(folder.join("transmittal.json"), "{}").unwrap();
    let found: Vec<_> = verify(&s.root).unwrap().problems.into_iter().map(|p| (p.name, p.revision, p.code)).collect();
    assert_eq!(found, [("T-0001".to_string(), "transmittal.json".to_string(), "changed"), ("T-0001".to_string(), "T092-AL-0001_P01.xml".to_string(), "missing")]);
}

/// Two people who are not connected both make T-0001. Both stay, and the project says so.
#[test]
fn two_transmittals_with_one_number_are_both_kept() {
    let s = site();
    let a = shared(&s, "a.xml", "AL", XML);
    let there = s.dir.path().join("there");
    fs::create_dir(&there).unwrap();
    synchronise(&s.root, &there);
    issue(&s.root, "Ann", &request(vec![s.pick(&a, "P01")], false)).unwrap();
    issue(&there, "Bob", &request(vec![s.pick(&a, "P01")], false)).unwrap();
    synchronise(&s.root, &there);
    let v = load(&s.root).unwrap();
    assert_eq!(v.transmittals.iter().map(|t| t.number.as_str()).collect::<Vec<_>>(), ["T-0001", "T-0001"]);
    assert_eq!(v.issues.iter().filter(|i| i.code == "duplicateNumber").count(), 2);
    assert!(verify(&s.root).unwrap().problems.is_empty());
    issue(&s.root, "Ann", &request(vec![s.pick(&a, "P01")], false)).unwrap();
    assert_eq!(load(&s.root).unwrap().transmittals[0].number, "T-0002");
}

#[test]
fn a_received_folder_is_only_read_and_never_trusted() {
    let s = site();
    let folder = s.dir.path().join("in");
    fs::create_dir(&folder).unwrap();
    assert_eq!(inspect_received(&s.root, &folder).unwrap_err().code, "not_a_transmittal");
    fs::write(s.dir.path().join("secret.xml"), "secret").unwrap();
    fs::write(folder.join("good.csv"), "good").unwrap();
    fs::write(folder.join("changed.csv"), "other").unwrap();
    fs::write(folder.join("tool.exe"), "MZ").unwrap();
    fs::write(folder.join("extra.txt"), "x").unwrap();
    let sha = |t: &str| hex::encode(<sha2::Sha256 as sha2::Digest>::digest(t.as_bytes()));
    let entry = |file: &str, text: &str| serde_json::json!({ "file": file, "name": "N\u{7}", "title": "t".repeat(5000), "sha256": sha(text) });
    let write = |list: serde_json::Value| fs::write(folder.join("transmittal.json"), list.to_string()).unwrap();
    write(serde_json::json!({ "format": "coypu-transmittal", "version": 1, "number": "T-0009", "files": [
        entry("good.csv", "good"), entry("changed.csv", "x"), entry("gone.pdf", "x"), entry("tool.exe", "MZ"), entry("../secret.xml", "secret"), entry("C:\\secret.xml", "secret"), entry("/etc/hostname", "x"),
    ] }));
    let r = inspect_received(&s.root, &folder).unwrap();
    let got: Vec<_> = r.files.iter().map(|f| (f.status, f.path.is_some())).collect();
    // A program is as the list says, but it cannot be added
    assert_eq!(got, [("ok", true), ("changed", false), ("missing", false), ("ok", false), ("refused", false), ("refused", false), ("refused", false)]);
    assert_eq!((r.files[0].name.as_str(), r.files[0].title.len()), ("N ", 200));
    assert_eq!(r.extra, ["extra.txt"]);

    // One file is read once, however often the list names it, and not at all when its size says enough
    let sized = |file: &str, sha: String, bytes: u64| serde_json::json!({ "file": file, "sha256": sha, "bytes": bytes });
    write(serde_json::json!({ "format": "coypu-transmittal", "version": 1, "files": [
        sized("good.csv", sha("good").to_uppercase(), 4), sized("good.csv", sha("good"), 4), sized("GOOD.csv", sha("good"), 4), sized("changed.csv", sha("other"), 6), sized("transmittal.json", sha("x"), 1),
    ] }));
    let statuses = |r: &Received| r.files.iter().map(|f| f.status).collect::<Vec<_>>();
    assert_eq!(statuses(&inspect_received(&s.root, &folder).unwrap()), ["ok", "refused", "refused", "changed", "refused"]);

    // A name that looks like another one is refused, and what is wrong with it is shown
    fs::write(folder.join("b\u{202e}xslx.html"), "x").unwrap();
    (0..120).for_each(|i| fs::write(folder.join(format!("more{i:03}.txt")), "x").unwrap());
    write(serde_json::json!({ "format": "coypu-transmittal", "version": 1, "files": [entry("b\u{202e}xslx.html", "x")] }));
    let r = inspect_received(&s.root, &folder).unwrap();
    assert_eq!((r.files[0].status, r.files[0].file.as_str()), ("refused", "b\u{fffd}xslx.html"));
    assert_eq!((r.extra.len(), r.extra_more, r.extra[0].as_str()), (50, 74, "changed.csv"));

    write(serde_json::json!({ "format": "coypu-transmittal", "version": 2, "files": [] }));
    assert_eq!(inspect_received(&s.root, &folder).unwrap_err().code, "list_newer");
    write(serde_json::json!({ "format": "something", "version": 1 }));
    assert_eq!(inspect_received(&s.root, &folder).unwrap_err().code, "not_a_transmittal");
    #[cfg(unix)]
    {
        write(serde_json::json!({ "format": "coypu-transmittal", "version": 1, "files": [entry("link.xml", "secret")] }));
        std::os::unix::fs::symlink(s.dir.path().join("secret.xml"), folder.join("link.xml")).unwrap();
        assert_eq!(inspect_received(&s.root, &folder).unwrap().files[0].status, "refused");
    }
    write(serde_json::json!({ "format": "coypu-transmittal", "version": 1, "files": [entry("folder.csv", "x")] }));
    fs::create_dir(folder.join("folder.csv")).unwrap();
    assert_eq!(statuses(&inspect_received(&s.root, &folder).unwrap()), ["unreadable"]);
    // Another program has the file open for itself alone
    #[cfg(windows)]
    {
        use std::os::windows::fs::OpenOptionsExt;
        write(serde_json::json!({ "format": "coypu-transmittal", "version": 1, "files": [entry("good.csv", "good")] }));
        let held = fs::OpenOptions::new().read(true).share_mode(0).open(folder.join("good.csv")).unwrap();
        assert_eq!(statuses(&inspect_received(&s.root, &folder).unwrap()), ["unreadable"]);
        drop(held);
        assert_eq!(statuses(&inspect_received(&s.root, &folder).unwrap()), ["ok"]);
    }
}

/// Windows and Office must stay careful with a file from outside, wherever its copies go.
#[cfg(windows)]
#[test]
fn copies_keep_the_mark_of_a_file_from_outside() {
    let s = site();
    let from = s.file("a.xml", XML);
    files::set_zone(&from, 3);
    let id = s.add_file(from, "AL", vec![]);
    s.go(&id, Stage::Shared).unwrap();
    let c = s.get(&id);
    assert_eq!(files::outside_zone(&working_file(&s.root, &id).unwrap().0), Some(3));
    for v in &c.versions {
        assert_eq!(files::outside_zone(&s.root.join(&v.path)), Some(3), "{}", v.revision);
    }
    issue(&s.root, "Ann", &request(vec![s.pick(&id, "P01")], true)).unwrap();
    let v = load(&s.root).unwrap();
    let folder = s.root.join(&v.transmittals[0].path);
    assert_eq!(files::outside_zone(&folder.join("T092-AL-0001_P01.xml")), Some(3));
    assert_eq!(files::outside_zone(&place(&s.root, &v.transmittals[0].id).unwrap()), Some(3));
}

#[test]
fn dates_are_days_of_the_calendar() {
    assert!(["2026-12-31", "2028-02-29", "2000-02-29"].iter().all(|d| history::is_date(d)));
    assert!(!["2026-02-31", "2026-02-29", "1900-02-29", "2026-04-31", "2026-13-01", "2026-00-10", "2026-01-00", "26-01-01", "2026-1-1", "2026-01-01-01", ""].iter().any(|d| history::is_date(d)));
}

/// Events of a transmittal and of a container cannot take each other's place, and the largest one can be read.
#[test]
fn events_of_transmittals_are_checked() {
    let s = site();
    let a = shared(&s, "a.xml", "AL", XML);
    let c = s.get(&a);
    let item = |file: String| history::Item { container: a.clone(), version: c.versions[1].id.clone(), name: "N".repeat(64), revision: "P01".into(), sha256: "0".repeat(64), file };
    let body = |path: &str, items: Vec<history::Item>| Body::Issue { number: "T-0001".into(), to: "B".into(), purpose: "p".into(), note: "é".repeat(2000), path: path.into(), list_sha256: "0".repeat(64), items };
    let (id, path) = (format!("transmittals/{}", "a".repeat(32)), "transmittals/T-0001_aaaaaa/T092-T-0001");
    let all: Vec<_> = (0..history::MAX_ITEMS).map(|_| item(format!("{}_P01.landxml", "N".repeat(64)))).collect();
    write_event(&s.root, &id, vec![], "Eve", body(path, all.clone())).unwrap();
    assert_eq!(load(&s.root).unwrap().transmittals[0].items.len(), history::MAX_ITEMS);
    let mut more = all;
    more.push(item("a.xml".into()));
    for bad in [body(path, more), body(path, vec![]), body("shared/x/y", vec![item("a.xml".into())]), body("transmittals/../wip", vec![item("a.xml".into())]), body(path, vec![item("a.exe".into())]), body(path, vec![item("../a.xml".into())])] {
        assert_eq!(write_event(&s.root, &id, vec![], "Eve", bad).unwrap_err().code, "internal");
    }
    assert!(write_event(&s.root, &a, vec![], "Eve", body(path, vec![item("a.xml".into())])).is_err());
    assert!(write_event(&s.root, &id, c.heads.clone(), "Eve", Body::Describe { title: "x".into(), description: String::new(), author: "x".into() }).is_err());
}
