/**
 * VentureBridge — Private Investor Lounge
 * "Gather all of the investors in one spot so that they can discuss their
 *  investment intentions and make contact with businesspeople."
 */

import { logger } from '../logger.js';
import { store } from '../store.js';
import { openModal, showToast } from '../ui-components.js';
import { escapeHtml, formatRelativeDate, icon } from '../utils.js';

function openNewThreadModal(onCreated) {
  openModal({
    title: 'Start Lounge Discussion',
    subtitle: 'Share an investment intention, co-investment syndicate call, or due-diligence insight.',
    bodyHtml: `
      <form id="lounge-form">
        <div class="field">
          <label for="lt-tag">Discussion Tag</label>
          <select id="lt-tag">
            <option value="Investment Intent">Investment Intent</option>
            <option value="Co-Investment Intent">Co-Investment Intent</option>
            <option value="Sector Thesis">Sector Thesis</option>
            <option value="Diligence Note">Diligence Note</option>
          </select>
        </div>
        <div class="field">
          <label for="lt-title">Headline *</label>
          <input id="lt-title" type="text" required placeholder="e.g. Pooling ₹1 Cr syndicate slot for EV fleet swap startup" />
        </div>
        <div class="field">
          <label for="lt-body">Discussion Details *</label>
          <textarea id="lt-body" required placeholder="Share your sector perspective, check appetite, or diligence questions..."></textarea>
        </div>
        <div class="row-gap" style="justify-content:flex-end;margin-top:8px;">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary">Post to Lounge</button>
        </div>
      </form>
    `,
    onMount: (root, close) => {
      root.querySelector('#lounge-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const res = store.addLoungeThread({
          tag: root.querySelector('#lt-tag').value,
          title: root.querySelector('#lt-title').value,
          body: root.querySelector('#lt-body').value,
        });
        if (res.ok) {
          close();
          showToast('Discussion posted to the Investor Lounge!', 'success');
          onCreated();
        }
      });
    },
  });
}

export function renderLounge(container) {
  const user = store.getCurrentUser();
  logger.info('lounge', 'view_opened');

  function draw() {
    const threads = store.state.loungeThreads;
    container.innerHTML = `
      <div class="stack-md">
        <div class="page-header">
          <div>
            <h2>Private Investor Lounge</h2>
            <p>Where angels, family offices, and advisors discuss investment intentions, theses, and co-investment syndicates.</p>
          </div>
          <button class="btn btn-primary" id="btn-new-thread">${icon('plus', 16)} Start Discussion</button>
        </div>

        <div class="stack-md">
          ${threads
            .map((t) => {
              const upvoted = t.upvotedBy?.includes(user.id);
              return `
              <article class="card thread-card">
                <div class="thread-head">
                  <div style="flex:1;min-width:0;">
                    <div class="row-gap" style="margin-bottom:6px;">
                      <span class="badge badge-brass">${escapeHtml(t.tag)}</span>
                      <span style="font-size:0.78rem;color:var(--ink-muted);">
                        <strong style="color:var(--ink-primary);">${escapeHtml(t.authorName)}</strong> &middot; ${escapeHtml(t.firm)} &middot; ${formatRelativeDate(t.createdAt)}
                      </span>
                    </div>
                    <h4 style="font-family:var(--font-display);font-size:1.22rem;margin-bottom:6px;">${escapeHtml(t.title)}</h4>
                    <p style="font-size:0.88rem;">${escapeHtml(t.body)}</p>
                  </div>
                  <button class="upvote-btn ${upvoted ? 'active' : ''}" data-upvote="${t.id}" title="Endorse discussion">
                    <span>▲</span>
                    <span>${t.upvotes}</span>
                  </button>
                </div>

                ${
                  t.replies.length
                    ? `<div class="reply-list">
                        ${t.replies
                          .map(
                            (r) => `
                          <div class="reply-item">
                            <div class="reply-meta"><strong>${escapeHtml(r.authorName)}</strong> &middot; ${escapeHtml(r.firm)} &middot; ${formatRelativeDate(r.createdAt)}</div>
                            <div>${escapeHtml(r.body)}</div>
                          </div>
                        `
                          )
                          .join('')}
                      </div>`
                    : ''
                }

                <form class="row-gap" data-reply-form="${t.id}" style="margin-top:4px;">
                  <input type="text" name="reply" required placeholder="Add your perspective, soft commit, or question..." style="flex:1;" />
                  <button type="submit" class="btn btn-outline btn-sm">Reply</button>
                </form>
              </article>
            `;
            })
            .join('')}
        </div>
      </div>
    `;

    container.querySelector('#btn-new-thread').addEventListener('click', () => openNewThreadModal(draw));

    container.querySelectorAll('[data-upvote]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.toggleLoungeUpvote(btn.dataset.upvote);
        draw();
      });
    });

    container.querySelectorAll('[data-reply-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = form.querySelector('input[name="reply"]');
        if (!input.value.trim()) return;
        store.addLoungeReply(form.dataset.replyForm, input.value);
        showToast('Reply added to discussion.', 'success');
        draw();
      });
    });
  }

  draw();
}
