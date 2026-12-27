/**
 * VentureBridge — Direct Messaging Between Connected Parties
 */

import { logger } from '../logger.js';
import { store } from '../store.js';
import { emptyState } from '../ui-components.js';
import { escapeHtml, formatRelativeDate, icon } from '../utils.js';

export function renderMessages(container, { params, navigate }) {
  const user = store.getCurrentUser();
  const myThreads = () =>
    store.state.messageThreads
      .filter((t) => t.participants.includes(user.id))
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  let activeThreadId = params.get('thread') || myThreads()[0]?.id || null;
  logger.info('messages', 'inbox_opened', { threadCount: myThreads().length });

  function draw() {
    const threads = myThreads();
    if (!threads.length) {
      container.innerHTML = `
        <div class="stack-md">
          <div class="page-header">
            <div>
              <h2>Messages &amp; Introductions</h2>
              <p>Private threads unlocked directly with founders, investors, and lending partners.</p>
            </div>
          </div>
          ${emptyState({
            iconName: 'message',
            title: 'No conversations yet',
            description: 'Unlock a founder or investor contact, or inquire about a banker loan, to start a direct conversation.',
            actionHtml: `<button class="btn btn-primary btn-sm" id="msg-explore-ideas">Explore Business Pitches</button>`,
          })}
        </div>
      `;
      container.querySelector('#msg-explore-ideas')?.addEventListener('click', () => navigate('#/ideas'));
      return;
    }

    const active = threads.find((t) => t.id === activeThreadId) || threads[0];
    activeThreadId = active.id;
    const otherId = active.participants.find((id) => id !== user.id);
    const otherUser = store.getUserById(otherId);

    container.innerHTML = `
      <div class="stack-md">
        <div class="page-header">
          <div>
            <h2>Messages &amp; Introductions</h2>
            <p>Direct private threads bridging investors, entrepreneurs, and lenders.</p>
          </div>
        </div>

        <div class="messages-layout">
          <div class="thread-list">
            ${threads
              .map((t) => {
                const peer = store.getUserById(t.participants.find((id) => id !== user.id));
                const last = t.messages[t.messages.length - 1];
                return `
                <button class="thread-select ${t.id === active.id ? 'active' : ''}" data-select-thread="${t.id}">
                  <div class="row-between" style="margin-bottom:3px;">
                    <strong style="font-size:0.86rem;">${escapeHtml(peer?.name || 'Member')}</strong>
                    <span style="font-size:0.7rem;color:var(--ink-muted);">${formatRelativeDate(t.updatedAt)}</span>
                  </div>
                  <div style="font-size:0.75rem;color:var(--brand-emerald);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(t.subject)}</div>
                  <div style="font-size:0.76rem;color:var(--ink-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">
                    ${last ? escapeHtml(last.body) : 'Start your introduction...'}
                  </div>
                </button>
              `;
              })
              .join('')}
          </div>

          <section class="card chat-panel">
            <div class="chat-header">
              <div>
                <h4 style="font-size:1rem;">${escapeHtml(otherUser?.name || 'VentureBridge Member')}</h4>
                <div style="font-size:0.76rem;color:var(--ink-muted);">${escapeHtml(active.subject)} &bull; ${escapeHtml(otherUser?.organization || '')}</div>
              </div>
              <span class="badge badge-emerald">${escapeHtml(active.entityType)}</span>
            </div>

            <div class="chat-body" id="chat-body">
              ${
                active.messages.length
                  ? active.messages
                      .map(
                        (m) => `
                    <div class="bubble ${m.senderId === user.id ? 'mine' : ''}">
                      <div>${escapeHtml(m.body)}</div>
                      <div class="bubble-meta">${escapeHtml(m.senderName)} &middot; ${formatRelativeDate(m.createdAt)}</div>
                    </div>
                  `
                      )
                      .join('')
                  : `<p style="text-align:center;color:var(--ink-muted);margin:auto;">Introduce yourself and propose a time for a brief call.</p>`
              }
            </div>

            <form class="chat-composer" id="chat-form">
              <input id="chat-input" type="text" required placeholder="Write a message..." autocomplete="off" />
              <button type="submit" class="btn btn-primary btn-sm">Send ${icon('arrowRight', 14)}</button>
            </form>
          </section>
        </div>
      </div>
    `;

    const body = container.querySelector('#chat-body');
    if (body) body.scrollTop = body.scrollHeight;

    container.querySelectorAll('[data-select-thread]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeThreadId = btn.dataset.selectThread;
        draw();
      });
    });

    container.querySelector('#chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = container.querySelector('#chat-input');
      if (!input.value.trim()) return;
      store.sendMessage(active.id, input.value);
      draw();
    });
  }

  draw();
}
