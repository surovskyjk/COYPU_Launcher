# Security policy

## Reporting a vulnerability

Please report security problems **privately** through GitHub's
[private vulnerability reporting](https://github.com/surovskyjk/COYPU_Launcher/security/advisories/new)
rather than in a public issue (if that form is not available, open an issue that only asks for a private
contact, without details). Include the launcher version, Windows version and steps to reproduce.
You will get an answer as soon as possible; fixes are released as a new launcher version.

## How the launcher protects you

- **Verified downloads.** Packages come only from the GitHub Releases of the COYPU repositories over HTTPS
  (redirects are followed only to GitHub's own hosts). Each package's SHA-256 is compared with the digest
  GitHub publishes for the release asset, or with a `SHA256SUMS` file in the release; a mismatch is never
  installed. A package without any published checksum is not downloaded at all. Only a package file you
  downloaded yourself (**Install from a downloaded file…**) can be installed without a published checksum, and
  only after you explicitly confirm it; the tool card then marks it as installed without a published checksum.
- **Safe unpacking.** ZIP entries with absolute paths, `..`, drive letters or symbolic links are rejected;
  size and entry-count limits stop archive bombs. Packages are unpacked into a staging folder and moved
  into place only when complete. The version they replace is moved aside in one step and deleted last, so a
  failed installation leaves it as it was.
- **Projects are untrusted input.** Others can write to a shared project folder. The launcher accepts only relative
  paths inside the project, without `..`, drive, stream or device names, and refuses symbolic links and junctions on the way.
  Every history entry must match the SHA-256 in its file name, and every recorded file is compared with its SHA-256 before
  it moves on. This finds damage and careless edits, not a person who rewrites the whole history on purpose, and names
  in it are statements, not proof of identity. Files are copied to a new place and never over another file; your originals
  are only read. Only known document types can be added, and nothing from a project is started except COYPU Builder with its file.
- **A recorded version cannot be edited by accident.** COYPU Builder opens it with its switch for reading only, after the file was
  compared with its SHA-256 and marked read-only. A Builder that does not know the switch would open it for editing, so it is
  not started. The version of Builder is asked only when you click, because that runs a program of the source checkout you chose.
- **Received files are untrusted too.** The list of a transmittal is only read. A name in it that leads to another folder or
  through a link, that hides characters or that comes twice is refused. Its checksums show that files arrived whole, not who sent them.
  The page the launcher writes for people has no scripts, loads nothing, and shows typed text as text.
- **The Windows mark for files from the internet stays.** Copies in a project, in a transmittal and the ZIP of one keep it, so
  Windows and Office stay careful with them. Only the zone is kept, not the address of the download. A drive that cannot
  hold the mark (for example FAT or some network drives) loses it, as with a copy made in Explorer.
- **No secrets.** The launcher uses no GitHub token or API key and never asks for one. It stores no
  credentials. Tool-specific keys (for example a basemap key) stay in the tools themselves, in the
  operating system's credential store.
- **Least privilege.** Per-user installation, no administrator rights. The web interface has a strict
  Content Security Policy, loads nothing remote, and may only call the launcher's own commands, listen to its
  events and open the system file/folder picker. Web pages open in your browser only for an allowlisted set of
  sites, and files are handed to their default program only for document types (never executables or scripts).
- **Careful deleting.** Uninstalling removes only the version folders the launcher made itself. Other files in the
  tools folder stay, and the launcher refuses a tools folder that holds the workspace.
- **Builds in public.** Release builds run on GitHub-hosted runners with first-party actions pinned to
  commit hashes, and publish a `SHA256SUMS` file with the installer.

## Supported versions

Only the latest release receives fixes.
