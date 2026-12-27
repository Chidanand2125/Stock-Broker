/**
 * VentureBridge — Application Entry Point, Hash Router & Workspace Shell
 */

import { APP_NAME, ROLES } from './config.js';
import { logger } from './logger.js';
import { store } from './store.js';
import { closeDrawer, closeModal, showToast } from './ui-components.js';
import { escapeHtml, icon, initials } from './utils.js';

import { renderAdvisory } from './views/advisory.js';
import { renderAuth } from './views/auth.js';
import { renderBilling } from './views/billing-view.js';
import { renderCategories } from './views/categories.js';
import { renderDashboard } from './views/dashboard.js';
import { renderIdeas } from './views/ideas.js';
import { renderInvestors } from './views/investors.js';
import { renderLanding } from './views/landing.js';
import { renderLoans } from './views/loans.js';
import { renderLogs } from './views/logs-view.js';
import { renderLounge } from './views/lounge.js';
import { renderMessages } from './views/messages.js';

const appRoot = document.getElementById('app');

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', hash: '#/dashboard', label: 'Overview', icon: 'home' },
      { id: 'categories', hash: '#/categories', label: 'Business Categories', icon: 'grid' },
      { id: 'ideas', hash: '#/ideas', label: 'Business Ideas', icon: 'lightbulb' },
      { id: 'investors', hash: '#/investors', label: 'Investor Proposals', icon: 'briefcase' },
    ],
  },
  {
    label: 'Ecosystem',
    items: [
      { id: 'lounge', hash: '#/lounge', label: 'Investor Lounge', icon: 'users' },
      { id: 'loans', hash: '#/loans', label: 'Banker Loan Desk', icon: 'landmark' },
      { id: 'advisory', hash: '#/advisory', label: 'Business Advisor', icon: 'award' },
      { id: 'messages', hash: '#/messages', label: 'Messages', icon: 'message' },
    ],
  },
  {
    label: 'Platform',
    items: [
      { id: 'billing', hash: '#/billing', label: 'Billing & Credits', icon: 'creditcard' },
      { id: 'logs', hash: '#/logs', label: 'Activity Logs', icon: 'terminal' },
    ],
  },
];

const ROUTE_TITLES = {
  dashboard: 'Overview',
  categories: 'Business Categories',
  ideas: 'Business Ideas',
  investors: 'Investor Proposals',
  lounge: 'Investor Lounge',
  loans: 'Banker Loan Desk',
  advisory: 'Business Advisor Hub',
  messages: 'Messages',
  billing: 'Billing & Plans',
  logs: 'Activity Logs',
};

const ROUTE_RENDERERS = {
  dashboard: renderDashboard,
  categories: renderCategories,
  ideas: renderIdeas,
  investors: renderInvestors,
  lounge: renderLounge,
  loans: renderLoans,
  advisory: renderAdvisory,
  messages: renderMessages,
  billing: renderBilling,
  logs: renderLogs,
};

function parseHash() {
  const raw = window.location.hash || '#/';
  const [pathPart, queryPart = ''] = raw.replace(/^#/, '').split('?');
  const cleanPath = (pathPart || '/').replace(/^\/+/, '').replace(/\/+$/, '');
  return {
    route: cleanPath || 'landing',
    params: new URLSearchParams(queryPart),
  };
}

function navigate(hash) {
  if (window.location.hash === hash) {
    renderCurrentRoute();
  } else {
    window.location.hash = hash;
  }
}

function demoLogin(role, targetHash = '#/dashboard') {
  const res = store.loginAsDemo(role);
  if (res.ok) {
    showToast(`Switched to ${res.user.name} (${ROLES[res.user.role].shortLabel})`, 'success');
    navigate(targetHash);
  }
}

function renderWorkspaceShell(route, params) {
  const user = store.getCurrentUser();
  const roleInfo = ROLES[user.role] || ROLES.user;
  const openQueries = store.state.queries.filter((q) => q.status === 'Open').length;
  const msgCount = store.state.messageThreads.filter((t) => t.participants.includes(user.id)).length;

  appRoot.innerHTML = `
    <div class="sidebar-overlay" id="sidebar-overlay"></div>
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-head">
          <a href="#/dashboard" class="brand brand-light">
            <span class="brand-mark"><svg width="17" height="17" viewBox="0 0 32 32" fill="none"><path d="M5 23L13 9l5 10 9-12" stroke="#D8B36A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            <span>${APP_NAME}</span>
          </a>
        </div>

        <nav class="sidebar-nav" aria-label="Primary">
          ${NAV_GROUPS.map(
            (group) => `
            <div class="nav-group-label">${escapeHtml(group.label)}</div>
            ${group.items
              .map((item) => {
                let badge = '';
                if (item.id === 'ideas') badge = store.state.ideas.length;
                if (item.id === 'advisory' && openQueries > 0) badge = openQueries;
                if (item.id === 'messages' && msgCount > 0) badge = msgCount;
                return `
                  <button class="nav-item ${route === item.id ? 'active' : ''}" data-nav="${item.hash}">
                    ${icon(item.icon, 17)}
                    <span>${escapeHtml(item.label)}</span>
                    ${badge !== '' ? `<span class="nav-badge">${badge}</span>` : ''}
                  </button>
                `;
              })
              .join('')}
          `
          ).join('')}
        </nav>

        <div class="sidebar-foot">
          <div class="user-tile">
            <div class="avatar ${user.role === 'business' ? 'avatar-emerald' : user.role === 'banker' ? 'avatar-slate' : ''}">${initials(user.name)}</div>
            <div class="user-tile-info">
              <div class="user-tile-name">${escapeHtml(user.name)}</div>
              <div class="user-tile-role">${escapeHtml(roleInfo.shortLabel)}</div>
            </div>
          </div>
          <div class="row-gap" style="justify-content:space-between;">
            <select id="quick-role-switch" aria-label="Switch demo role" style="padding:5px 8px;font-size:0.75rem;background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.16);flex:1;">
              ${Object.values(ROLES)
                .map((r) => `<option value="${r.id}" style="color:#0F1D1A;" ${r.id === user.role ? 'selected' : ''}>View as ${escapeHtml(r.shortLabel)}</option>`)
                .join('')}
            </select>
            <button class="icon-btn" id="btn-logout" title="Sign out" style="color:#BDD0C9;">${icon('logout', 16)}</button>
          </div>
        </div>
      </aside>

      <div class="app-main">
        <header class="topbar">
          <div class="topbar-left">
            <button class="icon-btn mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">${icon('menu', 20)}</button>
            <h1 class="topbar-title">${escapeHtml(ROUTE_TITLES[route] || 'Workspace')}</h1>
            <span class="pill-mode ${store.mode === 'local' ? 'is-local' : ''}" title="Storage backend">
              <span class="dot"></span>
              ${store.mode === 'firebase' ? 'Firebase Live' : 'Local Demo'}
            </span>
          </div>
          <div class="topbar-right">
            <button class="credit-pill" id="topbar-credits" title="Manage plan & unlock credits">
              ${icon('unlock', 13)} <span id="topbar-credits-val">${user.credits || 0}</span> Credits
            </button>
            <button class="btn btn-outline btn-sm" id="topbar-home">Landing</button>
          </div>
        </header>
        <main class="page-content" id="page-content"></main>
      </div>
    </div>
  `;

  const sidebar = appRoot.querySelector('#sidebar');
  const overlay = appRoot.querySelector('#sidebar-overlay');
  const closeSidebar = () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('open');
  };

  appRoot.querySelector('#mobile-menu-btn').addEventListener('click', () => {
    sidebar.classList.add('open');
    overlay.classList.add('open');
  });
  overlay.addEventListener('click', closeSidebar);

  appRoot.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeSidebar();
      navigate(btn.dataset.nav);
    });
  });

  appRoot.querySelector('#topbar-credits').addEventListener('click', () => navigate('#/billing'));
  appRoot.querySelector('#topbar-home').addEventListener('click', () => navigate('#/'));
  appRoot.querySelector('#btn-logout').addEventListener('click', () => {
    store.logout();
    showToast('Signed out successfully.', 'info');
    navigate('#/');
  });
  appRoot.querySelector('#quick-role-switch').addEventListener('change', (e) => {
    demoLogin(e.target.value, window.location.hash || '#/dashboard');
  });

  const content = appRoot.querySelector('#page-content');
  const renderer = ROUTE_RENDERERS[route] || renderDashboard;
  renderer(content, { params, navigate, demoLogin });
}

function renderCurrentRoute() {
  closeModal();
  closeDrawer();

  const { route, params } = parseHash();
  const user = store.getCurrentUser();

  logger.debug('router', 'route_changed', { route, authenticated: Boolean(user) });

  if (route === 'landing') {
    renderLanding(appRoot, { navigate, demoLogin });
    return;
  }

  if (route === 'auth') {
    renderAuth(appRoot, {
      params,
      navigate,
      onAuthenticated: () => navigate('#/dashboard'),
    });
    return;
  }

  if (!user) {
    logger.warn('router', 'auth_redirect', { attemptedRoute: route });
    navigate('#/auth?mode=login');
    return;
  }

  renderWorkspaceShell(route, params);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// Keep topbar credit badge live whenever store updates (e.g., unlocks or purchases)
store.subscribe(() => {
  const user = store.getCurrentUser();
  const badge = document.getElementById('topbar-credits-val');
  if (badge && user) badge.textContent = String(user.credits || 0);
});

async function bootstrap() {
  await store.init();
  window.addEventListener('hashchange', renderCurrentRoute);
  renderCurrentRoute();
}

bootstrap();
