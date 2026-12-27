// Typed access to the Rust side. The web view has no file system, shell or network access of its own:
// everything goes through these commands.
import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';

export type ToolStatus = 'released' | 'development' | 'planned';

export interface Tool {
  id: string;
  name: string;
  group: 'chain' | 'companion';
  stage: number;
  trainCategory: string;
  accent: string;
  status: ToolStatus;
  owner?: string | null;
  repo?: string | null;
  branch?: string | null;
  asset?: { kind: 'exe' | 'zip'; exact?: string | null; prefix?: string | null; suffix?: string | null } | null;
  launch?: { candidates: string[]; search: string; console: boolean; args: string[] } | null;
  /** Files the tool keeps in its installation folder; an update takes them over */
  carryOver: string[];
  workspaceDirs: string[];
  produces: string[];
  consumes: string[];
  manual: boolean;
}

export interface Catalog {
  schema: number;
  launcher: { owner: string; repo: string };
  tools: Tool[];
}

export interface Settings {
  language: '' | 'cs' | 'en' | 'de';
  workspaceDir: string | null;
  toolsDir: string | null;
  autoCheckUpdates: boolean;
  keepPreviousVersion: boolean;
  motion: 'auto' | 'reduced' | 'off';
  consentVersion: number;
  guideProgress: Record<string, string[]>;
  devCheckouts: Record<string, string>;
}

export interface InstalledVersion {
  version: string;
  path: string;
  installedAt: string;
  asset: string;
  sha256: string;
  verified: boolean;
}

export interface ToolInstall {
  active: string | null;
  versions: InstalledVersion[];
}

export interface Paths {
  configDir: string;
  dataDir: string;
  workspace: string;
  tools: string;
  downloads: string;
}

export interface AppInfo {
  version: string;
  platform: string;
  consentVersion: number;
  catalog: Catalog;
  settings: Settings;
  paths: Paths;
  manifest: { tools: Record<string, ToolInstall> };
}

export interface Asset { name: string; size: number; digest: string | null; downloadUrl: string }
export interface Release { tag: string; version: string; name: string; publishedAt: string | null; htmlUrl: string; notes: string; assets: Asset[] }

export type ReleaseStatus =
  | { state: 'available'; release: Release }
  | { state: 'notPublic' }
  | { state: 'noRelease' }
  | { state: 'rateLimited'; resetEpoch: number | null }
  | { state: 'failed'; code: string; detail: string };

export interface CacheEntry { etag: string | null; status: ReleaseStatus | null; checked_at: string | null }

export interface FolderInfo {
  id: string;
  group: 'workspace' | 'launcher' | 'install' | 'toolData';
  tool: string | null;
  path: string;
  exists: boolean;
  bytes: number;
  files: number;
  cleanable: boolean;
}

export interface WorkspaceFile { name: string; path: string; folder: string; typeKey: string; bytes: number; modified: string | null }

export interface FileInfo { name: string; path: string; bytes: number; modified: string | null }
export interface AlignmentPreview {
  name: string;
  length: number | null;
  staStart: number | null;
  counts: { lines: number; spirals: number; curves: number };
  minRadius: number | null;
  plan: [number, number, number][];
  profile: [number, number][];
  profileName: string | null;
}
export interface StopPreview { name: string; km: number | null; lat: number | null; lon: number | null }
export interface LinePreview { number: string | null; name: string | null; category: string | null; lengthKm: number | null; latLon: [number, number][]; stops: StopPreview[] }

export type Preview =
  | { kind: 'landXml'; info: FileInfo; application: string | null; coordinateSystem: string | null; linearUnit: string | null; alignments: AlignmentPreview[] }
  | { kind: 'coypuProject'; info: FileInfo; application: string | null; formatVersion: number | null; savedAt: string | null; metadata: [string, string][]; line: LinePreview | null; hasKartoDataset: boolean }
  | { kind: 'feederProject'; info: FileInfo; version: string | null; appVersion: string | null; projectName: string | null; workEpsg: string | null; step: number | null; reference: [number, number][]; tangentPolygon: [number, number][]; pis: { x: number; y: number; radius: number }[] }
  | { kind: 'table'; info: FileInfo; delimiter: string; headers: string[]; rows: string[][]; totalRows: number }
  | { kind: 'json'; info: FileInfo; summary: [string, string][]; text: string; truncated: boolean }
  | { kind: 'image'; info: FileInfo; mime: string; dataBase64: string }
  | { kind: 'text'; info: FileInfo; text: string; truncated: boolean }
  | { kind: 'other'; info: FileInfo; typeKey: string };

export interface FileCheck { assetName: string; version: string | null; sha256: string; verdict: 'verified' | 'mismatch' | 'unknown' }

export interface Progress { tool: string; phase: 'download' | 'verify' | 'unpack' | 'done'; received: number; total: number }

export interface AppError { code: string; detail: string }

export function isAppError(e: unknown): e is AppError {
  return typeof e === 'object' && e !== null && 'code' in e && typeof (e as AppError).code === 'string';
}

export const api = {
  appInfo: () => invoke<AppInfo>('app_info'),
  saveSettings: (settings: Settings) => invoke<AppInfo>('save_settings', { settings }),
  cachedReleases: () => invoke<Record<string, CacheEntry>>('cached_releases'),
  checkReleases: () => invoke<Record<string, CacheEntry>>('check_releases'),
  installTool: (id: string) => invoke<ToolInstall>('install_tool', { id }),
  checkPackageFile: (id: string, path: string) => invoke<FileCheck>('check_package_file', { id, path }),
  installFromFile: (id: string, path: string, version: string | null, allowUnverified: boolean) =>
    invoke<ToolInstall>('install_from_file', { id, path, version, allowUnverified }),
  uninstallTool: (id: string) => invoke<void>('uninstall_tool', { id }),
  activateVersion: (id: string, version: string) => invoke<ToolInstall>('activate_version', { id, version }),
  launchTool: (id: string, file: string | null = null) => invoke<void>('launch_tool', { id, file }),
  runningTools: () => invoke<string[]>('running_tools'),
  ensureWorkspace: () => invoke<string>('ensure_workspace'),
  folders: () => invoke<FolderInfo[]>('folders'),
  scanWorkspace: () => invoke<WorkspaceFile[]>('scan_workspace'),
  previewFile: (path: string) => invoke<Preview>('preview_file', { path }),
  sendToKarto: (path: string) => invoke<string>('send_to_karto', { path }),
  openFolder: (path: string) => invoke<void>('open_folder', { path }),
  revealFile: (path: string) => invoke<void>('reveal_file', { path }),
  openFile: (path: string) => invoke<void>('open_file', { path }),
  openUrl: (url: string) => invoke<void>('open_url', { url }),
  clearDownloads: () => invoke<number>('clear_downloads'),
  resetLauncher: (removeTools: boolean) => invoke<void>('reset_launcher', { removeTools }),
  onProgress: (cb: (p: Progress) => void): Promise<UnlistenFn> => listen<Progress>('install-progress', (e) => cb(e.payload)),
};
