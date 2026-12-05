// Shapes of the bundled Academy and guide content. Texts are Markdown, written by the project
// (trusted, bundled at build time); nothing here is loaded from the internet.
export type Lang = 'cs' | 'en' | 'de';
export type L10n = Record<Lang, string>;

export interface Source {
  label: L10n;
  /** https only, and the host must be on the launcher's allowlist (src-tauri/src/launch.rs) */
  url: string;
}

export interface Article {
  id: string;
  minutes: number;
  /** CSS colour used for the card accent */
  accent: string;
  title: L10n;
  summary: L10n;
  /** Markdown */
  body: L10n;
  sources: Source[];
}

export interface GlossaryEntry {
  cs: string;
  en: string;
  de: string;
  /** Optional one-line explanation */
  note?: L10n;
}

/** A manual chapter: docs/manual/<en|cs>/<file> in the tool's repository. German readers get English. */
export interface ManualRef {
  tool: string;
  file: string;
  label: L10n;
}

export type GuideAction =
  | { kind: 'install'; tool: string }
  | { kind: 'launch'; tool: string }
  | { kind: 'folder'; folder: string }
  | { kind: 'manual'; ref: ManualRef }
  | { kind: 'files' }
  | { kind: 'tools' }
  | { kind: 'settings' };

export interface GuideStep {
  id: string;
  title: L10n;
  /** Markdown */
  body: L10n;
  actions: GuideAction[];
}

export interface Guide {
  id: string;
  title: L10n;
  summary: L10n;
  /** Tool ids this guide uses, in order */
  tools: string[];
  steps: GuideStep[];
}
