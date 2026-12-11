# Compliance and standards audit — COYPU Launcher with Projects (CDE)

*[Česká verze](AUDIT.cs.md)*

| | |
|---|---|
| Subject | COYPU Launcher, version after 0.1.0 (adds the Projects section: a local common data environment with BCF issues) |
| Date | 11 December 2026 |
| Scope | The launcher and its Projects (CDE) module, against EU and Czech law and the international and Czech standards that apply to engineering software and to information management in construction. The COYPU tools the launcher installs are separate programs and are out of scope. |
| Nature | A self-assessment by the project, written to support decisions. **It is not legal advice and not a certification.** |

## How this was checked, and its limits

The checks were made from the source code, the tests and the published texts of laws and standards. The
session that wrote this could not open most primary sources directly: EUR-Lex, e-Sbírka, zakonyprolidi.cz,
iso.org, buildingsmart.org, agenturacas.gov.cz and spravazeleznic.cz were outside its network. The facts
below were therefore taken from search-engine extracts of those sources and from secondary sources (law
firms, standards bodies' catalogues), except the BCF schemas, which were downloaded from buildingSMART's
GitHub repository and used to validate the launcher's output. Each finding carries a confidence level:

- **High** — consistent across several sources, or verified directly (code, schema, tests).
- **Medium** — from catalogue entries or reliable secondary sources; check the primary text before relying on it.
- **Low** — single or uncertain source; treat as a lead, not a fact.

Before you rely on any statement for a contract or a public tender, read the cited article in its official
version.

## Summary

| Area | Applies to the launcher? | Result |
|---|---|---|
| Cyber Resilience Act (EU) 2024/2847 | No, while it is free and not monetised | Practices already follow its spirit (SBOM-like notices, vulnerability policy, checksums) |
| Product Liability Directive (EU) 2024/2853 | No, while supplied outside a commercial activity | — |
| Czech Cybersecurity Act 264/2025 Sb. (NIS2) | No direct duty on the author | Helps regulated users with supply-chain checks |
| GDPR and Act 110/2019 Sb. | The authors process no personal data; **users' organisations do**, in their project records | PRIVACY.md extended for the CDE; data minimisation advice added |
| ePrivacy, Act 127/2005 Sb. § 89(3) | No cookies or trackers | Compliant |
| Accessibility Act 424/2023 Sb. (EAA) | No (B2B desktop software is not a listed product) | WCAG 2.1 AA followed voluntarily |
| AI Act (EU) 2024/1689, Art. 50 | No labelling duty for cartoon mascots | Optional credit |
| Copyright Act 121/2000 Sb. | Yes | Code licensed under MIT; see the note on the artwork |
| Trademarks (OSMF, buildingSMART) | Yes | **Two logo look-alikes removed from the mascots**; non-affiliation statement added |
| Building Act 283/2021 Sb., decree 131/2024 Sb. | Context only | The Czech railway preset follows the A–E structure of the documentation |
| BIM Act 330/2025 Sb. (in force 1 Jan 2027) | Context only | Open formats (BCF, IFC, CSV) and ISO 19650 workflow help users meet it |
| ISO 19650-1/-2 (CDE, delivery) | Voluntary | **Aligned** with the four information states and container metadata; gaps listed below |
| ISO 19650-5, ISO/IEC 27001 | Voluntary | Controls mapped; local storage only, no access control of its own |
| BCF 3.0 (buildingSMART) | Voluntary | Export validated against the official XSDs; 2.1 and 3.0 import |
| EN 50716:2023 (railway software) | No (design aid, not railway application software) | — |

## 1. EU and Czech law

### 1.1 Cyber Resilience Act — Regulation (EU) 2024/2847

- The reporting duties of Art. 14 apply from 11 September 2026; the rest of the Regulation applies from
  11 December 2027 (Art. 71). *High.*
- Free and open-source software is in scope only when it is made available in the course of a commercial
  activity; software that is not monetised is not (recitals 17–19; Commission guidelines of November 2026).
  An "open-source software steward" (Art. 3(14), Art. 24) is a legal person, so an individual author is not
  one. *High on the dates, medium on the recital numbers.*
- **Finding:** the launcher is free, has no paid features and no paid support, so it is outside the CRA.
  Charging for the software, for support or for features, or recurring sponsorship tied to the product,
  would need a fresh check.
- Already in place and in the spirit of the CRA: a vulnerability-reporting policy (SECURITY.md, GitHub
  private vulnerability reporting), a list of all third-party components (THIRD_PARTY_NOTICES.md, generated),
  SHA-256 checksums of every release, no network access without consent, and no default credentials.

### 1.2 Product Liability Directive — Directive (EU) 2024/2853

- Software is a product (Art. 4(1)). Free and open-source software developed or supplied outside a
  commercial activity is excluded (Art. 2(2), recital 14). *High.*
- Transposition was due by 9 December 2026. The Czech transposition is prepared as an amendment of the Civil
  Code (89/2012 Sb., §§ 2939 ff.); no Sb. number was found at the date of this audit. *Medium-low.*
- **Finding:** does not apply while the launcher is free and collects no personal data. The licence
  (MIT) and the About page state that the software is provided without warranty and that engineering
  results must be checked by a qualified person.

### 1.3 Cybersecurity — NIS2 and Act No. 264/2025 Sb.

- Act No. 264/2025 Sb., on cybersecurity, in force since 1 November 2025, with decrees 408/2025 Sb.
  (regulated services), 409/2025 Sb. and 410/2025 Sb. (security measures, higher and lower regime) and
  334/2025 Sb. (NÚKIB portal). *High.*
- Duties fall on the providers of regulated services, who must manage their suppliers (decree 409/2025 Sb.
  defines a "significant supplier"). A free tool an engineer downloads is not a contracted supply. *Medium.*
- **Finding:** no direct duty on the author. An organisation that is a regulated entity (for example a rail
  infrastructure manager) can use the release checksums, the component list and SECURITY.md in its own
  supplier assessment.

### 1.4 Personal data and electronic communications

- GDPR (Regulation (EU) 2016/679), Czech Act No. 110/2019 Sb. on personal data processing. *High.*
- Act No. 127/2005 Sb., § 89(3) (consent for storing information in a user's terminal equipment, except what
  is strictly necessary). *Medium on the exact wording.*
- **Findings:**
  - The launcher sends nothing to its authors: no accounts, telemetry or analytics. GitHub release checks are
    off until the user enables them. *High (code review).*
  - **New with the CDE:** the user's name ("Your name in the records") is written into each project's records
    (`.coypu-cde` in the project folder) and into the BCF and CSV files the user exports. So are the names
    of the people a deliverable or an issue is assigned to. This is processing by the **user's organisation**
    as controller, not by the authors. The launcher stores the name in its settings file only and never
    transmits it.
  - The change log is append-only and hash-chained, so a name cannot be removed from it without breaking
    the integrity check. This is intended (ISO 19650 audit trail), but it is a tension with the right to
    erasure. **Advice:** sign with initials, a staff number or a role code where your organisation prefers
    it, and keep project records under your organisation's records-retention rules.
  - No cookies or similar identifiers. The web interface loads nothing from the internet (strict Content
    Security Policy). *High.*
- **Action taken:** PRIVACY.md now describes the CDE records, where they live and who controls them.

### 1.5 Accessibility

- Directive (EU) 2019/882 (European Accessibility Act) and Czech Act No. 424/2023 Sb., in force since
  28 June 2025, cover listed consumer products and services only. *High.*
- EN 301 549 V3.2.1 (WCAG 2.1 AA) still gives the presumption of conformity; V4.1.1 was published in
  September 2026 but is not yet cited in the Official Journal. WCAG 2.2 is ISO/IEC 40500:2025. *High.*
- **Finding:** not legally required for B2B engineering desktop software. The launcher follows WCAG 2.1 AA
  voluntarily: keyboard operation, visible focus, labelled form fields, contrast, reduced motion. The CDE
  marks the four information states and issue statuses by shape **and** colour, not by colour alone.
- **Not done:** a test with a screen reader and a formal audit against EN 301 549.

### 1.6 Artificial intelligence — Regulation (EU) 2024/1689

- Art. 50 (transparency) applies from 2 August 2026. Marking of synthetic content is the duty of the
  *provider* of the generating system (Art. 50(2)); a *deployer* must disclose only deep fakes (Art. 50(4),
  Art. 3(60)). *High.*
- The launcher contains no AI system. Cartoon mascots are not deep fakes. **No labelling duty.**

### 1.7 Copyright and licences — Act No. 121/2000 Sb.

- Computer programs are protected as literary works (§ 2(2), § 65); the author is a natural person (§ 5).
  The Municipal Court in Prague held that an image generated by AI is not a work (judgment of 11 Oct 2023,
  ref. 10 C 13/2023-16). *High.*
- **Findings:**
  - The code is protected and licensed under MIT; third-party components and their licences are listed in
    THIRD_PARTY_NOTICES.md, generated from the lock files.
  - The ČÚZK Data200 extract on the home map is used under CC BY 4.0 with attribution and a description of
    the changes. *High.*
  - **Artwork:** if the mascots and icons were made with a generative tool, they are probably not protected
    by copyright unless a person added substantial creative work. **Advice:** do not claim exclusive rights
    in them, check the tool's terms of use, and keep the original files out of the repository (only
    re-encoded files without metadata are committed).

### 1.8 Trademarks and affiliation

- OpenStreetMap: the plain word may be used for factual reference; the logo needs permission and must not be
  modified; the OSMF recommends a non-affiliation statement. *Medium-high.*
- "IFC" and the IFC logos are trademarks of buildingSMART International; certification logos are reserved to
  certified software. *Medium.*
- **Found and fixed:**
  - the Builder mascot's tablet showed two **IFC logo look-alikes**; they were painted over with a neutral
    cross-section and document icon, and only the plain text "IFC" remains;
  - the Feeder mascot's tablet showed an **OpenStreetMap logo look-alike**; it was replaced by a neutral
    map pin, and only the plain word remains.
- **Action taken:** the About page and README state that COYPU is not affiliated with or endorsed by the
  OpenStreetMap Foundation, buildingSMART International, ČÚZK or Správa železnic, and that names are used
  only to describe compatibility. The launcher never claims IFC or BCF certification.

### 1.9 Building law, BIM law and public procurement (context)

- Building Act No. 283/2021 Sb.: applies to reserved structures, including railways, from 1 January 2024 and
  to all others from 1 July 2024. Decree No. 131/2024 Sb. on documentation of constructions, in force from
  1 July 2024; documents are filed electronically through the builder portal (decree 190/2024 Sb.). BIM is
  allowed, not required. *Medium.*
- Act No. 330/2025 Sb. on the management of information about buildings and the built environment: general
  effect 1 January 2027, with later phases; it makes BIM mandatory for above-threshold public works of the
  state and similar contracting authorities. *Medium-high.*
- Public Procurement Act No. 134/2016 Sb., § 103(3): contracting authorities may require electronic
  building-information-modelling tools; where such tools are not generally available, they must offer
  alternative access (Directive 2014/24/EU, Art. 22(4)). *Medium.*
- Správa železnic: directive SM011 "Dokumentace staveb Správy železnic" (in force 8 April 2022) sets the
  documentation stages; BIM rules are in the contract documents (BIM protocol, EIR, BEP template, CCI
  classification, railway data standard). *Medium.*
- **Finding:** none of these bind the software. They argue for open formats (BCF, IFC, CSV), ISO 19650
  states and editable presets, which the CDE provides. The Czech railway preset follows the A–E structure of
  decree 131/2024 Sb. and says that the client's BIM protocol and EIR take precedence.

## 2. Standards

### 2.1 ISO 19650 — information management using BIM

Parts and Czech adoptions: ISO 19650-1:2018 (ČSN EN ISO 19650-1, 10/2019), -2:2018 (12/2019), -3:2020,
-4:2022, -5:2020 (02/2021), -6:2025. Revisions of parts 1–2 are at DIS stage; no new edition is published.
*High for the ISO editions, medium-high for the ČSN dates.*

How the Projects section meets the CDE requirements (ISO 19650-1, clause 12; ISO 19650-2, 5.1.3, 5.4.4–5.4.5):

| Requirement | Implementation | Status |
|---|---|---|
| Information containers with a unique ID by an agreed convention | Container ID composed from the preset's fields; checked live; unique in the project; locked once shared | Met |
| Four states: work in progress, shared, published, archive | Four states, folders per state; moves follow the standard (WIP → shared → published; any → archive; rework back to WIP) | Met |
| Container metadata: status (suitability), revision, classification | Status and revision per state, checked against the preset; classification **not yet** | Partly — see gap G1 |
| Check, review and approve before sharing or publishing | Each move needs a status code valid for the target state and a revision of the agreed form; publishing checks the shared copy's SHA-256 | Met as a workflow; reviewer identity not authenticated (gap G2) |
| Shared information is not changed after sharing | Copies are created new, never overwritten; published copies are read-only; superseded copies go to the archive; SHA-256 recorded | Met |
| Audit trail | Append-only change log, each line chained by SHA-256; "Verify integrity" checks the log and every copy | Met; tamper-evident, not tamper-proof (gap G3) |
| Delivery plan (TIDP/MIDP) with milestones and responsibilities | Delivery plan per project: milestone, due date, responsible person, done flag, overdue marking; CSV import/export | Met for a single task team; aggregation of several teams' TIDPs is manual |
| Information requirements (EIR), BEP | Not modelled; presets carry naming, codes and folders agreed in the BEP | Out of scope |
| Access control by role and security (ISO 19650-5) | Relies on the operating system's file permissions | Gap G4 |

The archive is implemented as a state of a deliverable *and* as the folder that receives superseded
published copies. ISO 19650-1 treats the archive as a journal of everything shared and published; together
with the change log, the implementation keeps that record. *Medium.*

**The Projects section is "aligned with ISO 19650", not certified.** It is a single-user, local CDE: it
helps an engineer or a small team keep to the convention, but it is not a CDE *solution* for a multi-party
project in the sense of ISO 19650-1 clause 12 (no server, no authentication, no access rights).

### 2.2 Naming, status and revision codes

- The ISO 19650 preset follows the UK National Annex to BS EN ISO 19650-2 (2021 edition): container ID
  Project–Originator–Volume/System–Level/Location–Type–Role–Number; status codes S0–S4, A1 and CR;
  revisions P01.01, P01, C01. *Medium (BSI text not opened).*
- No Czech national naming or status table was found; ČAS publishes guidance on the CDE and on applying
  ČSN EN ISO 19650. The Czech railway preset is therefore a sample, and the BIM protocol of each contract
  takes precedence. *Medium.*
- Presets are JSON files, validated on import (size limit, unknown fields refused, reserved field names,
  patterns). Users can import, export, duplicate and edit them.

### 2.3 BCF — BIM Collaboration Format (buildingSMART)

- Export: BCF 3.0 (`bcf.version`, `extensions.xml`, `project.bcfp`, `documents.xml`, `markup.bcf`, snapshots
  and viewpoints). Each part was validated with `xmllint` against the official BCF 3.0 XSDs (tag `v3.0` of
  buildingSMART/BCF-XML). GUIDs are lowercase; date-times are written in UTC. *High.*
- Import: BCF 2.0/2.1 and 3.0, merged by GUID (newer topic wins, comments merged by GUID).
- **Limitation:** BCF 2.1 viewpoint files (`.bcfv`) are kept unchanged on export to 3.0; a 3.0 reader may
  not accept them. Snapshots are kept and shown. The BCF REST API is not implemented (file exchange only).

### 2.4 IFC 4.3 — ISO 16739-1:2024

The launcher does not read or write IFC; issues can reference IFC files (BCF header files) and documents.
COYPU Builder plans IFC 4.3 export. IFC 4.3 covers railway alignment, including transition curves. *High.*

### 2.5 Classification — ISO 12006-2 and CCI

ISO 12006-2:2015 (ČSN ISO 12006-2, 2017) is the framework; CCI is the classification system built on it,
promoted by Agentura ČAS and used in the BIM contract documents of Správa železnic. *Medium-high.* **Gap G1:** presets have no classification field yet.

### 2.6 Information security — ISO 19650-5:2020 and ISO/IEC 27001:2022 (+ Amd 1:2024)

These standards apply to organisations, not to a program; the table shows which Annex A controls the
software supports.

| Control (ISO/IEC 27001:2022 Annex A) | How the launcher supports it |
|---|---|
| 5.33 Protection of records; 8.15 Logging | Hash-chained change log; integrity verification |
| 8.24 Use of cryptography | SHA-256 checksums for downloads, copies and the log |
| 8.25–8.28 Secure development and coding | Typed IPC, input validation, limits, tests for hostile inputs, `clippy -D warnings`, dependency audit |
| 8.7 Protection against malware | Downloads only over HTTPS from GitHub, checked against published checksums; no code execution from project files |
| 8.12 Data leakage prevention | No network use in the CDE; nothing leaves the computer unless the user exports it |
| 5.15–5.18 Access control | **Not provided** — relies on folder permissions (gap G4) |

### 2.7 Software quality and life cycle

ISO/IEC 25010:2023 (product quality model) and ISO/IEC/IEEE 12207:2026 (software life-cycle processes;
replaces the 2017 edition). *High / medium-high.* The project follows them informally: requirements in
issues, review before merge, automated tests (Rust and TypeScript), release checksums, a change history in
Git. There is no formal quality management system.

### 2.8 Railway software — EN 50716:2023

EN 50716:2023 "Railway applications — Requirements for software development" replaces EN 50128 and
EN 50657 and covers signalling, control and on-board software. *Medium-high.* An office design aid is not
railway application software, so it is **out of scope**. Tool classification would only matter if a
COYPU output were fed into safety-related software.

### 2.9 LandXML 1.2

A de facto industry schema (LandXML.org, 2008), not an ISO, CEN or OGC standard; IFC 4.3 is the formal
standard for alignments. *Medium-high.* Used by COYPU Feeder and COYPU; the launcher only previews it.

## 3. Security review of the Projects (CDE) module

| Threat | Control | Verified by |
|---|---|---|
| A hostile BCF archive (zip bomb, path traversal, symbolic links, huge entries) | Limits: 300 MB file, 20 000 entries, 50 MB per entry, 1 GiB in total, compression ratio ≤ 200 for large entries; every path checked; links refused | Unit tests with hostile archives |
| XML attacks (entity expansion, external entities) | Own bounded parser: no DOCTYPE, no unknown entities, depth ≤ 32, ≤ 50 000 nodes | Unit tests (billion laughs, XXE) |
| CSV formula injection when the exported plan is opened in a spreadsheet | Cells starting with `=`, `+`, `-`, `@`, tab or CR are prefixed with `'` | Unit tests |
| Oversized or malformed inputs (CSV, presets, pictures) | Row, cell and size limits; JSON with unknown fields refused; pictures checked by header, ≤ 5 MB and ≤ 1500 px | Unit tests |
| Writing outside the project, or into its records | Every path resolved inside the project root; `.coypu-cde` refused as a target; symbolic links not followed | Unit tests |
| Changing shared or published information | Copies created with create-new semantics; published copies read-only; SHA-256 recorded and re-checked before publishing | Unit tests |
| Undetected edits of the records | Hash-chained log; integrity check of the log and all copies | Unit tests |
| The web view reaching arbitrary files | Projects are named by a registry handle; paths come only from system dialogs and are checked in Rust; only `dialog:allow-open` and `dialog:allow-save` capabilities | Code review |
| Script injection in the interface | All text set as text nodes; strict Content Security Policy without inline scripts or styles | Code review |
| Two windows writing at once | One write lock per process | Code review |

**Residual risks:**

- **G3** — the log is tamper-evident, not tamper-proof: someone with write access to the folder can rewrite
  the whole chain. For evidence, keep the project in a versioned store (Git, a document-management system)
  or add qualified electronic time stamps (eIDAS) to published copies.
- **G4** — no access control of its own. Use folder permissions, an encrypted drive or a managed CDE for
  confidential (ISO 19650-5 sensitive) information.
- **G5** — not designed for several people writing to the same project at the same time over a network
  share: there is no cross-computer file locking. One person should administer the records; others
  exchange BCF and CSV files.
- **G2** — the author name is self-declared; it identifies, it does not authenticate.

## 4. Actions

Done in this release:

1. Logo look-alikes (IFC, OpenStreetMap) removed from the mascots; original artwork not committed.
2. Non-affiliation statement on the About page and in the README.
3. PRIVACY.md extended for the CDE records.
4. CDE security controls and tests as listed in section 3.
5. The About page cites ISO/IEC/IEEE 12207:2026 and states that the CDE is aligned with, not certified
   against, ISO 19650.

Recommended next:

| # | Action | Why |
|---|---|---|
| G1 | Optional classification field (CCI / ISO 12006-2) in presets and container metadata | ISO 19650-1 12.1; Správa železnic contracts |
| G2 | Optional review step with a second named person before publishing | ISO 19650-2 check-review-approve |
| G3 | Export of a signed or time-stamped record of published copies | Evidence value |
| G4–G5 | A documented way to use the CDE with a managed CDE or Git | Multi-party projects, ISO 19650-5 |
| — | Machine-readable SBOM (CycloneDX) attached to releases | CRA practice, supply-chain checks by regulated users |
| — | Code-signing of the installer | Integrity, fewer SmartScreen warnings |
| — | Screen-reader test against EN 301 549 V3.2.1 | Accessibility |
| — | Upgrade BCF 2.1 viewpoints to 3.0 on export | BCF 3.0 conformance |
| — | Check the Czech transposition of the PLD once it is published | Liability |

## 5. Sources

Primary sources (read the official versions):

- EUR-Lex: Regulation (EU) 2024/2847; Directive (EU) 2024/2853; Directive (EU) 2022/2555; Regulation (EU)
  2016/679; Directive (EU) 2019/882; Regulation (EU) 2024/1689 — https://eur-lex.europa.eu
- e-Sbírka: Acts 264/2025, 110/2019, 127/2005, 424/2023, 121/2000, 283/2021, 330/2025, 134/2016 Sb.;
  decrees 408–410/2025, 334/2025, 131/2024, 190/2024 Sb. — https://e-sbirka.gov.cz
- Městský soud v Praze, 10 C 13/2023-16 — https://msp.gov.cz/documents/14569/1865919/10C_13_2023_10
- OSMF Trademark Policy — https://osmfoundation.org/wiki/Trademark_Policy
- buildingSMART Brand Policy (2021) — https://www.buildingsmart.org/wp-content/uploads/2021/05/bSI_Brand_Policy_2021.pdf
- BCF-XML 3.0 schemas — https://github.com/buildingSMART/BCF-XML/tree/v3.0
- IFC 4.3 — https://github.com/buildingSMART/IFC4.3.x-development
- ISO catalogue: ISO 19650-1/-2/-5, ISO 12006-2, ISO/IEC 27001, ISO/IEC 25010, ISO/IEC/IEEE 12207,
  ISO 16739-1 — https://www.iso.org
- Agentura ČAS, Koncepce BIM and CCI — https://koncepcebim.gov.cz, https://cci.koncepcebim.gov.cz
- Správa železnic, BIM contract documents — https://www.spravazeleznic.cz/digitalizace/bim
