"""Writes demo.coypub: a small file with the tables of COYPU Builder's project file that the launcher reads.

The content is invented. Small pages make the reader walk inner pages and overflow pages.
Run: python make_demo_coypub.py
"""

import hashlib
import sqlite3
from pathlib import Path

target = Path(__file__).with_name("demo.coypub")
target.unlink(missing_ok=True)
db = sqlite3.connect(target)
db.execute("PRAGMA page_size = 512")
db.execute(
    "CREATE TABLE project ( id TEXT NOT NULL, name TEXT NOT NULL, schema_version INTEGER NOT NULL, app TEXT NOT NULL,"
    " tool_version TEXT NOT NULL, crs TEXT, base_point TEXT, created_at TEXT NOT NULL, saved_at TEXT NOT NULL)"
)
db.execute("ALTER TABLE project ADD COLUMN revision INTEGER NOT NULL DEFAULT 0")
db.execute("ALTER TABLE project ADD COLUMN history_cursor INTEGER NOT NULL DEFAULT 0")
db.execute(
    "CREATE TABLE source_file ( source_id TEXT NOT NULL, ordinal INTEGER NOT NULL, name TEXT NOT NULL,"
    " sha256 TEXT NOT NULL, size INTEGER NOT NULL, companion_of INTEGER NULL, body TEXT NULL,"
    " storage TEXT NOT NULL DEFAULT 'embedded' CHECK (storage IN ('embedded', 'linked')), root TEXT NULL,"
    " path TEXT NULL, PRIMARY KEY (source_id, ordinal), CHECK ((storage = 'embedded') = (body IS NOT NULL)))"
)
db.execute(
    "INSERT INTO project VALUES ('demo', 'Demo line', 3, 'coypu-builder', '0.1.0', 'EPSG:5514', ?,"
    " '2026-01-01T00:00:00+00:00', '2026-01-02T10:00:00+00:00', 300, 0)",
    ("[" + ", ".join(["0.0"] * 400) + "]",),
)
for i in range(60):
    digest = hashlib.sha256(f"file {i}".encode()).hexdigest()
    linked = i == 7
    db.execute(
        "INSERT INTO source_file VALUES (?, 0, ?, ?, ?, NULL, ?, ?, ?, ?)",
        (f"s{i:02}", f"file {i}.xml", digest, len(f"file {i}"), None if linked else digest,
         "linked" if linked else "embedded", "project" if linked else None, f"file {i}.xml" if linked else None),
    )
db.commit()
db.close()
