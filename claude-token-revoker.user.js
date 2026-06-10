// ==UserScript==
// @name         Claude Token Revoker
// @namespace    claude-token-revoker
// @version      1.1.0
// @description  Bulk-revoke Claude authorization tokens by app, with dry-run preview
// @author       nadimtuhin
// @match        https://claude.ai/*
// @grant        none
// @run-at       document-idle
// @homepage     https://github.com/nadimtuhin/claude-token-revoker
// @supportURL   https://github.com/nadimtuhin/claude-token-revoker/issues
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // org id from the lastActiveOrg cookie — no hardcoding
  function getOrgId() {
    const m = document.cookie.match(/lastActiveOrg=([0-9a-f-]{36})/);
    if (!m) throw new Error('Could not find org ID in cookies');
    return m[1];
  }

  async function listTokens() {
    const res = await fetch(`/api/oauth/organizations/${getOrgId()}/oauth_tokens`);
    if (!res.ok) throw new Error(`list failed: ${res.status}`);
    return res.json();
  }

  async function revokeToken(id) {
    const res = await fetch(
      `/api/oauth/organizations/${getOrgId()}/oauth_tokens/${id}/revoke`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(id),
      }
    );
    return res.ok;
  }

  // ---------- UI ----------
  const panel = document.createElement('div');
  panel.style.cssText = `
    position: fixed; bottom: 16px; right: 16px; z-index: 999999;
    background: #1a1a18; color: #e8e6dc; border: 1px solid #3a3a36;
    border-radius: 12px; padding: 12px; font: 13px/1.4 sans-serif;
    width: 260px; box-shadow: 0 4px 24px rgba(0,0,0,.5);
  `;
  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <strong>🔑 Token Revoker</strong>
      <button id="trv-min" style="background:none;border:none;color:#e8e6dc;cursor:pointer">—</button>
    </div>
    <div id="trv-body">
      <select id="trv-app" style="width:100%;margin-bottom:8px;padding:4px;background:#2a2a26;color:#e8e6dc;border:1px solid #3a3a36;border-radius:6px">
        <option value="__loading">Loading apps…</option>
      </select>
      <div style="display:flex;gap:6px">
        <button id="trv-dry" style="flex:1;padding:6px;border-radius:6px;border:1px solid #3a3a36;background:#2a2a26;color:#e8e6dc;cursor:pointer">Preview</button>
        <button id="trv-go" style="flex:1;padding:6px;border-radius:6px;border:none;background:#c0392b;color:#fff;cursor:pointer">Revoke</button>
      </div>
      <div id="trv-log" style="margin-top:8px;max-height:120px;overflow-y:auto;font-size:11px;color:#aaa;white-space:pre-line"></div>
    </div>
  `;
  document.body.appendChild(panel);

  const $ = (id) => panel.querySelector(id);
  const log = (msg) => { $('#trv-log').textContent = msg + '\n' + $('#trv-log').textContent; };

  $('#trv-min').onclick = () => {
    const b = $('#trv-body');
    b.style.display = b.style.display === 'none' ? 'block' : 'none';
  };

  // populate app dropdown from live data
  async function refreshApps() {
    try {
      const tokens = await listTokens();
      const counts = {};
      for (const t of tokens) counts[t.application_name] = (counts[t.application_name] || 0) + 1;
      const sel = $('#trv-app');
      sel.innerHTML = '';
      for (const [app, n] of Object.entries(counts)) {
        sel.appendChild(new Option(`${app} (${n})`, app));
      }
      sel.appendChild(new Option(`ALL (${tokens.length})`, '__ALL'));
      log(`Loaded ${tokens.length} tokens`);
    } catch (e) { log('⚠️ ' + e.message); }
  }
  refreshApps();

  async function run(dryRun) {
    const choice = $('#trv-app').value;
    const all = await listTokens();
    const targets = choice === '__ALL' ? all : all.filter((t) => t.application_name === choice);

    if (dryRun) { log(`Would revoke ${targets.length} token(s) for ${choice}`); return; }

    if (!confirm(`Revoke ${targets.length} token(s) for "${choice === '__ALL' ? 'ALL apps' : choice}"? This signs out those devices.`)) return;

    $('#trv-go').disabled = true;
    let ok = 0, fail = 0;
    for (const [i, t] of targets.entries()) {
      (await revokeToken(t.id)) ? ok++ : fail++;
      if ((i + 1) % 10 === 0 || i === targets.length - 1) log(`${i + 1}/${targets.length} done…`);
      await sleep(250);
    }
    log(`🏁 ${ok} revoked, ${fail} failed`);
    $('#trv-go').disabled = false;
    refreshApps();
  }

  $('#trv-dry').onclick = () => run(true).catch((e) => log('⚠️ ' + e.message));
  $('#trv-go').onclick = () => run(false).catch((e) => log('⚠️ ' + e.message));
})();
