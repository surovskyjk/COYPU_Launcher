//! Anonymous, read-only access to GitHub Releases.
//!
//! The launcher sends no token and no personal data: GitHub sees an ordinary HTTPS request with the
//! launcher's name and version as User-Agent. Responses are cached with their ETag, so repeated checks
//! cost nothing against GitHub's anonymous rate limit.

use crate::error::{AppError, AppResult};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::time::Duration;

pub const API: &str = "https://api.github.com";

/// Hosts a download may be served from (GitHub redirects release downloads to its asset storage).
pub const DOWNLOAD_HOSTS: &[&str] = &[
    "github.com",
    "objects.githubusercontent.com",
    "release-assets.githubusercontent.com",
    "github-releases.githubusercontent.com",
];

pub fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent(concat!("COYPU-Launcher/", env!("CARGO_PKG_VERSION")))
        .https_only(true)
        .connect_timeout(Duration::from_secs(15))
        .read_timeout(Duration::from_secs(60))
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            let allowed = attempt.url().scheme() == "https"
                && attempt
                    .url()
                    .host_str()
                    .is_some_and(|h| h == "api.github.com" || DOWNLOAD_HOSTS.contains(&h));
            if attempt.previous().len() >= 5 || !allowed {
                attempt.stop()
            } else {
                attempt.follow()
            }
        }))
        .build()
        .expect("HTTP client")
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Asset {
    pub name: String,
    pub size: u64,
    /// `sha256:<hex>` as published by GitHub
    pub digest: Option<String>,
    pub download_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Release {
    pub tag: String,
    pub version: String,
    pub name: String,
    pub published_at: Option<String>,
    pub html_url: String,
    pub notes: String,
    pub assets: Vec<Asset>,
}

/// Outcome of a release check for one repository.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "state", rename_all = "camelCase")]
pub enum ReleaseStatus {
    Available { release: Release },
    /// The repository is private (or does not exist): anonymous users cannot download it
    NotPublic,
    /// Public repository without a published release
    NoRelease,
    RateLimited { reset_epoch: Option<u64> },
    Failed { code: String, detail: String },
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct CacheEntry {
    pub etag: Option<String>,
    pub status: Option<ReleaseStatus>,
    pub checked_at: Option<String>,
}

pub type ReleaseCache = BTreeMap<String, CacheEntry>;

#[derive(Deserialize)]
struct ApiRelease {
    tag_name: String,
    name: Option<String>,
    published_at: Option<String>,
    html_url: String,
    body: Option<String>,
    draft: bool,
    prerelease: bool,
    assets: Vec<ApiAsset>,
}

#[derive(Deserialize)]
struct ApiAsset {
    name: String,
    size: u64,
    digest: Option<String>,
    browser_download_url: String,
}

const MAX_NOTES: usize = 20_000;

fn to_release(r: ApiRelease, owner: &str, repo: &str) -> AppResult<Release> {
    if r.draft || r.prerelease {
        return Err(AppError::new("no_release", "latest release is a draft or prerelease"));
    }
    let prefix = format!("https://github.com/{owner}/{repo}/releases/download/");
    let assets = r
        .assets
        .into_iter()
        // The name becomes a file name in the download cache
        .filter(|a| a.browser_download_url.starts_with(&prefix) && !a.name.contains(['/', '\\', ':']))
        .map(|a| Asset {
            name: a.name,
            size: a.size,
            digest: a.digest.filter(|d| parse_sha256_digest(d).is_some()),
            download_url: a.browser_download_url,
        })
        .collect();
    let mut notes = r.body.unwrap_or_default();
    if notes.len() > MAX_NOTES {
        let cut = (0..=MAX_NOTES).rev().find(|i| notes.is_char_boundary(*i)).unwrap_or(0);
        notes.truncate(cut);
        notes.push_str("\n\n…");
    }
    Ok(Release {
        version: r.tag_name.trim_start_matches('v').to_string(),
        name: r.name.filter(|n| !n.trim().is_empty()).unwrap_or_else(|| r.tag_name.clone()),
        tag: r.tag_name,
        published_at: r.published_at,
        html_url: r.html_url,
        notes,
        assets,
    })
}

/// `sha256:<64 hex>` → lower-case hex.
pub fn parse_sha256_digest(d: &str) -> Option<String> {
    let hex = d.strip_prefix("sha256:")?;
    (hex.len() == 64 && hex.chars().all(|c| c.is_ascii_hexdigit())).then(|| hex.to_ascii_lowercase())
}

fn rate_limit_reset(resp: &reqwest::Response) -> Option<u64> {
    resp.headers().get("x-ratelimit-reset")?.to_str().ok()?.parse().ok()
}

fn is_rate_limited(resp: &reqwest::Response) -> bool {
    let status = resp.status().as_u16();
    status == 429
        || (status == 403
            && resp
                .headers()
                .get("x-ratelimit-remaining")
                .and_then(|v| v.to_str().ok())
                .is_some_and(|v| v == "0"))
}

async fn get(client: &reqwest::Client, url: &str, etag: Option<&str>) -> AppResult<reqwest::Response> {
    let mut req = client
        .get(url)
        .header("Accept", "application/vnd.github+json")
        .header("X-GitHub-Api-Version", "2022-11-28");
    if let Some(tag) = etag {
        req = req.header("If-None-Match", tag);
    }
    Ok(req.send().await?)
}

/// Check the latest release of `owner/repo`, reusing the cached answer when GitHub says it is unchanged.
pub async fn latest_release(client: &reqwest::Client, owner: &str, repo: &str, cached: Option<&CacheEntry>) -> (ReleaseStatus, Option<String>) {
    let url = format!("{API}/repos/{owner}/{repo}/releases/latest");
    let etag = cached.and_then(|c| c.etag.as_deref());
    let resp = match get(client, &url, etag).await {
        Ok(r) => r,
        Err(e) => return (ReleaseStatus::Failed { code: e.code.into(), detail: e.detail }, None),
    };
    if resp.status() == reqwest::StatusCode::NOT_MODIFIED {
        if let Some(status) = cached.and_then(|c| c.status.clone()) {
            return (status, cached.and_then(|c| c.etag.clone()));
        }
    }
    if is_rate_limited(&resp) {
        return (ReleaseStatus::RateLimited { reset_epoch: rate_limit_reset(&resp) }, None);
    }
    let new_etag = resp.headers().get("etag").and_then(|v| v.to_str().ok()).map(String::from);
    match resp.status().as_u16() {
        200 => match resp.json::<ApiRelease>().await {
            Ok(r) => match to_release(r, owner, repo) {
                Ok(release) => (ReleaseStatus::Available { release }, new_etag),
                Err(_) => (ReleaseStatus::NoRelease, None),
            },
            Err(e) => (ReleaseStatus::Failed { code: "parse".into(), detail: e.without_url().to_string() }, None),
        },
        404 => {
            // A private repository and a public one without releases both answer 404 here
            let repo_url = format!("{API}/repos/{owner}/{repo}");
            match get(client, &repo_url, None).await {
                Ok(r) if r.status().is_success() => (ReleaseStatus::NoRelease, None),
                Ok(r) if is_rate_limited(&r) => (ReleaseStatus::RateLimited { reset_epoch: rate_limit_reset(&r) }, None),
                Ok(r) if r.status().as_u16() == 404 => (ReleaseStatus::NotPublic, None),
                Ok(r) => (ReleaseStatus::Failed { code: "http".into(), detail: format!("HTTP {}", r.status()) }, None),
                Err(e) => (ReleaseStatus::Failed { code: e.code.into(), detail: e.detail }, None),
            }
        }
        s => (ReleaseStatus::Failed { code: "http".into(), detail: format!("HTTP {s}") }, None),
    }
}

/// Download a small text asset (a checksum list) completely into memory.
pub async fn fetch_small_text(client: &reqwest::Client, url: &str, limit: u64) -> AppResult<String> {
    check_download_url(url)?;
    let resp = client.get(url).send().await?.error_for_status()?;
    if resp.content_length().is_some_and(|l| l > limit) {
        return Err(AppError::new("too_large", "checksum file is too large"));
    }
    let bytes = resp.bytes().await?;
    if bytes.len() as u64 > limit {
        return Err(AppError::new("too_large", "checksum file is too large"));
    }
    Ok(String::from_utf8_lossy(&bytes).into_owned())
}

pub fn check_download_url(url: &str) -> AppResult<()> {
    if url.starts_with("https://github.com/") && url.contains("/releases/download/") {
        Ok(())
    } else {
        Err(AppError::new("url_not_allowed", "unexpected download address"))
    }
}

/// Find `<hex>  <name>` in a SHA256SUMS file.
pub fn digest_from_sums(sums: &str, asset_name: &str) -> Option<String> {
    sums.lines().find_map(|line| {
        let mut parts = line.split_whitespace();
        let hex = parts.next()?;
        let name = parts.next()?.trim_start_matches('*');
        (name == asset_name).then(|| parse_sha256_digest(&format!("sha256:{hex}"))).flatten()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn digest_parsing_is_strict() {
        let hex = "bddd9df3271496d13947dc8f4443379b9b7fae6558c0a0f90ab3c07e071abe22";
        assert_eq!(parse_sha256_digest(&format!("sha256:{hex}")).as_deref(), Some(hex));
        assert!(parse_sha256_digest("sha1:abc").is_none());
        assert!(parse_sha256_digest("sha256:xyz").is_none());
        assert!(parse_sha256_digest(&format!("sha256:{hex}00")).is_none());
    }

    #[test]
    fn checksum_list_lookup() {
        let sums = "bddd9df3271496d13947dc8f4443379b9b7fae6558c0a0f90ab3c07e071abe22  COYPU-Karto-0.1.2-portable.zip\n\
                    613f1a33c1bb48f19f302c524c65fb8611ae8893295eb28b156fffd9877d7f78  COYPU-Karto-0.1.2-win-x64.zip\n";
        assert_eq!(
            digest_from_sums(sums, "COYPU-Karto-0.1.2-win-x64.zip").as_deref(),
            Some("613f1a33c1bb48f19f302c524c65fb8611ae8893295eb28b156fffd9877d7f78")
        );
        assert!(digest_from_sums(sums, "other.zip").is_none());
    }

    #[test]
    fn only_release_downloads_of_the_same_repository_are_kept() {
        let r = ApiRelease {
            tag_name: "v1.3.0".into(),
            name: None,
            published_at: None,
            html_url: "https://github.com/o/r/releases/tag/v1.3.0".into(),
            body: None,
            draft: false,
            prerelease: false,
            assets: vec![
                ApiAsset { name: "a.zip".into(), size: 1, digest: None, browser_download_url: "https://github.com/o/r/releases/download/v1.3.0/a.zip".into() },
                ApiAsset { name: "../a.zip".into(), size: 1, digest: None, browser_download_url: "https://github.com/o/r/releases/download/v1.3.0/a.zip".into() },
                ApiAsset { name: "b.zip".into(), size: 1, digest: None, browser_download_url: "https://evil.example/b.zip".into() },
            ],
        };
        let rel = to_release(r, "o", "r").unwrap();
        assert_eq!(rel.version, "1.3.0");
        assert_eq!(rel.assets.len(), 1);
        assert_eq!(rel.name, "v1.3.0");
    }
}
