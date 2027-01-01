// Settings: language, look, updates, the Builder checkout, and removing the launcher's data.
import { open } from '@tauri-apps/plugin-dialog';
import { api, type Settings } from '../api';
import { h, modal } from '../dom';
import { dictFor, LANGS, setLang, t, type Lang } from '../i18n';
import { icon } from '../icons';
import { fail, say } from '../messages';
import { errorText, saveSettings, store } from '../state';
import type { View } from './view';

export function settingsView(): View {
  const d = t();
  const s = store.info.settings;
  const err = (e: unknown) => fail(errorText(e));
  const save = (patch: Partial<Settings>) => saveSettings(patch).then(() => say(d.settings.saved)).catch(err);

  const choice = <T extends string>(label: string, name: string, value: T, options: [T, string][], onPick: (v: T) => void, sample?: HTMLElement) => [
    h('span', { id: `set-${name}` }, label),
    h('div', { class: 'radios', role: 'radiogroup', 'aria-labelledby': `set-${name}` }, ...options.map(([v, text]) =>
      h('label', { class: 'radio' },
        h('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => onPick(v) }), h('span', null, text))), sample ?? null),
  ];

  const check = (label: string, help: string | null, checked: boolean, onChange: (v: boolean) => void) =>
    h('label', { class: 'check' },
      h('input', { type: 'checkbox', checked, onchange: (e: Event) => onChange((e.target as HTMLInputElement).checked) }),
      h('span', null, h('span', null, label), help ? h('small', null, help) : null));

  const checkout = s.devCheckouts.builder ?? null;

  async function reset() {
    let removeTools = false;
    const answer = await modal({
      title: d.settings.resetTitle,
      body: [
        h('p', null, d.settings.resetConfirm),
        check(d.settings.resetAlsoTools, d.settings.resetAlsoToolsHelp, false, (v) => { removeTools = v; }),
      ],
      buttons: [{ value: 'yes', label: d.settings.resetButton.replace('…', ''), kind: 'loss' }, { value: 'no', label: d.common.keep }],
    });
    if (answer !== 'yes') return;
    try {
      await api.resetLauncher(removeTools);
      location.hash = '#/home';
      location.reload();
    } catch (e) {
      err(e);
    }
  }

  const el = h('div', { class: 'view settings' },
    h('header', { class: 'view-head' }, h('div', null, h('h1', null, d.settings.title))),
    h('section', { class: 'card' },
      h('h2', null, d.settings.look),
      h('div', { class: 'look' },
        ...choice(d.settings.language, 'lang', (s.language || 'en') as Lang, LANGS.map((l) => [l, dictFor(l).langName] as [Lang, string]), (l) => {
          setLang(l);
          save({ language: l });
        }),
        ...choice(d.settings.theme, 'theme', s.theme, [['auto', d.settings.themeAuto], ['light', d.settings.themeLight], ['paper', d.settings.themePaper], ['dark', d.settings.themeDark], ['contrast', d.settings.themeContrast]], (v) => save({ theme: v })),
        ...choice(d.settings.accent, 'accent', s.accent, [['blue', d.settings.accents.blue], ['teal', d.settings.accents.teal], ['violet', d.settings.accents.violet], ['graphite', d.settings.accents.graphite]], (v) => save({ accent: v })),
        ...choice(d.settings.series, 'series', s.series, [['calm', d.settings.seriesCalm], ['colourful', d.settings.seriesColourful], ['mono', d.settings.seriesMono]], (v) => save({ series: v }),
          // the three lines of an alignment as the preview of a file draws them
          h('span', { class: 'legend', 'aria-hidden': 'true' }, h('i', { class: 'straight' }), h('i', { class: 'transition' }), h('i', { class: 'curve' }))),
        ...choice(d.settings.motion, 'motion', s.motion, [['auto', d.settings.motionAuto], ['reduced', d.settings.motionReduced], ['off', d.settings.motionOff]], (v) => save({ motion: v })))),
    h('section', { class: 'card' },
      h('h2', null, d.settings.updates),
      check(d.settings.autoCheck, d.settings.autoCheckHelp, s.autoCheckUpdates, (v) => save({ autoCheckUpdates: v })),
      check(d.settings.keepPrevious, null, s.keepPreviousVersion, (v) => save({ keepPreviousVersion: v }))),
    h('section', { class: 'card' },
      h('h2', null, d.settings.builder),
      h('p', { class: 'muted' }, d.settings.builderHelp),
      h('div', { class: 'path-row' },
        h('code', { class: 'path' }, checkout ?? d.settings.notSet),
        h('button', { class: 'btn', type: 'button', onclick: async () => {
          const dir = await open({ directory: true, multiple: false });
          if (typeof dir === 'string') save({ devCheckouts: { ...store.info.settings.devCheckouts, builder: dir } });
        } }, icon('code', 16), d.common.change),
        checkout ? h('button', { class: 'btn', type: 'button', onclick: () => {
          const rest = { ...store.info.settings.devCheckouts };
          delete rest.builder;
          save({ devCheckouts: rest });
        } }, d.tools.devCheckoutClear) : null)),
    h('section', { class: 'card' },
      h('h2', null, d.settings.privacy),
      h('a', { class: 'btn', href: '#/about' }, icon('verify', 16), d.settings.privacyOpen)),
    h('section', { class: 'card' },
      h('h2', null, d.settings.resetTitle),
      h('p', { class: 'muted' }, d.settings.resetHelp),
      h('button', { class: 'btn', type: 'button', onclick: reset }, icon('delete', 16), d.settings.resetButton)),
  );

  return { el };
}
