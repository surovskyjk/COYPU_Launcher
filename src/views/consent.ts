// First start (and whenever the notice changes): language, privacy, update checks and the workspace.
import { open } from '@tauri-apps/plugin-dialog';
import { api } from '../api';
import { LAUNCHER_ICON } from '../content/art';
import { clear, h, icon, toast } from '../dom';
import { dictFor, lang, LANGS, setLang, t, type Lang } from '../i18n';
import { errorText, store } from '../state';

export function showConsent(): Promise<void> {
  return new Promise((resolve) => {
    let autoCheck = false;
    let workspace: string | null = store.info.settings.workspaceDir;
    const dlg = h('dialog', { class: 'modal consent', 'aria-labelledby': 'consent-title' });
    dlg.addEventListener('cancel', (e) => e.preventDefault());

    const render = () => {
      const d = t();
      clear(dlg);
      const wsLabel = h('code', { class: 'path' }, workspace ?? store.info.paths.workspace);
      dlg.append(
        h('div', { class: 'consent-head' },
          h('img', { class: 'consent-mark', src: LAUNCHER_ICON, alt: '', width: 56, height: 56 }),
          h('h2', { id: 'consent-title' }, d.consent.title)),
        h('section', null,
          h('h3', null, d.consent.chooseLanguage),
          h('div', { class: 'lang-cards', role: 'group' },
            ...LANGS.map((l) => h('button', {
              type: 'button',
              class: `lang-card${l === lang() ? ' active' : ''}`,
              'aria-pressed': l === lang() ? 'true' : 'false',
              onclick: () => { setLang(l as Lang); render(); },
            }, h('strong', null, l.toUpperCase()), h('span', null, dictFor(l).langName))))),
        h('section', null,
          h('h3', null, icon('shield', 18), ' ', d.consent.privacyTitle),
          h('p', null, d.consent.privacy),
          h('details', { class: 'more' }, h('summary', null, d.consent.readMore),
            h('ul', null, ...d.about.privacy.map((x) => h('li', null, x)))),
          h('label', { class: 'check' },
            h('input', { type: 'checkbox', checked: autoCheck, onchange: (e: Event) => { autoCheck = (e.target as HTMLInputElement).checked; } }),
            h('span', null, h('span', null, d.consent.autoCheck), h('small', null, d.consent.autoCheckHelp)))),
        h('section', null,
          h('h3', null, icon('folder', 18), ' ', d.consent.workspaceTitle),
          h('p', null, d.consent.workspaceHelp),
          h('div', { class: 'path-row' }, wsLabel,
            h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
              const picked = await open({ directory: true, multiple: false, defaultPath: workspace ?? store.info.paths.workspace });
              if (typeof picked === 'string') { workspace = picked; wsLabel.textContent = picked; }
            } }, d.common.change))),
        h('div', { class: 'modal-actions' },
          h('button', { type: 'button', class: 'btn primary', autofocus: true, onclick: finish }, d.consent.start, icon('arrow', 16))),
      );
    };

    const finish = async () => {
      try {
        store.info = await api.saveSettings({
          ...store.info.settings,
          language: lang(),
          autoCheckUpdates: autoCheck,
          workspaceDir: workspace,
          consentVersion: store.info.consentVersion,
        });
        await api.ensureWorkspace();
        store.info = await api.appInfo();
      } catch (e) {
        toast(errorText(e), 'error');
        return;
      }
      dlg.close();
      dlg.remove();
      resolve();
    };

    render();
    document.body.append(dlg);
    dlg.showModal();
  });
}
