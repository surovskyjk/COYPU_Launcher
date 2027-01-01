// Guides: step-by-step walks through the COYPU chain, with progress kept in the launcher settings.
import { api } from '../api';
import { guides } from '../content/guides';
import type { Guide, GuideAction } from '../content/types';
import { clear, h, md, redraw } from '../dom';
import { czechOf, fmt, lang, loc, plural, t } from '../i18n';
import { icon } from '../icons';
import { fail, say } from '../messages';
import { errorText, manualUrl, openUrl, saveSettings, store, tool, toolState, workspacePath } from '../state';
import { navigate, type View } from './view';

const done = (g: Guide) => new Set(store.info.settings.guideProgress[g.id] ?? []);

export function guidesView(params: string[]): View {
  const guide = guides.find((g) => g.id === params[0]);
  return guide ? guideDetail(guide) : guideList();
}

function progressBar(g: Guide): HTMLElement {
  const n = g.steps.length;
  const k = g.steps.filter((s) => done(g).has(s.id)).length;
  return h('div', { class: 'guide-progress' },
    h('small', null, plural(t().guides.progress, n, { d: k, z: czechOf(n) })),
    k === 0 ? null : h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(n), 'aria-valuenow': String(k) },
      h('span', { style: `width:${(k / n) * 100}%` })));
}

const toolNames = (g: Guide) => g.tools.map((id) => tool(id)?.name).filter(Boolean).join(', ');

function guideList(): View {
  const d = t();
  const list = h('div');
  const render = () => {
    clear(list);
    list.append(...guides.map((g) => h('a', { class: 'entry', href: `#/guides/${g.id}` },
      h('div', null, h('h3', null, loc(g.title)), h('p', null, loc(g.summary))),
      h('small', null, toolNames(g)),
      progressBar(g))));
  };
  render();
  return {
    el: h('div', { class: 'view guides' }, h('header', { class: 'view-head' }, h('div', null, h('h1', null, d.guides.title), h('p', { class: 'lead' }, d.guides.lead))), list),
    update: () => redraw(list, render),
  };
}

function guideDetail(g: Guide): View {
  const d = t();
  const err = (e: unknown) => fail(errorText(e));
  const steps = h('ol', { class: 'steps' });
  const prog = h('div');

  async function toggle(stepId: string, value: boolean) {
    const set = done(g);
    if (value) set.add(stepId);
    else set.delete(stepId);
    const ordered = g.steps.map((s) => s.id).filter((id) => set.has(id));
    try {
      await saveSettings({ guideProgress: { ...store.info.settings.guideProgress, [g.id]: ordered } });
    } catch (e) {
      err(e);
    }
  }

  async function reset() {
    const rest = { ...store.info.settings.guideProgress };
    delete rest[g.id];
    try {
      await saveSettings({ guideProgress: rest });
    } catch (e) {
      err(e);
    }
  }

  const actionButton = (a: GuideAction, main: boolean): HTMLElement | null => {
    switch (a.kind) {
      case 'install': {
        const tl = tool(a.tool);
        return tl ? h('a', { class: 'btn small', href: '#/tools' }, icon('import', 14), fmt(d.guides.actionInstall, { name: tl.name })) : null;
      }
      case 'launch': {
        const tl = tool(a.tool);
        if (!tl) return null;
        const s = toolState(tl);
        return h('button', {
          class: `btn small${main ? ' primary' : ''}`, type: 'button',
          onclick: () => (s.canLaunch ? api.launchTool(tl.id).then(() => say(fmt(d.tools.launched, { name: tl.name }))).catch(err) : navigate('tools')),
        }, icon('play', 14), fmt(d.guides.actionLaunch, { name: tl.name }));
      }
      case 'folder':
        return h('button', {
          class: 'btn small', type: 'button',
          onclick: async () => {
            try {
              await api.ensureWorkspace();
              await api.openFolder(workspacePath(a.folder));
            } catch (e) {
              err(e);
            }
          },
        }, icon('open', 14), fmt(d.guides.actionFolder, { folder: a.folder }));
      case 'manual': {
        const url = manualUrl(a.ref.tool, lang(), a.ref.file);
        return url ? h('button', { class: 'btn small', type: 'button', onclick: () => openUrl(url, (m) => fail(m)) }, icon('guide', 14), fmt(d.guides.actionManual, { chapter: loc(a.ref.label) })) : null;
      }
      case 'files':
        return h('a', { class: 'btn small', href: '#/files' }, icon('file', 14), d.guides.actionFiles);
      case 'tools':
        return h('a', { class: 'btn small', href: '#/tools' }, icon('tools', 14), d.guides.actionTools);
      case 'settings':
        return h('a', { class: 'btn small', href: '#/settings' }, icon('settings', 14), d.guides.actionSettings);
    }
  };

  const render = () => {
    const finished = done(g);
    clear(prog);
    prog.append(progressBar(g));
    // The first step that is not done is the one to do now; only its program has the filled button
    const now = g.steps.find((s) => !finished.has(s.id));
    clear(steps);
    g.steps.forEach((s, i) => {
      const isDone = finished.has(s.id);
      const cb = h('input', { type: 'checkbox', checked: isDone, 'aria-label': `${d.guides.stepDone}: ${loc(s.title)}`, onchange: (e: Event) => toggle(s.id, (e.target as HTMLInputElement).checked) });
      const launch = s === now ? s.actions.find((a) => a.kind === 'launch') : null;
      steps.append(h('li', { class: `step${isDone ? ' is-done' : ''}`, id: `step-${s.id}`, 'aria-current': s === now ? 'step' : null },
        icon(isDone ? 'done' : 'waiting', 16),
        h('div', { class: 'step-head' }, h('h3', null, `${i + 1}. ${loc(s.title)}`), h('label', { class: 'check small' }, cb, h('span', null, d.guides.stepDone))),
        h('div', { class: 'step-body' },
          md(loc(s.body)),
          s.actions.length ? h('div', { class: 'actions' }, ...s.actions.map((a) => actionButton(a, a === launch))) : null)));
    });
  };
  render();

  return {
    el: h('div', { class: 'view guide' },
      h('header', { class: 'view-head' },
        h('div', null, h('a', { class: 'back', href: '#/guides' }, '← ', d.guides.title), h('h1', null, loc(g.title)), h('p', { class: 'lead' }, loc(g.summary))),
        h('div', { class: 'head-actions' }, prog, h('button', { class: 'btn', type: 'button', onclick: reset }, icon('refresh'), d.guides.reset))),
      steps),
    update: () => redraw(steps, render),
  };
}
