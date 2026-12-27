/**
 * VentureBridge — Business Ideas / Proposals Module
 * Includes search/sector/stage filtering, Detail Drawer with Gated Contact Unlock,
 * and "Post Business Idea" pitch form (with contact info) for Entrepreneurs.
 */

import { canSeeContact } from '../billing.js';
import { BUSINESS_CATEGORIES, FUNDING_STAGES } from '../config.js';
import { logger } from '../logger.js';
import { store } from '../store.js';
import { emptyState, openDrawer, openModal, showToast } from '../ui-components.js';
import {
  escapeHtml,
  formatINR,
  formatRelativeDate,
  icon,
  isValidEmail,
  maskEmail,
  maskPhone,
} from '../utils.js';

function openPostIdeaModal(onCreated) {
  const user = store.getCurrentUser();
  openModal({
    title: 'Post Business Idea / Pitch Form',
    subtitle: 'Share your venture opportunity, funding requirements, and contact details with investors.',
    size: 'lg',
    bodyHtml: `
      <div id="idea-form-err"></div>
      <form id="post-idea-form" class="form-grid">
        <div class="field">
          <label for="idea-company">Company / Venture Name *</label>
          <input id="idea-company" type="text" required placeholder="e.g. BharatGrid Robotics" />
        </div>
        <div class="field">
          <label for="idea-category">Business Category *</label>
          <select id="idea-category">
            ${BUSINESS_CATEGORIES.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field form-full">
          <label for="idea-title">Pitch Headline *</label>
          <input id="idea-title" type="text" required placeholder="e.g. Automated Warehouse Sorting Robots for Tier-2 Fulfillment Centers" />
        </div>
        <div class="field">
          <label for="idea-stage">Funding Stage *</label>
          <select id="idea-stage">
            ${FUNDING_STAGES.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="idea-city">Location / City *</label>
          <input id="idea-city" type="text" required value="${escapeHtml(user.city || '')}" placeholder="e.g. Bengaluru, Karnataka" />
        </div>
        <div class="field">
          <label for="idea-ask">Funding Ask (INR ₹) *</label>
          <input id="idea-ask" type="number" min="100000" step="50000" required placeholder="e.g. 10000000" />
        </div>
        <div class="field">
          <label for="idea-equity">Equity Offered (%) *</label>
          <input id="idea-equity" type="number" min="1" max="80" step="0.5" required placeholder="e.g. 12" />
        </div>
        <div class="field">
          <label for="idea-min">Min. Investor Ticket (INR ₹)</label>
          <input id="idea-min" type="number" min="50000" step="50000" placeholder="e.g. 1000000" />
        </div>
        <div class="field">
          <label for="idea-roi">Expected ROI / Horizon</label>
          <input id="idea-roi" type="text" placeholder="e.g. 3.0x in 36 months" />
        </div>
        <div class="field form-full">
          <label for="idea-summary">One-Line Summary *</label>
          <input id="idea-summary" type="text" required placeholder="Concise overview shown on the investor deal card" />
        </div>
        <div class="field form-full">
          <label for="idea-problem">Problem Statement *</label>
          <textarea id="idea-problem" required placeholder="What market gap or customer pain point are you solving?"></textarea>
        </div>
        <div class="field form-full">
          <label for="idea-solution">Solution &amp; Business Model *</label>
          <textarea id="idea-solution" required placeholder="How do you solve it and generate revenue?"></textarea>
        </div>
        <div class="field form-full">
          <label for="idea-traction">Current Traction / Annual Revenue</label>
          <input id="idea-traction" type="text" placeholder="e.g. 12 paying pilots • ₹5 L MRR • 38% MoM growth" />
        </div>
        <div class="field">
          <label for="idea-email">Contact Email *</label>
          <input id="idea-email" type="email" required value="${escapeHtml(user.email)}" />
        </div>
        <div class="field">
          <label for="idea-phone">Contact Phone *</label>
          <input id="idea-phone" type="tel" required value="${escapeHtml(user.phone)}" />
        </div>
        <div class="form-full row-between" style="margin-top:6px;">
          <small style="color:var(--ink-muted);">Your email &amp; phone remain masked until an investor unlocks contact via fee/credit.</small>
          <div class="row-gap">
            <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary">Publish Pitch</button>
          </div>
        </div>
      </form>
    `,
    onMount: (root, close) => {
      root.querySelector('#post-idea-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = root.querySelector('#idea-email').value.trim();
        const err = root.querySelector('#idea-form-err');
        if (!isValidEmail(email)) {
          err.innerHTML = '<div class="form-error">Please enter a valid contact email.</div>';
          return;
        }
        const res = store.addIdea({
          companyName: root.querySelector('#idea-company').value,
          category: root.querySelector('#idea-category').value,
          title: root.querySelector('#idea-title').value,
          stage: root.querySelector('#idea-stage').value,
          city: root.querySelector('#idea-city').value,
          fundingAsk: root.querySelector('#idea-ask').value,
          equityOffered: root.querySelector('#idea-equity').value,
          minInvestment: root.querySelector('#idea-min').value,
          projectedRoi: root.querySelector('#idea-roi').value,
          summary: root.querySelector('#idea-summary').value,
          problem: root.querySelector('#idea-problem').value,
          solution: root.querySelector('#idea-solution').value,
          traction: root.querySelector('#idea-traction').value,
          contactEmail: email,
          contactPhone: root.querySelector('#idea-phone').value,
        });
        if (res.ok) {
          close();
          showToast('Business idea published to the investor feed!', 'success');
          onCreated();
        } else {
          err.innerHTML = `<div class="form-error">${escapeHtml(res.error)}</div>`;
        }
      });
    },
  });
}

function openIdeaDrawer(idea, { navigate, refresh }) {
  const user = store.getCurrentUser();
  const cat = BUSINESS_CATEGORIES.find((c) => c.id === idea.category);
  const unlocked = canSeeContact(user, idea);
  logger.info('ideas', 'proposal_viewed', { ideaId: idea.id, unlocked });

  openDrawer({
    title: idea.companyName,
    subtitle: `${cat?.name || idea.category} • ${idea.stage} • ${idea.city}`,
    bodyHtml: `
      <div class="row-gap" style="margin-bottom:14px;">
        <span class="badge ${idea.status === 'Verified' ? 'badge-success' : 'badge-emerald'}">${escapeHtml(idea.status)}</span>
        <span class="badge badge-neutral">Posted ${formatRelativeDate(idea.createdAt)}</span>
      </div>
      <h4 style="font-family:var(--font-display);font-size:1.35rem;margin-bottom:14px;">${escapeHtml(idea.title)}</h4>

      <div class="deal-metrics" style="margin-bottom:18px;">
        <div><small>Funding Ask</small><strong>${formatINR(idea.fundingAsk, { compact: true })}</strong></div>
        <div><small>Equity Offered</small><strong>${escapeHtml(idea.equityOffered)}%</strong></div>
        <div><small>Min Ticket</small><strong>${idea.minInvestment ? formatINR(idea.minInvestment, { compact: true }) : 'Flexible'}</strong></div>
      </div>

      <div class="detail-section">
        <h5>Expected Return Profile</h5>
        <p><strong>${escapeHtml(idea.projectedRoi || 'Discussed during diligence')}</strong></p>
      </div>
      <div class="detail-section">
        <h5>Problem Statement</h5>
        <p>${escapeHtml(idea.problem)}</p>
      </div>
      <div class="detail-section">
        <h5>Solution &amp; Business Model</h5>
        <p>${escapeHtml(idea.solution)}</p>
      </div>
      ${
        idea.traction
          ? `<div class="detail-section"><h5>Traction &amp; Metrics</h5><p>${escapeHtml(idea.traction)}</p></div>`
          : ''
      }

      <div class="divider"></div>
      <div class="detail-section">
        <h5>Founder Contact Details</h5>
        <div class="contact-box ${unlocked ? 'unlocked' : ''}">
          <div class="row-between">
            <strong>${escapeHtml(idea.founderName)}</strong>
            <span class="badge ${unlocked ? 'badge-success' : 'badge-warn'}">
              ${unlocked ? `${icon('unlock', 12)} Unlocked` : `${icon('lock', 12)} Fee-Protected`}
            </span>
          </div>
          <div class="contact-line">${icon('mail', 14)} ${escapeHtml(unlocked ? idea.contactEmail : maskEmail(idea.contactEmail))}</div>
          <div class="contact-line">${icon('phone', 14)} ${escapeHtml(unlocked ? idea.contactPhone : maskPhone(idea.contactPhone))}</div>

          ${
            unlocked
              ? `
                <button class="btn btn-primary btn-sm" id="drawer-msg-founder" style="margin-top:6px;">
                  ${icon('message', 14)} Message Founder Directly
                </button>
              `
              : `
                <p style="font-size:0.78rem;color:var(--ink-secondary);margin-top:4px;">
                  Unlocking uses <strong>1 connect credit</strong> (you have ${user.credits || 0}) so founders only receive serious inquiries.
                </p>
                <div class="row-gap" style="margin-top:6px;">
                  <button class="btn btn-brass btn-sm" id="drawer-unlock-idea">
                    ${icon('unlock', 14)} Unlock Contact (1 Credit)
                  </button>
                  <button class="btn btn-outline btn-sm" id="drawer-buy-credits">Buy Credits</button>
                </div>
              `
          }
        </div>
      </div>
    `,
    onMount: (root, close) => {
      root.querySelector('#drawer-unlock-idea')?.addEventListener('click', () => {
        const res = store.recordUnlock(idea.id, idea.companyName);
        if (!res.ok) {
          showToast(res.error, 'warn');
          close();
          navigate('#/billing');
          return;
        }
        showToast(`Contact unlocked for ${idea.companyName}!`, 'success');
        close();
        refresh();
        openIdeaDrawer(idea, { navigate, refresh });
      });

      root.querySelector('#drawer-buy-credits')?.addEventListener('click', () => {
        close();
        navigate('#/billing');
      });

      root.querySelector('#drawer-msg-founder')?.addEventListener('click', () => {
        const res = store.startOrOpenThread({
          targetUserId: idea.ownerId,
          subject: `${idea.companyName} — Investment Inquiry`,
          entityType: 'idea',
          entityId: idea.id,
        });
        if (res.ok) {
          close();
          navigate(`#/messages?thread=${res.thread.id}`);
        }
      });
    },
  });
}

export function renderIdeas(container, { params, navigate }) {
  const user = store.getCurrentUser();
  let search = '';
  let category = params.get('cat') || 'all';
  let stage = 'all';

  function filteredIdeas() {
    const q = search.trim().toLowerCase();
    return store.state.ideas.filter((idea) => {
      if (category !== 'all' && idea.category !== category) return false;
      if (stage !== 'all' && idea.stage !== stage) return false;
      if (!q) return true;
      return (
        idea.companyName.toLowerCase().includes(q) ||
        idea.title.toLowerCase().includes(q) ||
        idea.summary.toLowerCase().includes(q) ||
        idea.city.toLowerCase().includes(q)
      );
    });
  }

  function renderGrid() {
    const list = filteredIdeas();
    const grid = container.querySelector('#ideas-grid');
    if (!list.length) {
      grid.innerHTML = emptyState({
        iconName: 'lightbulb',
        title: 'No matching business proposals',
        description: 'Try clearing your category or search filters, or publish a new startup pitch.',
        actionHtml: '<button class="btn btn-outline btn-sm" id="reset-idea-filters">Reset Filters</button>',
      });
      grid.querySelector('#reset-idea-filters')?.addEventListener('click', () => {
        search = '';
        category = 'all';
        stage = 'all';
        container.querySelector('#idea-search').value = '';
        container.querySelector('#idea-cat-filter').value = 'all';
        container.querySelector('#idea-stage-filter').value = 'all';
        renderGrid();
      });
      return;
    }

    grid.innerHTML = list
      .map((idea) => {
        const cat = BUSINESS_CATEGORIES.find((c) => c.id === idea.category);
        const unlocked = canSeeContact(user, idea);
        return `
          <article class="card card-hover deal-card">
            <div class="deal-header">
              <div>
                <div class="deal-company">${escapeHtml(idea.companyName)}</div>
                <h4 class="deal-title">${escapeHtml(idea.title)}</h4>
              </div>
              <span class="badge ${idea.status === 'Verified' ? 'badge-success' : 'badge-neutral'}">${escapeHtml(idea.stage)}</span>
            </div>
            <p style="font-size:0.84rem;">${escapeHtml(idea.summary)}</p>
            <div class="deal-metrics">
              <div><small>Funding Ask</small><strong>${formatINR(idea.fundingAsk, { compact: true })}</strong></div>
              <div><small>Equity</small><strong>${escapeHtml(idea.equityOffered)}%</strong></div>
              <div><small>ROI Goal</small><strong>${escapeHtml((idea.projectedRoi || 'TBD').split(' ')[0])}</strong></div>
            </div>
            <div class="deal-footer">
              <span>${escapeHtml(cat?.name || idea.category)} &bull; ${escapeHtml(idea.city)}</span>
              <button class="btn ${unlocked ? 'btn-outline' : 'btn-primary'} btn-sm" data-open-idea="${idea.id}">
                ${unlocked ? 'View Pitch' : 'Review & Unlock'}
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-open-idea]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idea = store.state.ideas.find((i) => i.id === btn.dataset.openIdea);
        if (idea) openIdeaDrawer(idea, { navigate, refresh: () => renderIdeas(container, { params: new URLSearchParams(), navigate }) });
      });
    });
  }

  container.innerHTML = `
    <div class="stack-md">
      <div class="page-header">
        <div>
          <h2>Business Ideas &amp; Proposals</h2>
          <p>Vetted entrepreneur pitches seeking direct venture funding, mentorship, or blended debt.</p>
        </div>
        <button class="btn btn-primary" id="btn-post-idea">${icon('plus', 16)} Post Business Idea</button>
      </div>

      <div class="filter-bar">
        <div class="search-box">
          ${icon('search', 16)}
          <input id="idea-search" type="text" placeholder="Search company, idea, or city..." />
        </div>
        <select id="idea-cat-filter" style="width:auto;min-width:185px;">
          <option value="all">All Categories</option>
          ${BUSINESS_CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === category ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
        </select>
        <select id="idea-stage-filter" style="width:auto;min-width:155px;">
          <option value="all">All Stages</option>
          ${FUNDING_STAGES.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
        </select>
      </div>

      <div class="grid-2" id="ideas-grid"></div>
    </div>
  `;

  container.querySelector('#idea-search').addEventListener('input', (e) => {
    search = e.target.value;
    renderGrid();
  });
  container.querySelector('#idea-cat-filter').addEventListener('change', (e) => {
    category = e.target.value;
    renderGrid();
  });
  container.querySelector('#idea-stage-filter').addEventListener('change', (e) => {
    stage = e.target.value;
    renderGrid();
  });
  container.querySelector('#btn-post-idea').addEventListener('click', () => {
    openPostIdeaModal(() => renderGrid());
  });

  renderGrid();

  // Deep-link triggers from dashboard
  if (params.get('action') === 'new') {
    openPostIdeaModal(() => renderGrid());
  } else if (params.get('open')) {
    const target = store.state.ideas.find((i) => i.id === params.get('open'));
    if (target) openIdeaDrawer(target, { navigate, refresh: renderGrid });
  }
}
