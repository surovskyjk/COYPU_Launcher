// Guides: step-by-step walks through the COYPU chain, with progress kept in the launcher settings.
import { api } from '../api';
import { guides } from '../content/guides';
import type { Guide, GuideAction } from '../content/types';
import { clear, h, icon, md, toast } from '../dom';
import { fmt, lang, loc, plural, t } from '../i18n';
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
    h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(n), 'aria-valuenow': String(k) },
      h('span', { style: `width:${n ? (k / n) * 100 : 0}%` })),
    h('small', null, plural(t().guides.progress, n, { d: k })));
}

function toolChips(g: Guide): HTMLElement {
  return h('div', { class: 'tool-chips' }, ...g.tools.map((id) => {
    const tl = tool(id);
    return tl ? h('span', { class: 'tool-chip', style: `--accent:${tl.accent}` }, h('span', { class: 'cat' }, tl.trainCategory), tl.name) : null;
  }));
}

function guideList(): View {
  const d = t();
  const grid = h('div', { class: 'guide-grid' });
  const render = () => {
    clear(grid);
    guides.forEach((g, i) => grid.append(h('a', { class: 'guide-card', href: `#/guides/${g.id}` },
      h('span', { class: 'guide-no' }, String(i + 1).padStart(2, '0')),
      h('h3', null, loc(g.title)),
      h('p', null, loc(g.summary)),
      toolChips(g),
      progressBar(g))));
  };
  render();
  return {
    el: h('div', { class: 'view guides' }, h('header', { class: 'view-head' }, h('div', null, h('h1', null, d.guides.title), h('p', { class: 'lead' }, d.guides.lead))), grid),
    update: render,
  };
}

function guideDetail(g: Guide): View {
  const d = t();
  const err = (e: unknown) => toast(errorText(e), 'error');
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

  const actionButton = (a: GuideAction): HTMLElement | null => {
    switch (a.kind) {
      case 'install': {
        const tl = tool(a.tool);
        return tl ? h('a', { class: 'btn small', href: '#/tools', style: `--accent:${tl.accent}` }, icon('download', 14), fmt(d.guides.actionInstall, { name: tl.name })) : null;
      }
      case 'launch': {
        const tl = tool(a.tool);
        if (!tl) return null;
        const s = toolState(tl);
        return h('button', {
          class: 'btn small primary', type: 'button', style: `--accent:${tl.accent}`,
          onclick: () => (s.canLaunch ? api.launchTool(tl.id).then(() => toast(fmt(d.tools.launched, { name: tl.name }), 'ok')).catch(err) : navigate('tools')),
        }, icon('play', 14), fmt(d.guides.actionLaunch, { name: tl.name }));
      }
      case 'folder':
        return h('button', {
          class: 'btn small ghost', type: 'button',
          onclick: async () => {
            try {
              await api.ensureWorkspace();
              await api.openFolder(workspacePath(a.folder));
            } catch (e) {
              err(e);
            }
          },
        }, icon('folder', 14), fmt(d.guides.actionFolder, { folder: a.folder }));
      case 'manual': {
        const url = manualUrl(a.ref.tool, lang(), a.ref.file);
        return url ? h('button', { class: 'btn small ghost', type: 'button', onclick: () => openUrl(url, (m) => toast(m, 'error')) }, icon('book', 14), fmt(d.guides.actionManual, { chapter: loc(a.ref.label) })) : null;
      }
      case 'files':
        return h('a', { class: 'btn small ghost', href: '#/files' }, icon('files', 14), d.guides.actionFiles);
      case 'tools':
        return h('a', { class: 'btn small ghost', href: '#/tools' }, icon('tools', 14), d.guides.actionTools);
      case 'settings':
        return h('a', { class: 'btn small ghost', href: '#/settings' }, icon('settings', 14), d.guides.actionSettings);
    }
  };

  const render = () => {
    const finished = done(g);
    clear(prog);
    prog.append(progressBar(g));
    clear(steps);
    g.steps.forEach((s, i) => {
      const isDone = finished.has(s.id);
      const cb = h('input', { type: 'checkbox', checked: isDone, 'aria-label': `${d.guides.stepDone}: ${loc(s.title)}`, onchange: (e: Event) => toggle(s.id, (e.target as HTMLInputElement).checked) });
      steps.append(h('li', { class: `step${isDone ? ' done' : ''}`, id: `step-${s.id}` },
        h('div', { class: 'step-rail' }, h('span', { class: 'step-no' }, isDone ? icon('check', 16) : String(i + 1))),
        h('div', { class: 'step-body' },
          h('div', { class: 'step-head' }, h('h3', null, loc(s.title)), h('label', { class: 'check small' }, cb, h('span', null, d.guides.stepDone))),
          md(loc(s.body)),
          s.actions.length ? h('div', { class: 'actions' }, ...s.actions.map(actionButton)) : null)));
    });
  };
  render();

  return {
    el: h('div', { class: 'view guide' },
      h('a', { class: 'back', href: '#/guides' }, '← ', d.guides.title),
      h('header', { class: 'view-head' },
        h('div', null, h('h1', null, loc(g.title)), h('p', { class: 'lead' }, loc(g.summary)), toolChips(g)),
        h('div', { class: 'head-actions' }, prog, h('button', { class: 'btn small ghost', type: 'button', onclick: reset }, icon('refresh', 14), d.guides.reset))),
      steps),
    update: render,
  };
}
