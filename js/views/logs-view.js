/**
 * VentureBridge — Action Logger & Audit Console
 * Satisfies: "Logging is a must for every action performed by your code."
 */

import { logger } from '../logger.js';
import { store } from '../store.js';
import { showToast } from '../ui-components.js';
import { escapeHtml, icon } from '../utils.js';

function levelBadge(level) {
  if (level === 'ERROR') return 'badge-danger';
  if (level === 'WARN') return 'badge-warn';
  if (level === 'AUDIT') return 'badge-brass';
  if (level === 'DEBUG') return 'badge-neutral';
  return 'badge-emerald';
}

export function renderLogs(container) {
  let level = 'ALL';
  let query = '';

  function renderTable() {
    const entries = logger.getAll({ level, query });
    const tbody = container.querySelector('#logs-tbody');
    container.querySelector('#logs-count').textContent = `${entries.length} events`;

    if (!entries.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--ink-muted);padding:26px;">No matching log events.</td></tr>';
      return;
    }

    tbody.innerHTML = entries
      .slice(0, 120)
      .map(
        (e) => `
      <tr class="log-row">
        <td style="white-space:nowrap;">${escapeHtml(e.timestamp.replace('T', ' ').slice(0, 19))}</td>
        <td><span class="badge ${levelBadge(e.level)}">${escapeHtml(e.level)}</span></td>
        <td><strong>${escapeHtml(e.module)}</strong> &middot; ${escapeHtml(e.action)}</td>
        <td>${escapeHtml(e.userRole)} (${escapeHtml(e.userId)})</td>
        <td class="log-details">${escapeHtml(JSON.stringify(e.details))}</td>
      </tr>
    `
      )
      .join('');
  }

  container.innerHTML = `
    <div class="stack-md">
      <div class="page-header">
        <div>
          <h2>System Activity &amp; Audit Logs</h2>
          <p>Real-time JavaScript logger capturing auth, deal posts, unlocks, billing, queries, and navigation events.</p>
        </div>
        <div class="row-gap">
          <button class="btn btn-outline btn-sm" id="btn-export-logs">${icon('download', 14)} Export JSON</button>
          <button class="btn btn-danger btn-sm" id="btn-clear-logs">${icon('trash', 14)} Clear Logs</button>
          <button class="btn btn-ghost btn-sm" id="btn-reset-demo">Reset Demo Data</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="search-box">
          ${icon('search', 16)}
          <input id="log-search" type="text" placeholder="Filter by module, action, user, or metadata..." />
        </div>
        <select id="log-level" style="width:auto;min-width:140px;">
          <option value="ALL">All Levels</option>
          <option value="AUDIT">AUDIT</option>
          <option value="INFO">INFO</option>
          <option value="WARN">WARN</option>
          <option value="ERROR">ERROR</option>
          <option value="DEBUG">DEBUG</option>
        </select>
        <span class="badge badge-neutral mono" id="logs-count">0 events</span>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Timestamp (UTC)</th>
              <th>Level</th>
              <th>Module / Action</th>
              <th>Actor</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody id="logs-tbody"></tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#log-search').addEventListener('input', (e) => {
    query = e.target.value;
    renderTable();
  });
  container.querySelector('#log-level').addEventListener('change', (e) => {
    level = e.target.value;
    renderTable();
  });
  container.querySelector('#btn-export-logs').addEventListener('click', () => {
    const blob = new Blob([logger.exportJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `venturebridge-logs-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    logger.info('logger', 'logs_exported');
    showToast('Logs exported as JSON.', 'success');
  });
  container.querySelector('#btn-clear-logs').addEventListener('click', () => {
    logger.clear();
    renderTable();
    showToast('Activity logs cleared.', 'info');
  });
  container.querySelector('#btn-reset-demo').addEventListener('click', () => {
    store.resetDemoData();
    showToast('Demo data reset to defaults. Signing out...', 'info');
    window.location.hash = '#/';
  });

  renderTable();
}
