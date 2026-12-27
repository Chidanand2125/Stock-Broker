/**
 * VentureBridge — Reusable UI Primitives (toasts, modal dialog, side drawer).
 */

import { escapeHtml, icon } from './utils.js';

let toastContainer = null;

function ensureToastContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    toastContainer.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

export function showToast(message, type = 'info', duration = 3600) {
  const container = ensureToastContainer();
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `
    <span class="toast-dot"></span>
    <span class="toast-msg">${escapeHtml(message)}</span>
  `;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  }, duration);
}

let activeModalRoot = null;

export function closeModal() {
  if (activeModalRoot) {
    activeModalRoot.remove();
    activeModalRoot = null;
    document.body.classList.remove('modal-open');
  }
}

export function openModal({ title, subtitle = '', bodyHtml, size = 'md', onMount = null }) {
  closeModal();
  const root = document.createElement('div');
  root.className = 'modal-backdrop';
  root.innerHTML = `
    <div class="modal-dialog modal-${size}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <div class="modal-header">
        <div>
          <h3 class="modal-title">${escapeHtml(title)}</h3>
          ${subtitle ? `<p class="modal-subtitle">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <button class="icon-btn" data-close-modal aria-label="Close modal">${icon('x', 18)}</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
    </div>
  `;
  document.body.appendChild(root);
  document.body.classList.add('modal-open');
  activeModalRoot = root;

  root.addEventListener('click', (e) => {
    if (e.target === root || e.target.closest('[data-close-modal]')) {
      closeModal();
    }
  });

  if (typeof onMount === 'function') {
    onMount(root, closeModal);
  }
  return root;
}

let activeDrawerRoot = null;

export function closeDrawer() {
  if (activeDrawerRoot) {
    activeDrawerRoot.classList.remove('open');
    const target = activeDrawerRoot;
    activeDrawerRoot = null;
    document.body.classList.remove('modal-open');
    setTimeout(() => target.remove(), 220);
  }
}

export function openDrawer({ title, subtitle = '', bodyHtml, onMount = null }) {
  closeDrawer();
  const root = document.createElement('div');
  root.className = 'drawer-backdrop';
  root.innerHTML = `
    <aside class="drawer-panel" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <div class="drawer-header">
        <div>
          <h3 class="drawer-title">${escapeHtml(title)}</h3>
          ${subtitle ? `<p class="drawer-subtitle">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <button class="icon-btn" data-close-drawer aria-label="Close panel">${icon('x', 18)}</button>
      </div>
      <div class="drawer-body">${bodyHtml}</div>
    </aside>
  `;
  document.body.appendChild(root);
  document.body.classList.add('modal-open');
  activeDrawerRoot = root;
  requestAnimationFrame(() => root.classList.add('open'));

  root.addEventListener('click', (e) => {
    if (e.target === root || e.target.closest('[data-close-drawer]')) {
      closeDrawer();
    }
  });

  if (typeof onMount === 'function') {
    onMount(root, closeDrawer);
  }
  return root;
}

export function emptyState({ iconName = 'grid', title, description, actionHtml = '' }) {
  return `
    <div class="empty-state">
      <div class="empty-icon">${icon(iconName, 22)}</div>
      <h4>${escapeHtml(title)}</h4>
      <p>${escapeHtml(description)}</p>
      ${actionHtml}
    </div>
  `;
}

// Close topmost overlay on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (activeModalRoot) closeModal();
    else if (activeDrawerRoot) closeDrawer();
  }
});
