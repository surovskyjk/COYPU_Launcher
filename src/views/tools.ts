// Tools: install, update, start and remove the COYPU tools.
import { open } from '@tauri-apps/plugin-dialog';
import { api, type Tool } from '../api';
import { clear, h, icon, modal, toast } from '../dom';
import { fmt, fmtBytes, fmtDate, lang, t } from '../i18n';
import { askBuilderVersion, builderVersion, checkUpdates, errorText, manualUrl, openUrl, REPO_URL, saveSettings, statusLabel, store, toolState } from '../state';
import type { View } from './view';

export function toolsView(): View {
  const d = t();
  const head = h('header', { class: 'view-head' });
  const lists = h('div');
  const err = (e: unknown) => toast(errorText(e), 'error');
  let asking = false;

  const renderHead = () => {
    clear(head);
    head.append(
      h('div', null, h('h1', null, d.tools.title), h('p', { class: 'lead' }, d.tools.lead)),
      h('div', { class: 'head-actions' },
        h('button', { class: 'btn', type: 'button', disabled: store.checking, onclick: () => checkUpdates().catch(err) },
          icon('refresh'), store.checking ? d.tools.checking : d.tools.checkUpdates)));
  };

  const row = (tool: Tool) => {
    const s = toolState(tool);
    const roles = d.tool as Record<string, { role: string; summary: string }>;
    const progress = store.progress.get(tool.id);
    const busy = !!progress && progress.phase !== 'done';
    const build = tool.id === 'builder' ? builderVersion() : null;
    const actions: HTMLElement[] = [];

    if (s.canLaunch) {
      actions.push(h('button', { class: 'btn primary', type: 'button', disabled: s.running && tool.id !== 'karto', onclick: () => launch(tool) }, icon('play', 16), d.tools.launch));
    }
    if (s.canInstall) {
      const label = s.installed ? fmt(d.tools.update, { v: s.latest?.version ?? '' }) : d.tools.install;
      actions.push(h('button', { class: `btn ${s.installed ? '' : 'primary'}`, type: 'button', disabled: busy || s.running, onclick: () => install(tool) }, icon('download', 16), label));
    }
    if (tool.status === 'development') {
      actions.push(h('button', { class: 'btn ghost', type: 'button', onclick: () => pickCheckout(tool) }, icon('code', 16), d.tools.devCheckoutSet));
      if (store.info.settings.devCheckouts[tool.id]) {
        actions.push(h('button', { class: 'btn ghost', type: 'button', onclick: () => clearCheckout(tool) }, d.tools.devCheckoutClear));
      }
    }

    const links: HTMLElement[] = [];
    const manual = tool.manual ? manualUrl(tool.id, lang()) : null;
    if (manual) links.push(linkBtn(icon('book', 15), d.common.manual, manual));
    if (tool.owner && tool.repo) links.push(linkBtn(icon('code', 15), d.common.repository, REPO_URL(tool.owner, tool.repo)));
    if (s.latest) links.push(linkBtn(icon('external', 15), d.common.releasePage, s.latest.htmlUrl));
    if (tool.id === 'builder' && s.canLaunch) {
      links.push(h('button', { class: 'link', type: 'button', disabled: asking, onclick: askVersion }, icon('info', 15), asking ? d.common.loading : d.tools.build.ask));
    }
    if (tool.status === 'released') {
      links.push(h('button', { class: 'link', type: 'button', disabled: busy || s.running, onclick: () => installFromFile(tool) }, icon('upload', 15), d.tools.installFromFile));
    }
    if (s.installed) {
      const dir = s.installed.path;
      links.push(h('button', { class: 'link', type: 'button', onclick: () => api.openFolder(dir).catch(err) }, icon('folder', 15), d.tools.folder));
      links.push(h('button', { class: 'link danger', type: 'button', disabled: busy || s.running, onclick: () => uninstall(tool) }, icon('trash', 15), d.tools.uninstall));
    }

    const help: Record<string, string> = {
      notPublic: d.tools.notPublicHelp,
      noRelease: d.tools.noReleaseHelp,
      development: d.tools.developmentHelp,
      planned: d.tools.plannedHelp,
      unchecked: d.tools.uncheckedHelp,
      rateLimited: d.tools.rateLimitedHelp,
    };
    const status = store.releases[tool.id]?.status;
    const helpText = s.key === 'failed' && status?.state === 'failed' ? errorText({ code: status.code, detail: status.detail }) : build && build.state !== 'known' ? d.tools.build[build.state] : help[s.key];

    const meta: (HTMLElement | null)[] = [
      s.installed
        ? h('span', { class: `meta${s.installed.verified ? '' : ' warn'}` },
            `${fmt(d.tools.installed, { v: s.installed.version })}, ${s.installed.verified ? d.tools.verified : d.tools.unverifiedBadge}`)
        : null,
      s.latest
        ? h('span', { class: 'meta' }, fmt(d.tools.latest, { v: s.latest.version }), s.latest.publishedAt ? `, ${fmt(d.tools.published, { d: fmtDate(s.latest.publishedAt) })}` : '')
        : null,
      build?.state === 'known' ? h('span', { class: 'meta' }, fmt(d.tools.build.known, { v: build.version, c: build.commit })) : null,
      store.info.settings.devCheckouts[tool.id] ? h('code', { class: 'meta path' }, store.info.settings.devCheckouts[tool.id]) : null,
    ];

    const inst = store.info.manifest.tools[tool.id];
    const versions = inst && inst.versions.length > 1
      ? h('details', { class: 'versions' }, h('summary', null, d.tools.versions),
          h('ul', null, ...inst.versions.map((v) => h('li', null,
            h('code', null, v.version), ' ', h('small', { class: 'muted' }, fmtDate(v.installedAt)),
            v.version === inst.active
              ? h('span', { class: 'pill small' }, d.tools.active)
              : h('button', { class: 'link', type: 'button', disabled: s.running, onclick: () => api.activateVersion(tool.id, v.version).then(refresh).catch(err) }, d.tools.activate)))))
      : null;

    const notes = s.latest?.notes
      ? h('details', { class: 'notes' }, h('summary', null, d.tools.releaseNotes), h('pre', null, s.latest.notes.slice(0, 20000)))
      : null;

    const note = tool.launch?.console ? d.tools.consoleNote : tool.id === 'karto' ? d.tools.browserNote : null;

    return h('article', { class: `tool s-${s.key}${s.running ? ' running' : ''}` },
      icon(tool.id, 20),
      h('div', { class: 'tool-main' },
        h('h3', null, tool.name, h('small', null, roles[tool.id].role)),
        h('p', null, roles[tool.id].summary),
        helpText ? h('p', { class: 'help' }, icon('info', 15), h('span', null, helpText)) : null,
        note && s.canLaunch ? h('p', { class: 'help' }, icon('info', 15), h('span', null, note)) : null,
        links.length ? h('div', { class: 'links' }, ...links) : null,
        versions,
        notes),
      h('div', { class: 'tool-state' },
        h('span', { class: 'status' }, statusLabel(s)),
        ...meta,
        progress ? progressBar(progress.phase, progress.received, progress.total) : null),
      h('div', { class: 'tool-actions' }, ...actions));
  };

  const progressBar = (phase: string, received: number, total: number) => {
    const pct = total > 0 ? Math.min(100, (received / total) * 100) : 0;
    const label = phase === 'download'
      ? fmt(d.tools.phase.download, { p: total > 0 ? `${fmtBytes(received)} / ${fmtBytes(total)}` : fmtBytes(received) })
      : (d.tools.phase as Record<string, string>)[phase];
    return h('div', { class: `progress phase-${phase}` },
      h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(pct)), 'aria-label': label },
        h('span', { style: `width:${phase === 'download' ? pct : 100}%` })),
      h('small', null, label));
  };

  const linkBtn = (ic: SVGSVGElement, label: string, url: string) =>
    h('button', { class: 'link', type: 'button', onclick: () => openUrl(url, (m) => toast(m, 'error')) }, ic, label);

  const render = () => {
    renderHead();
    clear(lists);
    const tools = store.info.catalog.tools;
    const chain = tools.filter((x) => x.group === 'chain').sort((a, b) => a.stage - b.stage);
    const comp = tools.filter((x) => x.group === 'companion');
    lists.append(
      h('section', null, h('h2', { class: 'section-title' }, d.tools.chain), ...chain.map(row)),
      h('section', null, h('h2', { class: 'section-title' }, d.tools.companion), ...comp.map(row)),
    );
  };

  async function refresh() {
    store.info = await api.appInfo();
    render();
  }

  async function launch(tool: Tool) {
    try {
      await api.launchTool(tool.id);
      toast(fmt(d.tools.launched, { name: tool.name }), 'ok');
    } catch (e) {
      err(e);
    }
  }

  async function askVersion() {
    asking = true;
    render();
    try {
      await askBuilderVersion();
    } catch (e) {
      err(e);
    }
    asking = false;
    render();
  }

  async function install(tool: Tool) {
    try {
      await api.installTool(tool.id);
      await refresh();
      toast(`${tool.name}: ${d.tools.phase.done}`, 'ok');
    } catch (e) {
      store.progress.delete(tool.id);
      render();
      err(e);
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
      ? [{ value: 'cancel' as const, label: d.common.close, kind: 'primary' as const }]
      : check.verdict === 'verified'
        ? [{ value: 'cancel' as const, label: d.common.cancel }, { value: 'install' as const, label: d.tools.install, kind: 'primary' as const }]
        : [{ value: 'cancel' as const, label: d.common.cancel, kind: 'primary' as const }, { value: 'install' as const, label: fc.installAnyway, kind: 'danger' as const }];
    const answer = await modal({
      title: fc.title,
      body: [
        h('p', { class: `verdict ${check.verdict}` }, icon(check.verdict === 'verified' ? 'shield' : 'warn', 18), h('span', null, text)),
        h('p', null, h('small', { class: 'muted' }, fc.sha), h('br'), h('code', { class: 'hash' }, check.sha256)),
        check.version ? h('p', null, fmt(d.tools.latest, { v: check.version })) : '',
      ],
      buttons,
    });
    if (answer !== 'install') return;
    try {
      await api.installFromFile(tool.id, path, check.version, check.verdict !== 'verified');
      await refresh();
      toast(`${tool.name}: ${d.tools.phase.done}`, 'ok');
    } catch (e) {
      store.progress.delete(tool.id);
      render();
      err(e);
    }
  }

  async function uninstall(tool: Tool) {
    const answer = await modal({
      title: d.tools.uninstall,
      body: [
        h('p', null, fmt(d.tools.confirmUninstall, { name: tool.name })),
        ...(tool.carryOver.length ? [h('p', { class: 'verdict unknown' }, icon('warn', 18), h('span', null, fmt(d.tools.uninstallAlso, { list: tool.carryOver.join(', ') })))] : []),
      ],
      buttons: [{ value: 'no', label: d.common.cancel, kind: 'primary' }, { value: 'yes', label: d.tools.uninstall, kind: 'danger' }],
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
  return { el: h('div', { class: 'view tools' }, head, lists), update: render };
}
