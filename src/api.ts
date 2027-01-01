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
  /** The colour the tool draws in on the map of the home screen */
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
  theme: 'auto' | 'light' | 'paper' | 'dark' | 'contrast';
  accent: 'blue' | 'teal' | 'violet' | 'graphite';
  series: 'calm' | 'colourful' | 'mono';
  authorName: string;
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
  /** Distance from the start in metres, 1/radius; right curves positive */
  curvature: [number, number][];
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

/** Which build of COYPU Builder the source checkout holds */
export type BuilderVersion = { state: 'known'; version: string; commit: string } | { state: 'unknown' } | { state: 'notSetUp' };
export interface RecentInBuilder { path: string; name: string; folder: string; usedAt: string | null; /** The file in a project of the launcher that this is */ container: { project: string; name: string; id: string } | null }

export interface Progress { tool: string; phase: 'download' | 'verify' | 'unpack' | 'done'; received: number; total: number }

// ------------------------------------------------------------------ projects

export type Stage = 'wip' | 'shared' | 'published';
export interface ProjectInfo { name: string; code: string; description: string; pattern: string }
export interface RecentProject { path: string; name: string; openedAt: string }
export interface SourcePick { container: string; version: string }
export interface SourceRef extends SourcePick { revision: string; sha256: string }
export interface SourceView extends SourcePick { name: string; revision: string; status: 'current' | 'newer' | 'upstream' | 'missing'; newer: string | null }

export interface Version {
  id: string;
  stage: Stage;
  state: Stage | 'archived';
  revision: string;
  suitability: string;
  sha256: string;
  bytes: number;
  path: string;
  note: string;
  time: string;
  by: string;
  person: string | null;
  accepted: string[];
  setAside: boolean;
  sources: SourceView[];
}

export interface HistoryEvent {
  id: string;
  time: string;
  author: string;
  kind: 'create' | 'configure' | 'register' | 'record' | 'describe' | 'rename' | 'move' | 'resolve';
  revision: string | null;
  to: Stage | null;
  person: string | null;
  accepted: string[];
  note: string;
}

export interface Container {
  id: string;
  name: string;
  fields: Record<string, string>;
  typeKey: string;
  originalName: string;
  title: string;
  description: string;
  author: string;
  heads: string[];
  conflict: HistoryEvent[];
  versions: Version[];
  history: HistoryEvent[];
  freshness: 'current' | 'newer' | 'upstream';
  locked: boolean;
}

export interface ProjectIssue { code: 'damaged' | 'newer' | 'incomplete' | 'duplicateName' | 'duplicateNumber'; /** Or the transmittal */ container: string | null; detail: string }

export interface ProjectView extends ProjectInfo {
  path: string;
  id: string;
  fields: { name: string; width: number | null }[];
  heads: string[];
  conflict: boolean;
  containers: Container[];
  transmittals: Transmittal[];
  issues: ProjectIssue[];
}

export interface Transmittal {
  id: string;
  number: string;
  time: string;
  by: string;
  to: string;
  purpose: string;
  note: string;
  items: { container: string; name: string; title: string; revision: string; newer: string | null }[];
  receipts: { time: string; by: string; person: string; date: string; note: string }[];
  locked: boolean;
}

export interface TransmittalRequest { items: SourcePick[]; to: string; purpose: string; note: string; zip: boolean; /** The words of the list for people */ labels: Record<string, string> }

export interface ReceivedFile {
  file: string;
  name: string;
  title: string;
  author: string;
  revision: string;
  state: string;
  suitability: string;
  status: 'ok' | 'changed' | 'missing' | 'unreadable' | 'refused';
  /** Only when it can be added to a project */
  path: string | null;
  knownAs: string | null;
}

export interface Received { number: string; project: string; code: string; issued: string; by: string; to: string; purpose: string; note: string; files: ReceivedFile[]; extra: string[]; extraMore: number }

export interface CoypubInfo { name: string; toolVersion: string; savedAt: string; revision: number; crs: string | null; linkedFiles: number }
export interface FileFacts { name: string; typeKey: string; bytes: number; sha256: string; knownAs: string | null; sources: SourceRef[]; coypub: CoypubInfo | null }
export interface WorkingFile { path: string; exists: boolean; /** Not known while COYPU Builder has it open */ changed: boolean | null; lock: { user: string; host: string; time: string; elsewhere: boolean } | null; coypub: CoypubInfo | null; sources: SourceRef[] }
export interface Registration { file: string; fields: Record<string, string>; title: string; description: string; author: string; note: string; sources: SourcePick[] }
export interface Recording { file: string | null; note: string; sources: SourcePick[] }
export interface Finding { code: string; error: boolean; detail: string }
export interface MoveRequest { to: Stage; suitability: string; person: string; note: string; accepted: string[] }
export interface Verification { files: number; problems: { container: string; name: string; revision: string; code: 'missing' | 'changed' | 'unreadable' }[] }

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
  launchTool: (id: string, file: string | null = null, readOnly = false) => invoke<void>('launch_tool', { id, file, readOnly }),
  runningTools: () => invoke<string[]>('running_tools'),
  builderVersion: () => invoke<BuilderVersion>('builder_version'),
  builderRecent: () => invoke<RecentInBuilder[]>('builder_recent'),
  ensureWorkspace: () => invoke<string>('ensure_workspace'),
  folders: () => invoke<FolderInfo[]>('folders'),
  scanWorkspace: () => invoke<WorkspaceFile[]>('scan_workspace'),
  previewFile: (path: string) => invoke<Preview>('preview_file', { path }),
  sendToKarto: (path: string) => invoke<string>('send_to_karto', { path }),
  projects: () => invoke<RecentProject[]>('projects'),
  projectOpen: (path: string) => invoke<ProjectView>('project_open', { path }),
  projectCreate: (parent: string, info: ProjectInfo) => invoke<ProjectView>('project_create', { parent, info }),
  projectForget: (path: string) => invoke<void>('project_forget', { path }),
  projectLoad: (path: string) => invoke<ProjectView>('project_load', { path }),
  projectVerify: (path: string) => invoke<Verification>('project_verify', { path }),
  projectConfigure: (path: string, heads: string[], info: ProjectInfo) => invoke<ProjectView>('project_configure', { path, heads, info }),
  projectInspectFile: (path: string, file: string, container: string | null) => invoke<FileFacts>('project_inspect_file', { path, file, container }),
  containerRegister: (path: string, registration: Registration) => invoke<ProjectView>('container_register', { path, registration }),
  containerRecord: (path: string, id: string, heads: string[], recording: Recording) => invoke<ProjectView>('container_record', { path, id, heads, recording }),
  containerDescribe: (path: string, id: string, heads: string[], d: { title: string; description: string; author: string }) =>
    invoke<ProjectView>('container_describe', { path, id, heads, ...d }),
  containerRename: (path: string, id: string, heads: string[], fields: Record<string, string>) => invoke<ProjectView>('container_rename', { path, id, heads, fields }),
  containerCheck: (path: string, id: string, to: Stage, person: string) => invoke<Finding[]>('container_check', { path, id, to, person }),
  containerMove: (path: string, id: string, heads: string[], request: MoveRequest) => invoke<ProjectView>('container_move', { path, id, heads, request }),
  containerResolve: (path: string, id: string, heads: string[], chosen: string) => invoke<ProjectView>('container_resolve', { path, id, heads, chosen }),
  containerWorking: (path: string, id: string) => invoke<WorkingFile>('container_working', { path, id }),
  /** The working file, or a recorded version for reading only */
  containerOpenInBuilder: (path: string, id: string, version: string | null = null) => invoke<void>('container_open_in_builder', { path, id, version }),
  containerReveal: (path: string, id: string, version: string | null) => invoke<void>('container_reveal', { path, id, version }),
  transmittalIssue: (path: string, request: TransmittalRequest) => invoke<ProjectView>('transmittal_issue', { path, request }),
  transmittalReceipt: (path: string, id: string, person: string, date: string, note: string) => invoke<ProjectView>('transmittal_receipt', { path, id, person, date, note }),
  transmittalReveal: (path: string, id: string) => invoke<void>('transmittal_reveal', { path, id }),
  transmittalInspect: (path: string, folder: string) => invoke<Received>('transmittal_inspect', { path, folder }),
  openFolder: (path: string) => invoke<void>('open_folder', { path }),
  revealFile: (path: string) => invoke<void>('reveal_file', { path }),
  openFile: (path: string) => invoke<void>('open_file', { path }),
  openUrl: (url: string) => invoke<void>('open_url', { url }),
  clearDownloads: () => invoke<number>('clear_downloads'),
  resetLauncher: (removeTools: boolean) => invoke<void>('reset_launcher', { removeTools }),
  onProgress: (cb: (p: Progress) => void): Promise<UnlistenFn> => listen<Progress>('install-progress', (e) => cb(e.payload)),
};
