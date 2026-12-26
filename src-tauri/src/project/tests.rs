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
        let r = Registration {
            file: self.file(name, body),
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
    assert_eq!(c.versions[3].path, "published/T092-AL-0001/C01/T092-AL-0001.xml");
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
    assert_eq!(fs::read_dir(s.root.join("wip/T092-AL-0001/versions")).unwrap().count(), 1, "a refused version leaves no folder");
    // Another file must not hide changes that were not recorded
    fs::write(s.working(&id), "<LandXML>mine</LandXML>").unwrap();
    let other = s.file("b.xml", "<LandXML>other</LandXML>");
    assert_eq!(rec(Some(other.clone())).unwrap_err().code, "working_changed");
    assert_eq!(rec(Some(s.file("c.csv", "a;b"))).unwrap_err().code, "other_type");
    rec(None).unwrap();
    rec(Some(other)).unwrap();
    assert_eq!(fs::read_to_string(s.working(&id)).unwrap(), "<LandXML>other</LandXML>");
    assert_eq!(fs::read_to_string(s.root.join("wip/T092-AL-0001/earlier/1/T092-AL-0001.xml")).unwrap(), "<LandXML>mine</LandXML>");
    // A working file that somebody deleted comes back from the newest version
    fs::remove_file(s.working(&id)).unwrap();
    assert_eq!(fs::read_to_string(s.working(&id)).unwrap(), "<LandXML>other</LandXML>");
    assert!(!working(&s.root, &id).unwrap().changed);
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
    for (folder, file_name, path) in [("..", "a.xml", "wip/a/a.xml"), ("a", "../../secret.xml", "wip/a/a.xml"), ("a", "a.xml", "wip/../../secret.xml"), ("a", "a.xml", "/secret.xml"), ("a", "a.xml", "history/a.xml"), ("a", "NUL", "wip/a/a.xml")] {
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
    assert!(w.exists && !w.changed && w.lock.is_none());
    let (file, key) = working_file(&s.root, &m).unwrap();
    assert_eq!((key.as_str(), file.file_name().unwrap().to_str().unwrap()), ("coypub", "T092-M3-0001.coypub"));
    fs::write(file.with_file_name("T092-M3-0001.coypub.lock"), r#"{"pid":1,"host":"h","user":"bob","time":"2026-01-01T00:00:00+00:00","app_version":"0.1.0"}"#).unwrap();
    assert_eq!(working(&s.root, &m).unwrap().lock.unwrap().user, "bob");
    let found = check(&s.root, &m, Stage::Shared, "").unwrap();
    assert!(found.iter().any(|f| f.code == "linkedFiles" && f.detail == "1"));
}

/// The place of the original files can hold a user name, so it is never recorded.
#[test]
fn no_private_facts_are_written() {
    let s = site();
    let id = s.add("a.xml", "AL", XML, vec![]);
    s.go(&id, Stage::Shared).unwrap();
    let place = s.dir.path().display().to_string();
    let mut pending = vec![s.root.join("history")];
    let mut seen = 0;
    while let Some(dir) = pending.pop() {
        for e in fs::read_dir(dir).unwrap().flatten() {
            if e.path().is_dir() {
                pending.push(e.path());
            } else {
                seen += 1;
                let text = fs::read_to_string(e.path()).unwrap();
                assert!(!text.contains(&place), "the history holds a path of this computer");
            }
        }
    }
    assert_eq!(seen, 3);
}
