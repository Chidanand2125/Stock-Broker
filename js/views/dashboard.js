/**
 * VentureBridge — Role-Tailored Dashboard Overview
 */

import { findPlanById } from '../billing.js';
import { BUSINESS_CATEGORIES, ROLES } from '../config.js';
import { logger } from '../logger.js';
import { store } from '../store.js';
import { computeMatchScore, escapeHtml, formatINR, formatRelativeDate, icon } from '../utils.js';

export function renderDashboard(container, { navigate }) {
  const user = store.getCurrentUser();
  const roleInfo = ROLES[user.role] || ROLES.user;
  const plan = findPlanById(user.planId);
  const stats = store.getStats();

  const myThreads = store.state.messageThreads.filter((t) => t.participants.includes(user.id));
  const recentLogs = logger.getAll().slice(0, 5);

  const primaryActions = {
    investor: [
      { label: 'Post Investor Proposal', route: '#/investors?action=new', style: 'btn-primary' },
      { label: 'Browse Business Ideas', route: '#/ideas', style: 'btn-outline' },
      { label: 'Open Investor Lounge', route: '#/lounge', style: 'btn-outline' },
    ],
    business: [
      { label: 'Post Business Idea', route: '#/ideas?action=new', style: 'btn-primary' },
      { label: 'Find Active Investors', route: '#/investors', style: 'btn-outline' },
      { label: 'Explore Banker Loans', route: '#/loans', style: 'btn-outline' },
    ],
    banker: [
      { label: 'Post Loan Details', route: '#/loans?action=new', style: 'btn-primary' },
      { label: 'View Growing Companies', route: '#/ideas', style: 'btn-outline' },
    ],
    advisor: [
      { label: 'Post Advisory Info', route: '#/advisory?action=new-info', style: 'btn-primary' },
      { label: `Answer Queries (${stats.openQueriesCount})`, route: '#/advisory?tab=queries', style: 'btn-outline' },
    ],
    user: [
      { label: 'View Business Categories', route: '#/categories', style: 'btn-primary' },
      { label: 'Ask a Business Advisor', route: '#/advisory?tab=queries', style: 'btn-outline' },
    ],
  }[user.role] || [];

  // Smart matching preview for investors & founders
  const myMandate = store.state.investorProposals.find((p) => p.ownerId === user.id) || store.state.investorProposals[0];
  const recommendedIdeas = [...store.state.ideas]
    .map((idea) => ({ idea, score: computeMatchScore(idea, myMandate) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  container.innerHTML = `
    <div class="stack-lg">
      <div class="card card-obsidian" style="padding:26px 28px;">
        <div class="row-between" style="align-items:flex-start;">
          <div>
            <div class="row-gap" style="margin-bottom:10px;">
              <span class="badge ${roleInfo.badgeClass}">${escapeHtml(roleInfo.label)}</span>
              <span class="badge" style="background:rgba(255,255,255,0.12);color:#fff;">${escapeHtml(plan.name)} Plan</span>
            </div>
            <h2 style="color:#fff;font-size:1.9rem;margin-bottom:6px;">Good to see you, ${escapeHtml(user.name.split(' ')[0])}</h2>
            <p style="color:#B4C5BF;max-width:600px;">${escapeHtml(roleInfo.description)}</p>
          </div>
          <div class="row-gap">
            ${primaryActions
              .map(
                (a) => `<button class="btn ${a.style === 'btn-outline' ? 'btn-outline' : 'btn-primary'}" style="${a.style === 'btn-outline' ? 'background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.2);' : ''}" data-nav="${a.route}">${escapeHtml(a.label)}</button>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="grid-4">
        <div class="card kpi-card">
          <div class="kpi-label">Active Business Pitches</div>
          <div class="kpi-value">${stats.ideasCount}</div>
          <div class="kpi-sub">${formatINR(stats.totalAsk, { compact: true })} total seek</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Investor Proposals</div>
          <div class="kpi-value">${stats.investorsCount}</div>
          <div class="kpi-sub">${formatINR(stats.totalCapital, { compact: true })} combined max ticket</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Unlock Credits</div>
          <div class="kpi-value">${user.credits || 0}</div>
          <div class="kpi-sub">${(user.unlockedIds || []).length} contacts unlocked &bull; <a href="#/billing" style="color:var(--brand-emerald);font-weight:600;">Top up</a></div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Active Conversations</div>
          <div class="kpi-value">${myThreads.length}</div>
          <div class="kpi-sub">${stats.openQueriesCount} open advisor queries</div>
        </div>
      </div>

      <div class="grid-2" style="align-items:start;">
        <div class="card stack-sm">
          <div class="row-between">
            <h4>Top Deal Matches</h4>
            <button class="btn btn-ghost btn-sm" data-nav="#/ideas">View all ${icon('arrowRight', 13)}</button>
          </div>
          ${recommendedIdeas
            .map(({ idea, score }) => {
              const cat = BUSINESS_CATEGORIES.find((c) => c.id === idea.category);
              return `
              <div style="padding:12px;border:1px solid var(--border);border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer;" data-nav="#/ideas?open=${idea.id}">
                <div style="min-width:0;">
                  <div style="font-size:0.72rem;font-weight:700;color:var(--brand-emerald);text-transform:uppercase;">${escapeHtml(idea.companyName)} &bull; ${escapeHtml(cat?.name || idea.category)}</div>
                  <div style="font-weight:600;color:var(--ink-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(idea.title)}</div>
                  <div style="font-size:0.76rem;color:var(--ink-muted);">Ask ${formatINR(idea.fundingAsk, { compact: true })} &bull; ${idea.equityOffered}% equity &bull; ${escapeHtml(idea.stage)}</div>
                </div>
                <span class="badge badge-brass tabular">${score}% match</span>
              </div>
            `;
            })
            .join('')}
        </div>

        <div class="stack-md">
          <div class="card stack-sm">
            <div class="row-between">
              <h4>Your Role Capabilities</h4>
              <span class="badge ${roleInfo.badgeClass}">${escapeHtml(roleInfo.shortLabel)}</span>
            </div>
            <ul class="feature-list">
              ${roleInfo.capabilities.map((c) => `<li>${icon('check', 15)}<span>${escapeHtml(c)}</span></li>`).join('')}
            </ul>
          </div>

          <div class="card stack-sm">
            <div class="row-between">
              <h4>Recent Audit Activity</h4>
              <button class="btn btn-ghost btn-sm" data-nav="#/logs">Open Logs ${icon('arrowRight', 13)}</button>
            </div>
            ${
              recentLogs.length
                ? recentLogs
                    .map(
                      (log) => `
                  <div class="row-between" style="font-size:0.8rem;padding:6px 0;border-bottom:1px solid var(--border);">
                    <span><strong class="mono">${escapeHtml(log.module)}</strong> &middot; ${escapeHtml(log.action)}</span>
                    <span style="color:var(--ink-muted);font-size:0.74rem;">${formatRelativeDate(log.timestamp)}</span>
                  </div>
                `
                    )
                    .join('')
                : '<p style="font-size:0.82rem;color:var(--ink-muted);">No actions logged yet.</p>'
            }
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => navigate(el.dataset.nav));
  });
}
