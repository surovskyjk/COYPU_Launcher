// Typed access to the CDE commands on the Rust side. Projects are named by the handle the launcher's
// project list gave them; paths only come from the system file dialogs and are checked on the Rust side.
import { invoke } from '@tauri-apps/api/core';

export type State = 'wip' | 'shared' | 'published' | 'archived';
export const STATES: State[] = ['wip', 'shared', 'published', 'archived'];

/** Plain text, or text per language (`en`, `cs`, `de`). */
export type Text = string | Record<string, string>;

export interface Code { code: string; label?: Text }
export interface Suitability { code: string; label?: Text; state: State }
export type FieldKind = 'list' | 'pattern' | 'free';

export interface NamingField {
  key: string;
  label: Text;
  kind?: FieldKind;
  values?: Code[];
  pattern?: string;
  minLen?: number;
  maxLen?: number;
  optional?: boolean;
  default?: string;
  help?: Text;
}

export interface Naming { delimiter: string; fields: NamingField[] }
export interface DeliverableTemplate { title: Text; fields?: Record<string, string>; milestone?: string }
export interface BcfLists { topicTypes: string[]; topicStatuses: string[]; priorities?: string[]; labels?: string[]; stages?: string[] }

export interface Preset {
  schema: number;
  id: string;
  name: Text;
  description?: Text;
  basis?: Text;
  naming: Naming;
  suitability: Suitability[];
  revisions: { wip: string; shared: string; published: string };
  stateFolders: { wip: string; shared: string; published: string; archived: string };
  folders?: string[];
  deliverables?: DeliverableTemplate[];
  bcf: BcfLists;
}

export interface PresetEntry { builtin: boolean; preset: Preset }

export interface Project {
  schema: number;
  id: string;
  code: string;
  name: string;
  description: string;
  createdAt: string;
  createdBy: string;
  preset: Preset;
}

export interface Transition {
  at: string;
  by: string;
  from: State;
  to: State;
  revision: string;
  suitability: string;
  file: string;
  sha256: string;
  note: string;
}

export interface Deliverable {
  id: string;
  fields: Record<string, string>;
  title: string;
  description: string;
  milestone: string;
  due: string;
  responsible: string;
  state: State;
  suitability: string;
  revision: string;
  done: boolean;
  file: string | null;
  history: Transition[];
  createdAt: string;
  modifiedAt: string;
}

export interface IssueComment { guid: string; date: string; author: string; text: string; viewpoint: string | null; modifiedDate: string | null; modifiedAuthor: string | null }
export interface ViewpointRef { guid: string; viewpoint: string | null; snapshot: string | null; index: number | null }
export interface DocumentRef { guid: string; url: string | null; documentGuid: string | null; description: string | null }

export interface Issue {
  guid: string;
  serverAssignedId: string | null;
  topicType: string;
  topicStatus: string;
  title: string;
  priority: string | null;
  labels: string[];
  creationDate: string;
  creationAuthor: string;
  modifiedDate: string | null;
  modifiedAuthor: string | null;
  dueDate: string | null;
  assignedTo: string | null;
  stage: string | null;
  description: string | null;
  referenceLinks: string[];
  documentReferences: DocumentRef[];
  relatedTopics: string[];
  comments: IssueComment[];
  viewpoints: ViewpointRef[];
  headerFiles: { filename: string | null; date: string | null; reference: string | null }[];
}

export interface StoredDocument { guid: string; filename: string; description: string | null }

export interface ProjectEntry { id: string; path: string; code: string; name: string; openedAt: string; available: boolean }

export interface ProjectData {
  handle: string;
  root: string;
  project: Project;
  deliverables: Deliverable[];
  issues: Issue[];
  documents: StoredDocument[];
}

export interface NewProject {
  path: string;
  code: string;
  name: string;
  description: string;
  presetId: string;
  createFolders: boolean;
  addDeliverables: boolean;
  lang: string;
}

export interface DeliverableInput {
  id: string | null;
  fields: Record<string, string>;
  title: string;
  description: string;
  milestone: string;
  due: string;
  responsible: string;
  done: boolean;
  file: string | null;
}

export interface IssueInput {
  guid: string | null;
  title: string;
  topicType: string;
  topicStatus: string;
  priority: string;
  labels: string[];
  dueDate: string;
  assignedTo: string;
  stage: string;
  description: string;
  referenceLinks: string[];
  relatedTopics: string[];
}

export interface FolderInfo { path: string; exists: boolean; files: number; state: State | null }
export interface LogEntry { seq: number; at: string; by: string; action: string; target: string; detail: string; prev: string; hash: string }
export interface Integrity { log: { entries: number; intact: boolean; brokenAt: number | null }; files: number; problems: { deliverable: string; file: string; problem: 'missing' | 'changed' | 'unsafe' }[] }
export interface BcfImportReport { version: string; added: number; updated: number; unchanged: number; comments: number; viewpoints: number; documents: number; skipped: string[] }
export interface BcfExportReport { topics: number; viewpoints: number; documents: number }
export interface CsvReport { added: number; updated: number; unchanged: number; problems: { line: number; code: string; detail: string }[] }

export const cde = {
  presets: () => invoke<PresetEntry[]>('cde_presets'),
  presetSave: (preset: Preset) => invoke<PresetEntry[]>('cde_preset_save', { preset }),
  presetDelete: (id: string) => invoke<PresetEntry[]>('cde_preset_delete', { id }),
  presetRead: (path: string) => invoke<Preset>('cde_preset_read', { path }),
  presetWrite: (preset: Preset, path: string) => invoke<void>('cde_preset_write', { preset, path }),
  captureFolders: (path: string) => invoke<string[]>('cde_capture_folders', { path }),
  projects: () => invoke<ProjectEntry[]>('cde_projects'),
  create: (input: NewProject) => invoke<ProjectData>('cde_project_create', { input }),
  open: (path: string) => invoke<ProjectData>('cde_project_open', { path }),
  load: (handle: string) => invoke<ProjectData>('cde_project_load', { handle }),
  forget: (handle: string) => invoke<ProjectEntry[]>('cde_project_forget', { handle }),
  update: (handle: string, update: { name: string; description: string; preset: Preset }) => invoke<Project>('cde_project_update', { handle, update }),
  folders: (handle: string) => invoke<FolderInfo[]>('cde_folders', { handle }),
  createFolders: (handle: string) => invoke<string[]>('cde_create_folders', { handle }),
  openFolder: (handle: string, rel: string | null = null) => invoke<void>('cde_open_folder', { handle, rel }),
  reveal: (handle: string, rel: string) => invoke<void>('cde_reveal', { handle, rel }),
  relative: (handle: string, path: string) => invoke<string>('cde_relative', { handle, path }),
  saveDeliverable: (handle: string, input: DeliverableInput) => invoke<Deliverable>('cde_deliverable_save', { handle, input }),
  deleteDeliverable: (handle: string, id: string) => invoke<void>('cde_deliverable_delete', { handle, id }),
  transition: (handle: string, input: { id: string; to: State; suitability: string; revision: string; note: string }) => invoke<Deliverable>('cde_transition', { handle, input }),
  verify: (handle: string) => invoke<Integrity>('cde_verify', { handle }),
  log: (handle: string, count = 500) => invoke<LogEntry[]>('cde_log', { handle, count }),
  saveIssue: (handle: string, input: IssueInput) => invoke<Issue>('cde_issue_save', { handle, input }),
  deleteIssue: (handle: string, guid: string) => invoke<void>('cde_issue_delete', { handle, guid }),
  comment: (handle: string, guid: string, text: string, comment: string | null = null, viewpoint: string | null = null) =>
    invoke<Issue>('cde_issue_comment', { handle, guid, comment, text, viewpoint }),
  addSnapshot: (handle: string, guid: string, path: string) => invoke<Issue>('cde_issue_add_snapshot', { handle, guid, path }),
  removeViewpoint: (handle: string, guid: string, viewpoint: string) => invoke<Issue>('cde_issue_remove_viewpoint', { handle, guid, viewpoint }),
  snapshot: (handle: string, guid: string, viewpoint: string) => invoke<ArrayBuffer>('cde_issue_snapshot', { handle, guid, viewpoint }),
  bcfExport: (handle: string, path: string, guids: string[] | null) => invoke<BcfExportReport>('cde_bcf_export', { handle, path, guids }),
  bcfImport: (handle: string, path: string) => invoke<BcfImportReport>('cde_bcf_import', { handle, path }),
  csvExport: (handle: string, path: string) => invoke<number>('cde_csv_export', { handle, path }),
  csvImport: (handle: string, path: string) => invoke<CsvReport>('cde_csv_import', { handle, path }),
};
