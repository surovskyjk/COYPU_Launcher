// Tools: install, update, start and remove the COYPU tools.
import { open } from '@tauri-apps/plugin-dialog';
import { api, type Tool } from '../api';
import { clear, h, modal, redraw, unless } from '../dom';
import { fmt, fmtBytes, fmtDate, lang, t } from '../i18n';
import { badge, icon } from '../icons';
import { during, fail, say } from '../messages';
import { askBuilderVersion, builderVersion, checkUpdates, errorText, manualUrl, openUrl, REPO_URL, saveSettings, statusLabel, store, toolGroups, toolState, versionHere } from '../state';
import type { View } from './view';

export function toolsView(params: string[] = []): View {
  const d = t();
  const head = h('header', { class: 'view-head' });
  const lists = h('div');
  const err = (e: unknown) => fail(errorText(e));

  const renderHead = () => {
    const checking = store.checking ? d.tools.checking : null;
    clear(head);
    head.append(
      h('div', null, h('h1', null, d.tools.title), h('p', { class: 'lead' }, d.tools.lead)),
      h('div', { class: 'head-actions' },
        h('button', { class: 'btn', ...unless(checking, () => checkUpdates().catch(err)) },
          icon('refresh'), store.checking ? d.tools.checking : d.tools.checkUpdates)));
  };

  /** The tools whose details are unfolded; they stay so while the state is asked again */
  const opened = new Set<string>(params[0] ? [params[0]] : []);

  /** All that a row and its details are made of. */
  const parts = (tool: Tool) => {
    const s = toolState(tool);
    const progress = store.progress.get(tool.id);
    const busy = !!progress && progress.phase !== 'done';
    const roles = d.tool as Record<string, { role: string; summary: string }>;
    const checkout = store.info.settings.devCheckouts[tool.id];
    const build = tool.id === 'builder' ? builderVersion() : null;
    const version = versionHere(tool);

    const taken = busy ? d.errors.busy : s.running ? d.errors.running : null;
    const checking = store.checking ? d.tools.checking : null;

    // The one next step
    const next = (): HTMLElement | null => {
      const btn = (label: string, why: string | null, act: () => unknown) =>
        h('button', { class: 'btn', 'aria-label': `${label} (${tool.name})`, ...unless(why, act) }, label);
      if (s.canLaunch) return btn(d.tools.launch, busy ? d.errors.busy : s.running && tool.id !== 'karto' ? d.errors.running : null, () => launch(tool));
      if (s.canInstall) return btn(d.tools.install, taken, () => install(tool));
      if (s.key === 'unchecked' || s.key === 'failed') return btn(d.tools.check, checking, () => checkUpdates().catch(err));
      if (tool.status === 'released' && !s.installed) return btn(d.tools.fromFile, taken, () => installFromFile(tool));
      if (tool.status === 'development') return btn(d.tools.chooseFolder, null, () => pickCheckout(tool));
      return null;
    };
    const update = s.canLaunch && s.canInstall
      ? h('button', { class: 'link', ...unless(taken, () => install(tool)) }, fmt(d.tools.update, { v: s.latest?.version ?? '' })) : null;

    const links: HTMLElement[] = [];
    const manual = tool.manual ? manualUrl(tool.id, lang()) : null;
    if (manual) links.push(linkBtn(icon('guide', 16), d.common.manual, manual));
    if (tool.owner && tool.repo) links.push(linkBtn(icon('code', 16), d.common.repository, REPO_URL(tool.owner, tool.repo)));
    if (s.latest) links.push(linkBtn(icon('link', 16), d.common.releasePage, s.latest.htmlUrl));
    if (tool.status === 'released') {
      links.push(h('button', { class: 'link', ...unless(taken, () => installFromFile(tool)) }, icon('import', 16), d.tools.installFromFile));
    }
    if (s.installed) {
      const dir = s.installed.path;
      links.push(h('button', { class: 'link', type: 'button', onclick: () => api.openFolder(dir).catch(err) }, icon('open', 16), d.tools.folder));
    }
    if (tool.status === 'development' && checkout) {
      if (tool.id === 'builder') {
        links.push(h('button', { class: 'link', ...unless(store.asking ? d.tools.build.asking : null, askVersion) }, icon('info', 16), d.tools.build.ask));
      }
      links.push(h('button', { class: 'link', type: 'button', onclick: () => pickCheckout(tool) }, icon('open', 16), d.tools.devCheckoutSet),
        h('button', { class: 'link', type: 'button', onclick: () => clearCheckout(tool) }, icon('close', 16), d.tools.devCheckoutClear));
    }
    if (s.installed) links.push(h('button', { class: 'link', ...unless(taken, () => uninstall(tool)) }, icon('delete', 16), d.tools.uninstall));

    const help: Record<string, string> = {
      notPublic: d.tools.notPublicHelp,
      noRelease: d.tools.noReleaseHelp,
      development: d.tools.developmentHelp,
      planned: d.tools.plannedHelp,
      unchecked: d.tools.uncheckedHelp,
      rateLimited: d.tools.rateLimitedHelp,
    };
    const status = store.releases[tool.id]?.status;
    const helpText = s.key === 'failed' && status?.state === 'failed' ? errorText({ code: status.code, detail: status.detail }) : help[s.key];
    const note = s.canLaunch ? (tool.launch?.console ? d.tools.consoleNote : tool.id === 'karto' ? d.tools.browserNote : null) : null;

    const inst = store.info.manifest.tools[tool.id];
    const versions = inst && inst.versions.length > 1
      ? h('div', { class: 'versions' }, h('h4', null, d.tools.versions),
        h('ul', null, ...inst.versions.map((v) => h('li', null, h('span', null, v.version), h('small', { class: 'muted' }, fmtDate(v.installedAt)),
          v.version === inst.active
            ? h('span', { class: 'pill' }, d.tools.active)
            : h('button', { class: 'link', ...unless(taken, () => api.activateVersion(tool.id, v.version).then(refresh).catch(err)) }, d.tools.activate)))))
      : null;
    const releaseNotes = s.latest?.notes?.slice(0, 20000) ?? '';

    return {
      s, role: roles[tool.id].role, summary: roles[tool.id].summary, next, update, links, versions, releaseNotes,
      help: [helpText, build && build.state !== 'known' ? d.tools.build[build.state] : null, note].filter(Boolean).map((x) => h('p', { class: 'help' }, icon('info', 16), h('span', null, x))),
      progress: progress ? progressBar(progress.phase, progress.received, progress.total) : null,
      state: s.running ? d.status.running : version ? fmt(d.home.toolVersion, { v: version }) : statusLabel(s),
      unverified: s.installed && !s.installed.verified ? h('small', { class: 'warn' }, icon('warning', 16), d.tools.unverified) : null,
      facts: [
        s.installed ? `${fmt(d.tools.installed, { v: s.installed.version })}, ${s.installed.verified ? d.tools.verified : d.tools.unverifiedBadge}` : null,
        s.latest ? `${fmt(d.tools.latest, { v: s.latest.version })}${s.latest.publishedAt ? `, ${fmt(d.tools.published, { d: fmtDate(s.latest.publishedAt) })}` : ''}` : null,
        build?.state === 'known' ? fmt(d.tools.build.known, { v: build.version, c: build.commit }) : null,
        checkout ?? null,
      ].filter((x) => x !== null),
    };
  };

  const row = (tool: Tool) => {
    const p = parts(tool);
    const open = opened.has(tool.id);
    const more = `tool-more-${tool.id}`;
    const toggle = h('button', { class: 'icon-btn', type: 'button', 'aria-expanded': String(open), 'aria-controls': more, 'aria-label': `${d.tools.details}: ${tool.name}`, title: d.tools.details, onclick: () => {
      if (!opened.delete(tool.id)) opened.add(tool.id);
      render();
    } }, icon('down', 20));
    return h('li', { id: `tool-${tool.id}`, tabindex: '-1', class: `tool${open ? ' open' : ''}` },
      h('div', { class: 'tool-row' },
        badge(tool.id, 32),
        h('div', { class: 'tool-name' }, h('div', { class: 'title' }, h('h3', null, tool.name), h('span', { class: 'pill' }, d.unfinished.label)), h('span', { class: 'role' }, p.role)),
        h('div', { class: 'tool-state' }, p.progress ?? [h('span', { class: p.s.running ? 'on' : p.s.key === 'failed' ? 'bad' : null }, p.s.key === 'failed' ? icon('error', 16) : null, p.state), p.update, p.unverified]),
        h('div', { class: 'tool-actions' }, p.next()),
        toggle),
      h('div', { class: 'tool-more', id: more, hidden: !open }, ...(open ? [
        h('p', null, p.summary), ...p.help,
        p.facts.length ? h('ul', { class: 'plain' }, ...p.facts.map((x) => h('li', { class: 'path' }, x))) : null,
        h('div', { class: 'links' }, ...p.links), p.versions,
        p.releaseNotes ? h('details', { class: 'notes' }, h('summary', null, d.tools.releaseNotes), h('pre', null, p.releaseNotes)) : null] : [])));
  };

  const progressBar = (phase: string, received: number, total: number) => {
    const pct = total > 0 ? Math.min(100, (received / total) * 100) : 0;
    const label = phase === 'download'
      ? fmt(d.tools.phase.download, { p: total > 0 ? `${fmtBytes(received)} ${d.common.of} ${fmtBytes(total)}` : fmtBytes(received) })
      : (d.tools.phase as Record<string, string>)[phase];
    return h('div', { class: `progress phase-${phase}` },
      h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(pct)), 'aria-label': label },
        h('span', { style: `width:${phase === 'download' ? pct : 100}%` })),
      h('small', null, label));
  };

  const linkBtn = (ic: SVGSVGElement, label: string, url: string) =>
    h('button', { class: 'link', type: 'button', onclick: () => openUrl(url, (m) => fail(m)) }, ic, label);

  const render = () => {
    const { main, checks } = toolGroups();
    renderHead();
    redraw(lists, () => {
      clear(lists);
      for (const [title, tools] of [[d.home.main, main], [d.home.checks, checks]] as const) {
        lists.append(h('section', null, h('h2', { class: 'section-title' }, title), h('ul', { class: 'tool-list' }, ...tools.map(row))));
      }
    });
  };

  async function refresh() {
    store.info = await api.appInfo();
    render();
  }

  async function launch(tool: Tool) {
    try {
      await api.launchTool(tool.id);
      say(fmt(d.tools.launched, { name: tool.name }));
    } catch (e) {
      err(e);
    }
  }

  async function askVersion() {
    try {
      await during(d.tools.build.asking, askBuilderVersion());
      const build = builderVersion();
      // The status bar also shows the version of the Launcher, so this one says whose it is
      if (build) say(`COYPU Builder: ${build.state === 'known' ? fmt(d.tools.build.known, { v: build.version, c: build.commit }) : d.tools.build[build.state]}`);
    } catch (e) {
      err(e);
    }
  }

  async function install(tool: Tool) {
    try {
      await api.installTool(tool.id);
      await refresh();
      say(`${tool.name}: ${d.tools.phase.done}`);
    } catch (e) {
      store.progress.delete(tool.id);
      render();
      fail(`${tool.name}: ${errorText(e)}`);
    }
  }

  async function installFromFile(tool: Tool) {
    const ext = tool.asset?.kind === 'exe' ? ['exe'] : ['zip'];
    const path = await open({ multiple: false, directory: false, filters: [{ name: tool.name, extensions: ext }] });
    if (typeof path !== 'string') return;
    let check;
    try {
      check = await api.checkPackageFile(tool.id, path);
    } catch (e) {
      return err(e);
    }
    const fc = d.tools.fileCheck;
    const text = check.verdict === 'verified' ? fmt(fc.verified, { name: check.assetName }) : check.verdict === 'mismatch' ? fc.mismatch : fc.unknown;
    const buttons = check.verdict === 'mismatch'
      ? [{ value: 'cancel' as const, label: d.common.close }]
      : check.verdict === 'verified'
        ? [{ value: 'install' as const, label: d.tools.install, kind: 'main' as const }, { value: 'cancel' as const, label: d.common.cancel }]
        : [{ value: 'install' as const, label: fc.installAnyway, kind: 'loss' as const }, { value: 'cancel' as const, label: d.common.cancel }];
    const answer = await modal({
      title: fc.title,
      body: [
        h('p', { class: `verdict ${check.verdict}` }, icon(({ verified: 'ok', unknown: 'warning', mismatch: 'error' } as const)[check.verdict], 18), h('span', null, text)),
        h('p', null, h('small', { class: 'muted' }, fc.sha), h('br'), h('code', { class: 'hash' }, check.sha256)),
        check.version ? h('p', null, fmt(d.tools.latest, { v: check.version })) : '',
      ],
      buttons,
    });
    if (answer !== 'install') return;
    try {
      await api.installFromFile(tool.id, path, check.version, check.verdict !== 'verified');
      await refresh();
      say(`${tool.name}: ${d.tools.phase.done}`);
    } catch (e) {
      store.progress.delete(tool.id);
      render();
      fail(`${tool.name}: ${errorText(e)}`);
    }
  }

  async function uninstall(tool: Tool) {
    const answer = await modal({
      title: d.tools.uninstall,
      body: [
        h('p', null, fmt(d.tools.confirmUninstall, { name: tool.name })),
        ...(tool.carryOver.length ? [h('p', { class: 'verdict unknown' }, icon('warning', 18), h('span', null, fmt(d.tools.uninstallAlso, { list: tool.carryOver.join(', ') })))] : []),
      ],
      buttons: [{ value: 'yes', label: `${d.tools.uninstall} ${tool.name}`, kind: 'loss' }, { value: 'no', label: d.common.keep }],
    });
    if (answer !== 'yes') return;
    try {
      await api.uninstallTool(tool.id);
      await refresh();
    } catch (e) {
      err(e);
    }
  }

  async function pickCheckout(tool: Tool) {
    const dir = await open({ directory: true, multiple: false });
    if (typeof dir !== 'string') return;
    try {
      await saveSettings({ devCheckouts: { ...store.info.settings.devCheckouts, [tool.id]: dir } });
    } catch (e) {
      err(e);
    }
  }

  async function clearCheckout(tool: Tool) {
    const rest = { ...store.info.settings.devCheckouts };
    delete rest[tool.id];
    try {
      await saveSettings({ devCheckouts: rest });
    } catch (e) {
      err(e);
    }
  }

  render();
  // The home screen links to one tool
  if (params[0]) {
    requestAnimationFrame(() => {
      const el = lists.querySelector<HTMLElement>(`[id="tool-${CSS.escape(params[0])}"]`);
      el?.scrollIntoView({ block: 'center' });
      el?.focus({ preventScroll: true });
    });
  }
  return { el: h('div', { class: 'view tools' }, head, lists), update: render };
}
