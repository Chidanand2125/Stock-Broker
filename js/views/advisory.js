/**
 * VentureBridge — Business Advisor Hub
 * - Post Information (playbooks & guides)
 * - View Queries (raised by users/founders/investors)
 * - Post Solutions (expert responses)
 */

import { ROLES } from '../config.js';
import { logger } from '../logger.js';
import { store } from '../store.js';
import { openDrawer, openModal, showToast } from '../ui-components.js';
import { escapeHtml, formatRelativeDate, icon } from '../utils.js';

function openPostInfoModal(onCreated) {
  openModal({
    title: 'Post Advisory Information',
    subtitle: 'Publish practical playbooks on valuation, term sheets, compliance, or capital allocation.',
    bodyHtml: `
      <form id="adv-info-form">
        <div class="field">
          <label for="adv-cat">Category</label>
          <select id="adv-cat">
            <option value="Valuation & Term Sheets">Valuation &amp; Term Sheets</option>
            <option value="Fundraising Readiness">Fundraising Readiness</option>
            <option value="Compliance & Legal">Compliance &amp; Legal</option>
            <option value="Tax & Structuring">Tax &amp; Structuring</option>
            <option value="First-Time Investors">First-Time Investors</option>
          </select>
        </div>
        <div class="field">
          <label for="adv-title">Guide Title *</label>
          <input id="adv-title" type="text" required placeholder="e.g. Structuring Your First CCPS Term Sheet in India" />
        </div>
        <div class="field">
          <label for="adv-summary">Executive Summary *</label>
          <input id="adv-summary" type="text" required placeholder="Brief takeaway shown on the advisory card" />
        </div>
        <div class="field">
          <label for="adv-body">Full Guidance *</label>
          <textarea id="adv-body" required style="min-height:140px;" placeholder="Write actionable advice, checklists, or regulatory pointers..."></textarea>
        </div>
        <div class="row-gap" style="justify-content:flex-end;margin-top:8px;">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary">Publish Guide</button>
        </div>
      </form>
    `,
    onMount: (root, close) => {
      root.querySelector('#adv-info-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const res = store.addAdvisoryInfo({
          category: root.querySelector('#adv-cat').value,
          title: root.querySelector('#adv-title').value,
          summary: root.querySelector('#adv-summary').value,
          body: root.querySelector('#adv-body').value,
        });
        if (res.ok) {
          close();
          showToast('Advisory information published!', 'success');
          onCreated();
        }
      });
    },
  });
}

function openAskQueryModal(onCreated) {
  openModal({
    title: 'Submit a Query to Business Advisors',
    subtitle: 'Ask about dilution, debt vs. equity, compliance, or first-time startup investing.',
    bodyHtml: `
      <form id="ask-query-form">
        <div class="field">
          <label for="q-topic">Topic</label>
          <select id="q-topic">
            <option value="Valuation & Dilution">Valuation &amp; Dilution</option>
            <option value="Debt Financing">Debt Financing</option>
            <option value="First-Time Investing">First-Time Investing</option>
            <option value="Legal & Compliance">Legal &amp; Compliance</option>
            <option value="Go-To-Market">Go-To-Market</option>
          </select>
        </div>
        <div class="field">
          <label for="q-text">Your Question *</label>
          <input id="q-text" type="text" required placeholder="e.g. Should I register as Pvt Ltd before pitching angel investors?" />
        </div>
        <div class="field">
          <label for="q-details">Additional Context</label>
          <textarea id="q-details" placeholder="Share revenue stage, team size, or specific constraints..."></textarea>
        </div>
        <div class="row-gap" style="justify-content:flex-end;margin-top:8px;">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary">Submit Query</button>
        </div>
      </form>
    `,
    onMount: (root, close) => {
      root.querySelector('#ask-query-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const res = store.addQuery({
          topic: root.querySelector('#q-topic').value,
          question: root.querySelector('#q-text').value,
          details: root.querySelector('#q-details').value,
        });
        if (res.ok) {
          close();
          showToast('Query submitted to verified Business Advisors!', 'success');
          onCreated();
        }
      });
    },
  });
}

export function renderAdvisory(container, { params }) {
  let activeTab = params.get('tab') === 'queries' ? 'queries' : 'playbooks';
  logger.info('advisor', 'hub_opened', { tab: activeTab });

  function draw() {
    const openCount = store.state.queries.filter((q) => q.status === 'Open').length;
    container.innerHTML = `
      <div class="stack-md">
        <div class="page-header">
          <div>
            <h2>Business Advisor Hub</h2>
            <p>Actionable investor &amp; founder playbooks, plus live Q&amp;A where Business Advisors resolve community queries.</p>
          </div>
          <div class="row-gap">
            <button class="btn btn-outline" id="btn-ask-query">${icon('message', 15)} Ask Query</button>
            <button class="btn btn-primary" id="btn-post-info">${icon('plus', 16)} Post Information</button>
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn ${activeTab === 'playbooks' ? 'active' : ''}" data-adv-tab="playbooks">Advisory Information (${store.state.advisoryInfo.length})</button>
          <button class="tab-btn ${activeTab === 'queries' ? 'active' : ''}" data-adv-tab="queries">Queries &amp; Solutions (${openCount} Open)</button>
        </div>

        ${
          activeTab === 'playbooks'
            ? `
          <div class="grid-3">
            ${store.state.advisoryInfo
              .map(
                (info) => `
              <article class="card card-hover deal-card">
                <div class="row-between">
                  <span class="badge badge-teal">${escapeHtml(info.category)}</span>
                  <span style="font-size:0.74rem;color:var(--ink-muted);">${escapeHtml(info.readTime)}</span>
                </div>
                <h4 class="deal-title">${escapeHtml(info.title)}</h4>
                <p style="font-size:0.84rem;flex:1;">${escapeHtml(info.summary)}</p>
                <div class="deal-footer">
                  <span>${escapeHtml(info.authorName)}</span>
                  <button class="btn btn-outline btn-sm" data-read-info="${info.id}">Read Guide</button>
                </div>
              </article>
            `
              )
              .join('')}
          </div>
        `
            : `
          <div class="stack-md">
            ${store.state.queries
              .map(
                (q) => `
              <article class="card stack-sm">
                <div class="row-between">
                  <div class="row-gap">
                    <span class="badge ${q.status === 'Answered' ? 'badge-success' : 'badge-warn'}">${escapeHtml(q.status)}</span>
                    <span class="badge badge-neutral">${escapeHtml(q.topic)}</span>
                  </div>
                  <span style="font-size:0.76rem;color:var(--ink-muted);">
                    Asked by <strong>${escapeHtml(q.askedBy)}</strong> (${escapeHtml(ROLES[q.askedRole]?.shortLabel || q.askedRole)}) &middot; ${formatRelativeDate(q.createdAt)}
                  </span>
                </div>
                <h4 style="font-family:var(--font-display);font-size:1.15rem;">${escapeHtml(q.question)}</h4>
                ${q.details ? `<p style="font-size:0.86rem;">${escapeHtml(q.details)}</p>` : ''}

                ${
                  q.status === 'Answered'
                    ? `
                  <div style="background:var(--brand-emerald-soft);border:1px solid #B5DFD6;border-radius:10px;padding:12px 14px;">
                    <div style="font-size:0.74rem;font-weight:700;color:var(--brand-emerald-dark);margin-bottom:4px;">
                      Advisor Solution &middot; ${escapeHtml(q.answeredBy)} (${formatRelativeDate(q.answeredAt)})
                    </div>
                    <p style="color:var(--ink-primary);font-size:0.86rem;">${escapeHtml(q.solution)}</p>
                  </div>
                `
                    : `
                  <form class="stack-sm" data-solve-form="${q.id}" style="margin-top:4px;">
                    <textarea name="solution" required placeholder="Post your advisor solution to resolve this query..." style="min-height:70px;"></textarea>
                    <div>
                      <button type="submit" class="btn btn-primary btn-sm">Post Solution</button>
                    </div>
                  </form>
                `
                }
              </article>
            `
              )
              .join('')}
          </div>
        `
        }
      </div>
    `;

    container.querySelectorAll('[data-adv-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.advTab;
        draw();
      });
    });
    container.querySelector('#btn-post-info').addEventListener('click', () => openPostInfoModal(() => { activeTab = 'playbooks'; draw(); }));
    container.querySelector('#btn-ask-query').addEventListener('click', () => openAskQueryModal(() => { activeTab = 'queries'; draw(); }));

    container.querySelectorAll('[data-read-info]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const info = store.state.advisoryInfo.find((i) => i.id === btn.dataset.readInfo);
        if (!info) return;
        logger.info('advisor', 'guide_read', { infoId: info.id });
        openDrawer({
          title: info.category,
          subtitle: `${info.authorName} • ${info.firm}`,
          bodyHtml: `
            <h3 style="font-family:var(--font-display);font-size:1.5rem;margin-bottom:10px;">${escapeHtml(info.title)}</h3>
            <p style="font-weight:500;margin-bottom:16px;">${escapeHtml(info.summary)}</p>
            <div class="divider"></div>
            <p style="white-space:pre-line;line-height:1.75;color:var(--ink-primary);">${escapeHtml(info.body)}</p>
          `,
        });
      });
    });

    container.querySelectorAll('[data-solve-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = form.querySelector('textarea[name="solution"]').value;
        const res = store.answerQuery(form.dataset.solveForm, text);
        if (res.ok) {
          showToast('Solution posted successfully!', 'success');
          draw();
        }
      });
    });
  }

  draw();
  if (params.get('action') === 'new-info') openPostInfoModal(draw);
}
