/**
 * VentureBridge — Investor Proposals & Mandate Directory
 * Lets investors post their investment thesis & contact form; founders browse & unlock.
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

function openPostProposalModal(onCreated) {
  const user = store.getCurrentUser();
  openModal({
    title: 'Post Investor Proposal / Mandate',
    subtitle: 'Tell entrepreneurs and co-investors where you want to deploy capital and how to reach you.',
    size: 'lg',
    bodyHtml: `
      <div id="inv-form-err"></div>
      <form id="post-inv-form" class="form-grid">
        <div class="field">
          <label for="inv-firm">Fund / Syndicate / Family Office *</label>
          <input id="inv-firm" type="text" required value="${escapeHtml(user.organization || '')}" placeholder="e.g. Horizon Angel Desk" />
        </div>
        <div class="field">
          <label for="inv-city">City / Base *</label>
          <input id="inv-city" type="text" required value="${escapeHtml(user.city || '')}" placeholder="e.g. Mumbai" />
        </div>
        <div class="field form-full">
          <label for="inv-title">Mandate Headline *</label>
          <input id="inv-title" type="text" required placeholder="e.g. Early-Stage Climate & B2B SaaS Thesis (2026)" />
        </div>
        <div class="field">
          <label for="inv-min">Minimum Check (INR ₹) *</label>
          <input id="inv-min" type="number" min="100000" step="100000" required placeholder="1500000" />
        </div>
        <div class="field">
          <label for="inv-max">Maximum Check (INR ₹) *</label>
          <input id="inv-max" type="number" min="200000" step="100000" required placeholder="20000000" />
        </div>
        <div class="field">
          <label for="inv-roi">Target Return / IRR</label>
          <input id="inv-roi" type="text" placeholder="e.g. 2.5x – 4x within 4 yrs" />
        </div>
        <div class="field">
          <label for="inv-syndicate">Capital Source / Pool</label>
          <input id="inv-syndicate" type="text" placeholder="e.g. 25 Co-investors / Personal Capital" />
        </div>
        <div class="field form-full">
          <label>Preferred Sectors</label>
          <div class="checkbox-chips">
            ${BUSINESS_CATEGORIES.map(
              (c, idx) => `<label class="checkbox-chip"><input type="checkbox" name="inv-sector" value="${c.id}" ${idx < 2 ? 'checked' : ''} /> ${escapeHtml(c.name.split('&')[0].trim())}</label>`
            ).join('')}
          </div>
        </div>
        <div class="field form-full">
          <label>Preferred Stages</label>
          <div class="checkbox-chips">
            ${FUNDING_STAGES.map(
              (s, idx) => `<label class="checkbox-chip"><input type="checkbox" name="inv-stage" value="${escapeHtml(s)}" ${idx === 1 ? 'checked' : ''} /> ${escapeHtml(s)}</label>`
            ).join('')}
          </div>
        </div>
        <div class="field form-full">
          <label for="inv-thesis">Investment Thesis *</label>
          <textarea id="inv-thesis" required placeholder="Describe the types of founders and businesses you back..."></textarea>
        </div>
        <div class="field form-full">
          <label for="inv-criteria">Selection Criteria / Traction Floor</label>
          <input id="inv-criteria" type="text" placeholder="e.g. Positive gross margin, ₹3L+ MRR, DPIIT registered" />
        </div>
        <div class="field">
          <label for="inv-email">Contact Email *</label>
          <input id="inv-email" type="email" required value="${escapeHtml(user.email)}" />
        </div>
        <div class="field">
          <label for="inv-phone">Contact Phone *</label>
          <input id="inv-phone" type="tel" required value="${escapeHtml(user.phone)}" />
        </div>
        <div class="form-full row-between" style="margin-top:6px;">
          <small style="color:var(--ink-muted);">Your contact details are fee-protected from cold spam.</small>
          <div class="row-gap">
            <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary">Publish Mandate</button>
          </div>
        </div>
      </form>
    `,
    onMount: (root, close) => {
      root.querySelector('#post-inv-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = root.querySelector('#inv-email').value.trim();
        const err = root.querySelector('#inv-form-err');
        const minV = Number(root.querySelector('#inv-min').value);
        const maxV = Number(root.querySelector('#inv-max').value);
        if (!isValidEmail(email)) {
          err.innerHTML = '<div class="form-error">Please enter a valid contact email.</div>';
          return;
        }
        if (maxV < minV) {
          err.innerHTML = '<div class="form-error">Maximum check must be greater than or equal to minimum check.</div>';
          return;
        }
        const sectors = [...root.querySelectorAll('input[name="inv-sector"]:checked')].map((el) => el.value);
        const stages = [...root.querySelectorAll('input[name="inv-stage"]:checked')].map((el) => el.value);

        const res = store.addInvestorProposal({
          firmName: root.querySelector('#inv-firm').value,
          city: root.querySelector('#inv-city').value,
          title: root.querySelector('#inv-title').value,
          ticketMin: minV,
          ticketMax: maxV,
          targetRoi: root.querySelector('#inv-roi').value,
          activeSyndicate: root.querySelector('#inv-syndicate').value,
          sectors,
          preferredStages: stages,
          thesis: root.querySelector('#inv-thesis').value,
          criteria: root.querySelector('#inv-criteria').value,
          contactEmail: email,
          contactPhone: root.querySelector('#inv-phone').value,
        });
        if (res.ok) {
          close();
          showToast('Investor mandate published to the network!', 'success');
          onCreated();
        }
      });
    },
  });
}

function openProposalDrawer(prop, { navigate, refresh }) {
  const user = store.getCurrentUser();
  const unlocked = canSeeContact(user, prop);
  logger.info('investors', 'proposal_viewed', { proposalId: prop.id, unlocked });

  openDrawer({
    title: prop.firmName,
    subtitle: `${prop.investorName} • ${prop.city}`,
    bodyHtml: `
      <div class="row-gap" style="margin-bottom:14px;">
        <span class="badge badge-brass">${escapeHtml(prop.activeSyndicate)}</span>
        <span class="badge badge-neutral">Posted ${formatRelativeDate(prop.createdAt)}</span>
      </div>
      <h4 style="font-family:var(--font-display);font-size:1.35rem;margin-bottom:14px;">${escapeHtml(prop.title)}</h4>

      <div class="deal-metrics" style="margin-bottom:18px;">
        <div><small>Min Ticket</small><strong>${formatINR(prop.ticketMin, { compact: true })}</strong></div>
        <div><small>Max Ticket</small><strong>${formatINR(prop.ticketMax, { compact: true })}</strong></div>
        <div><small>Target ROI</small><strong>${escapeHtml(prop.targetRoi.split(' ')[0])}</strong></div>
      </div>

      <div class="detail-section">
        <h5>Preferred Sectors</h5>
        <div class="row-gap">
          ${prop.sectors
            .map((id) => {
              const cat = BUSINESS_CATEGORIES.find((c) => c.id === id);
              return `<span class="badge badge-emerald">${escapeHtml(cat?.name || id)}</span>`;
            })
            .join('')}
        </div>
      </div>

      <div class="detail-section">
        <h5>Investment Thesis</h5>
        <p>${escapeHtml(prop.thesis)}</p>
      </div>
      <div class="detail-section">
        <h5>Screening Criteria</h5>
        <p>${escapeHtml(prop.criteria || 'Shared upon introduction.')}</p>
      </div>

      <div class="divider"></div>
      <div class="detail-section">
        <h5>Investor Contact Details</h5>
        <div class="contact-box ${unlocked ? 'unlocked' : ''}">
          <div class="row-between">
            <strong>${escapeHtml(prop.investorName)}</strong>
            <span class="badge ${unlocked ? 'badge-success' : 'badge-warn'}">${unlocked ? `${icon('unlock', 12)} Unlocked` : `${icon('lock', 12)} Fee-Protected`}</span>
          </div>
          <div class="contact-line">${icon('mail', 14)} ${escapeHtml(unlocked ? prop.contactEmail : maskEmail(prop.contactEmail))}</div>
          <div class="contact-line">${icon('phone', 14)} ${escapeHtml(unlocked ? prop.contactPhone : maskPhone(prop.contactPhone))}</div>
          ${
            unlocked
              ? `<button class="btn btn-primary btn-sm" id="drawer-msg-inv" style="margin-top:6px;">${icon('message', 14)} Send Pitch Message</button>`
              : `
                <p style="font-size:0.78rem;color:var(--ink-secondary);margin-top:4px;">
                  Spend <strong>1 connect credit</strong> (balance: ${user.credits || 0}) to unlock direct investor contact.
                </p>
                <div class="row-gap" style="margin-top:6px;">
                  <button class="btn btn-brass btn-sm" id="drawer-unlock-inv">${icon('unlock', 14)} Unlock Contact (1 Credit)</button>
                  <button class="btn btn-outline btn-sm" id="drawer-inv-billing">Top Up Credits</button>
                </div>
              `
          }
        </div>
      </div>
    `,
    onMount: (root, close) => {
      root.querySelector('#drawer-unlock-inv')?.addEventListener('click', () => {
        const res = store.recordUnlock(prop.id, prop.firmName);
        if (!res.ok) {
          showToast(res.error, 'warn');
          close();
          navigate('#/billing');
          return;
        }
        showToast(`Unlocked contact for ${prop.firmName}!`, 'success');
        close();
        refresh();
        openProposalDrawer(prop, { navigate, refresh });
      });
      root.querySelector('#drawer-inv-billing')?.addEventListener('click', () => {
        close();
        navigate('#/billing');
      });
      root.querySelector('#drawer-msg-inv')?.addEventListener('click', () => {
        const res = store.startOrOpenThread({
          targetUserId: prop.ownerId,
          subject: `Pitch Introduction — ${prop.firmName}`,
          entityType: 'investor',
          entityId: prop.id,
        });
        if (res.ok) {
          close();
          navigate(`#/messages?thread=${res.thread.id}`);
        }
      });
    },
  });
}

export function renderInvestors(container, { params, navigate }) {
  const user = store.getCurrentUser();
  let search = '';
  let sector = 'all';

  function renderGrid() {
    const q = search.trim().toLowerCase();
    const list = store.state.investorProposals.filter((p) => {
      if (sector !== 'all' && !p.sectors.includes(sector)) return false;
      if (!q) return true;
      return (
        p.firmName.toLowerCase().includes(q) ||
        p.investorName.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.thesis.toLowerCase().includes(q)
      );
    });

    const grid = container.querySelector('#investors-grid');
    if (!list.length) {
      grid.innerHTML = emptyState({
        iconName: 'briefcase',
        title: 'No investor mandates match',
        description: 'Try a different sector filter or publish a new investor proposal.',
      });
      return;
    }

    grid.innerHTML = list
      .map((prop) => {
        const unlocked = canSeeContact(user, prop);
        return `
          <article class="card card-hover deal-card">
            <div class="deal-header">
              <div>
                <div class="deal-company" style="color:var(--brand-brass);">${escapeHtml(prop.firmName)}</div>
                <h4 class="deal-title">${escapeHtml(prop.title)}</h4>
              </div>
              <span class="badge badge-brass">${escapeHtml(prop.activeSyndicate)}</span>
            </div>
            <p style="font-size:0.84rem;">${escapeHtml(prop.thesis)}</p>
            <div class="row-gap">
              ${prop.sectors
                .map((s) => `<span class="badge badge-neutral">${escapeHtml(BUSINESS_CATEGORIES.find((c) => c.id === s)?.name.split('&')[0].trim() || s)}</span>`)
                .join('')}
            </div>
            <div class="deal-metrics">
              <div><small>Check Range</small><strong>${formatINR(prop.ticketMin, { compact: true })}–${formatINR(prop.ticketMax, { compact: true })}</strong></div>
              <div><small>Stage</small><strong>${escapeHtml(prop.preferredStages[0] || 'Any')}</strong></div>
              <div><small>Target ROI</small><strong>${escapeHtml(prop.targetRoi.split(' ')[0])}</strong></div>
            </div>
            <div class="deal-footer">
              <span>${escapeHtml(prop.investorName)} &bull; ${escapeHtml(prop.city)}</span>
              <button class="btn ${unlocked ? 'btn-outline' : 'btn-dark'} btn-sm" data-open-prop="${prop.id}">
                ${unlocked ? 'View Mandate' : 'Connect'}
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-open-prop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prop = store.state.investorProposals.find((p) => p.id === btn.dataset.openProp);
        if (prop) openProposalDrawer(prop, { navigate, refresh: renderGrid });
      });
    });
  }

  container.innerHTML = `
    <div class="stack-md">
      <div class="page-header">
        <div>
          <h2>Investor Proposals &amp; Mandates</h2>
          <p>Active angels, family offices, and micro-VCs sharing their investment intentions and check sizes.</p>
        </div>
        <button class="btn btn-primary" id="btn-post-proposal">${icon('plus', 16)} Post Investor Proposal</button>
      </div>

      <div class="filter-bar">
        <div class="search-box">
          ${icon('search', 16)}
          <input id="inv-search" type="text" placeholder="Search fund, investor, or thesis..." />
        </div>
        <select id="inv-sector-filter" style="width:auto;min-width:190px;">
          <option value="all">All Sectors</option>
          ${BUSINESS_CATEGORIES.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}
        </select>
      </div>

      <div class="grid-2" id="investors-grid"></div>
    </div>
  `;

  container.querySelector('#inv-search').addEventListener('input', (e) => {
    search = e.target.value;
    renderGrid();
  });
  container.querySelector('#inv-sector-filter').addEventListener('change', (e) => {
    sector = e.target.value;
    renderGrid();
  });
  container.querySelector('#btn-post-proposal').addEventListener('click', () => {
    openPostProposalModal(() => renderGrid());
  });

  renderGrid();

  if (params.get('action') === 'new') {
    openPostProposalModal(() => renderGrid());
  }
}
