// Application state shared by the views: what the Rust side reported, plus transient UI state.
import { api, isAppError, type AppInfo, type BuilderVersion, type CacheEntry, type InstalledVersion, type Progress, type Release, type Tool } from './api';
import { fmt, t } from './i18n';

export interface Store {
  info: AppInfo;
  releases: Record<string, CacheEntry>;
  running: Set<string>;
  progress: Map<string, Progress>;
  checking: boolean;
  /** Asked for by the user, and only good for the checkout it came from */
  builder: { checkout: string; version: BuilderVersion } | null;
  /** Builder is being asked now */
  asking: boolean;
}

export const store: Store = {
  info: null as unknown as AppInfo,
  releases: {},
  running: new Set(),
  progress: new Map(),
  checking: false,
  builder: null,
  asking: false,
};

const subscribers = new Set<() => void>();

export function subscribe(fn: () => void): () => void {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function notify() {
  for (const fn of subscribers) fn();
}

export async function refreshInfo() {
  store.info = await api.appInfo();
  notify();
}

export async function saveSettings(patch: Partial<AppInfo['settings']>) {
  store.info = await api.saveSettings({ ...store.info.settings, ...patch });
  notify();
}

export async function checkUpdates(): Promise<void> {
  if (store.checking) return;
  store.checking = true;
  notify();
  try {
    store.releases = await api.checkReleases();
  } finally {
    store.checking = false;
    notify();
  }
}

/** The version Builder gave for the checkout that is set now. */
export function builderVersion(): BuilderVersion | null {
  return store.builder && store.builder.checkout === store.info.settings.devCheckouts.builder ? store.builder.version : null;
}

/** Ask Builder for its version. This runs its program, so only a click does it. */
export async function askBuilderVersion(): Promise<void> {
  if (store.asking) return;
  store.asking = true;
  notify();
  try {
    const checkout = store.info.settings.devCheckouts.builder;
    store.builder = { checkout, version: await api.builderVersion() };
  } finally {
    store.asking = false;
    notify();
  }
}

/** The version of a tool on this computer: of the installed package, or what Builder said about its source code. */
export function versionHere(tool: Tool): string | null {
  const build = tool.id === 'builder' ? builderVersion() : null;
  return toolState(tool).installed?.version ?? (build?.state === 'known' ? build.version : null);
}

/** When the launcher last asked GitHub for releases. */
export function lastChecked(): string | null {
  const times = Object.values(store.releases).map((r) => r.checked_at).filter(Boolean) as string[];
  return times.sort().at(-1) ?? null;
}

export async function pollRunning() {
  const now = new Set(await api.runningTools());
  const changed = now.size !== store.running.size || [...now].some((id) => !store.running.has(id));
  store.running = now;
  if (changed) notify();
}

/** Compare dotted version numbers (`1.10.0` > `1.9.2`); pre-release suffixes sort before the release. */
export function compareVersions(a: string, b: string): number {
  const split = (v: string) => {
    const [main, pre] = v.replace(/^v/, '').split('-', 2);
    return { parts: main.split('.').map((x) => parseInt(x, 10) || 0), pre: pre ?? null };
  };
  const x = split(a), y = split(b);
  for (let i = 0; i < Math.max(x.parts.length, y.parts.length); i++) {
    const d = (x.parts[i] ?? 0) - (y.parts[i] ?? 0);
    if (d) return Math.sign(d);
  }
  if (x.pre === y.pre) return 0;
  if (x.pre === null) return 1;
  if (y.pre === null) return -1;
  return x.pre < y.pre ? -1 : 1;
}

export type StatusKey =
  | 'installed' | 'update' | 'notInstalled' | 'development' | 'devCheckout' | 'planned'
  | 'notPublic' | 'noRelease' | 'unchecked' | 'rateLimited' | 'failed';

export interface ToolState {
  key: StatusKey;
  installed: InstalledVersion | null;
  latest: Release | null;
  running: boolean;
  canLaunch: boolean;
  canInstall: boolean;
}

export function toolState(tool: Tool): ToolState {
  const install = store.info.manifest.tools[tool.id];
  const installed = install?.versions.find((v) => v.version === install.active) ?? null;
  const status = store.releases[tool.id]?.status ?? null;
  const latest = status?.state === 'available' ? status.release : null;
  const running = store.running.has(tool.id);
  const base = { installed, latest, running };
  if (tool.status === 'planned') return { ...base, key: 'planned', canLaunch: false, canInstall: false };
  if (installed) {
    const newer = latest && compareVersions(latest.version, installed.version) > 0;
    return { ...base, key: newer ? 'update' : 'installed', canLaunch: true, canInstall: !!newer };
  }
  if (tool.status === 'development') {
    const has = !!store.info.settings.devCheckouts[tool.id];
    return { ...base, key: has ? 'devCheckout' : 'development', canLaunch: has, canInstall: false };
  }
  const key: StatusKey = !status
    ? 'unchecked'
    : status.state === 'available'
      ? 'notInstalled'
      : status.state === 'notPublic'
        ? 'notPublic'
        : status.state === 'noRelease'
          ? 'noRelease'
          : status.state === 'rateLimited'
            ? 'rateLimited'
            : 'failed';
  return { ...base, key, canLaunch: false, canInstall: key === 'notInstalled' };
}

export function statusLabel(s: ToolState): string {
  const st = t().status;
  if (s.running) return st.running;
  if (s.key === 'update') return fmt(st.update, { v: s.latest?.version ?? '' });
  return st[s.key];
}

export function launcherUpdate(): Release | null {
  const status = store.releases.launcher?.status;
  if (status?.state !== 'available') return null;
  return compareVersions(status.release.version, store.info.version) > 0 ? status.release : null;
}

export function errorText(e: unknown): string {
  const errs = t().errors as Record<string, string>;
  if (isAppError(e)) {
    const template = errs[e.code] ?? errs.generic;
    return fmt(template, { d: e.detail || e.code });
  }
  return fmt(errs.generic, { d: String(e) });
}

export function reducedMotion(): boolean {
  const m = store.info?.settings.motion ?? 'auto';
  if (m === 'auto') return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return true;
}

export function tool(id: string): Tool | undefined {
  return store.info.catalog.tools.find((x) => x.id === id);
}

/** The tools in the order in which they hand data to each other, and the checks that stand beside the model. */
export function toolGroups(): { main: Tool[]; checks: Tool[] } {
  const checks = ['tdu', 'designer'].map(tool).filter((x) => x !== undefined);
  return { main: store.info.catalog.tools.filter((x) => !checks.includes(x)).sort((a, b) => a.stage - b.stage), checks };
}

/** Join a workspace-relative folder (`Karto/Data/CZ`) to the workspace path with the platform separator. */
export function workspacePath(rel = ''): string {
  const ws = store.info.paths.workspace;
  const sep = store.info.platform === 'windows' ? '\\' : '/';
  return rel ? [ws.replace(/[\\/]+$/, ''), ...rel.split('/')].join(sep) : ws;
}

export const REPO_URL = (owner: string, repo: string) => `https://github.com/${owner}/${repo}`;

export function manualUrl(toolId: string, lang: 'cs' | 'en' | 'de', file = 'index.md'): string | null {
  const tl = tool(toolId);
  if (!tl?.owner || !tl.repo) return null;
  const l = lang === 'cs' ? 'cs' : 'en';
  return `${REPO_URL(tl.owner, tl.repo)}/blob/${tl.branch ?? 'main'}/docs/manual/${l}/${file}`;
}

export async function openUrl(url: string, onError: (msg: string) => void) {
  try {
    await api.openUrl(url);
  } catch (e) {
    onError(errorText(e));
  }
}
