/**
 * VentureBridge — Business Categories Directory (User, Investor & Founder module)
 */

import { BUSINESS_CATEGORIES } from '../config.js';
import { logger } from '../logger.js';
import { store } from '../store.js';
import { escapeHtml, formatINR, icon } from '../utils.js';

export function renderCategories(container, { navigate }) {
  logger.info('categories', 'view_opened');

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h2>Business Categories</h2>
          <p>Explore sector benchmarks, active startup pitches, and matching investor mandates across India.</p>
        </div>
        <button class="btn btn-primary" id="cat-view-all-ideas">Browse All Pitches ${icon('arrowRight', 15)}</button>
      </div>

      <div class="grid-4">
        ${BUSINESS_CATEGORIES.map((cat) => {
          const ideas = store.state.ideas.filter((i) => i.category === cat.id);
          const investors = store.state.investorProposals.filter((p) => p.sectors.includes(cat.id));
          const askTotal = ideas.reduce((s, i) => s + Number(i.fundingAsk || 0), 0);

          return `
            <div class="card card-hover category-card" data-open-cat="${cat.id}">
              <div class="category-card-top">
                <div class="role-icon">${icon(cat.icon, 20)}</div>
                <span class="badge badge-emerald">${ideas.length} Pitch${ideas.length === 1 ? '' : 'es'}</span>
              </div>
              <h4 style="margin-top:4px;">${escapeHtml(cat.name)}</h4>
              <p>${escapeHtml(cat.description)}</p>
              <div style="font-size:0.76rem;color:var(--ink-secondary);margin-top:6px;">
                Active Ask: <strong class="mono">${askTotal > 0 ? formatINR(askTotal, { compact: true }) : '—'}</strong> &bull;
                <strong>${investors.length}</strong> Investor${investors.length === 1 ? '' : 's'}
              </div>
              <div class="category-meta">
                <span>Avg: <strong>${escapeHtml(cat.avgTicket)}</strong></span>
                <span>${escapeHtml(cat.benchmarkRoi)}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  container.querySelector('#cat-view-all-ideas').addEventListener('click', () => navigate('#/ideas'));
  container.querySelectorAll('[data-open-cat]').forEach((card) => {
    card.addEventListener('click', () => {
      const catId = card.dataset.openCat;
      logger.info('categories', 'category_selected', { category: catId });
      navigate(`#/ideas?cat=${catId}`);
    });
  });
}
