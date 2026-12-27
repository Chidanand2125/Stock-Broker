/**
 * VentureBridge — Public Landing Page
 * Introduces the two-sided private network, 5 role modules, categories, and transparent pricing.
 */

import { APP_NAME, BUSINESS_CATEGORIES, PLATFORM_FEE_NOTE, PRICING_PLANS, ROLES } from '../config.js';
import { store } from '../store.js';
import { escapeHtml, formatINR, icon } from '../utils.js';

function brandMarkSvg() {
  return `<span class="brand-mark"><svg width="18" height="18" viewBox="0 0 32 32" fill="none"><path d="M5 23L13 9l5 10 9-12" stroke="#D8B36A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
}

export function renderLanding(container, { navigate, demoLogin }) {
  const stats = store.getStats();
  const topIdeas = store.state.ideas.slice(0, 2);

  let pricingSide = 'investor';

  function renderPricingCards() {
    const plans = PRICING_PLANS[pricingSide] || PRICING_PLANS.investor;
    return plans
      .map(
        (plan) => `
      <div class="card pricing-card ${plan.featured ? 'featured' : ''}">
        <div class="row-between">
          <h4>${escapeHtml(plan.name)}</h4>
          ${plan.featured ? '<span class="badge badge-emerald">Recommended</span>' : ''}
        </div>
        <div class="pricing-price">${plan.price === 0 ? 'Free' : formatINR(plan.price)} <span>${plan.price === 0 ? '' : escapeHtml(plan.period)}</span></div>
        <p style="font-size:0.84rem;">${escapeHtml(plan.description)}</p>
        <div class="divider" style="margin:6px 0;"></div>
        <ul class="feature-list">
          ${plan.features.map((f) => `<li>${icon('check', 15)}<span>${escapeHtml(f)}</span></li>`).join('')}
        </ul>
        <button class="btn ${plan.featured ? 'btn-primary' : 'btn-outline'} btn-block" data-go-auth="${pricingSide === 'investor' ? 'investor' : 'business'}">
          Get Started as ${pricingSide === 'investor' ? 'Investor' : 'Founder'}
        </button>
      </div>
    `
      )
      .join('');
  }

  container.innerHTML = `
    <header class="landing-nav">
      <div class="landing-nav-inner">
        <a href="#/" class="brand">${brandMarkSvg()}<span>${APP_NAME}<span class="brand-sub">Capital Network</span></span></a>
        <nav class="landing-links">
          <a href="#how-it-works">Modules</a>
          <a href="#categories">Categories</a>
          <a href="#pricing">Pricing</a>
          <a href="#lounge-preview">Investor Lounge</a>
        </nav>
        <div class="landing-actions">
          <button class="btn btn-ghost btn-sm" data-go-auth-tab="login">Sign In</button>
          <button class="btn btn-dark btn-sm" data-go-auth-tab="register">Join Network</button>
        </div>
      </div>
    </header>

    <section class="hero">
      <div class="container hero-grid">
        <div>
          <div class="hero-eyebrow">${icon('trending', 13)} Private Marketing Network &bull; India</div>
          <h1>Bridge idle capital into <em>venture-backed</em> Indian companies.</h1>
          <p class="hero-lead">
            Instead of letting surplus savings sit exclusively in fixed deposits or gold, connect directly with vetted entrepreneurs, co-investors, bankers, and business advisors on one disciplined platform.
          </p>
          <div class="hero-cta-row">
            <button class="btn btn-primary btn-lg" data-go-auth="investor">I'm an Investor ${icon('arrowRight', 16)}</button>
            <button class="btn btn-outline btn-lg" data-go-auth="business">I'm Raising Capital</button>
          </div>
          <div class="hero-trust">
            <span>${icon('shield', 14)} Role-gated &amp; audited</span>
            <span>${icon('creditcard', 14)} Fee-backed quality on both sides</span>
            <span>${icon('terminal', 14)} Firebase &amp; full action logs</span>
          </div>
        </div>

        <div class="hero-panel">
          <div class="hero-panel-top">
            <span class="hero-panel-title">Live Deal Flow Snapshot</span>
            <span class="live-chip">${stats.ideasCount} Active Pitches</span>
          </div>

          ${topIdeas
            .map(
              (idea, idx) => `
            <div class="match-preview">
              <div class="match-preview-row">
                <div>
                  <div style="font-size:0.72rem;color:#7CE0C8;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">${escapeHtml(idea.companyName)}</div>
                  <div style="font-family:var(--font-display);font-size:1rem;color:#fff;margin-top:2px;">${escapeHtml(idea.title)}</div>
                </div>
                <span class="match-score">${idx === 0 ? '94% Match' : '89% Match'}</span>
              </div>
              <div class="match-metrics">
                <div><small>Funding Ask</small><strong>${formatINR(idea.fundingAsk, { compact: true })}</strong></div>
                <div><small>Equity</small><strong>${escapeHtml(idea.equityOffered)}%</strong></div>
                <div><small>Target ROI</small><strong>${escapeHtml(idea.projectedRoi.split(' ')[0])}</strong></div>
              </div>
            </div>
          `
            )
            .join('')}

          <div class="demo-switcher-inline">
            <p>Instant interactive preview — jump in as any role (zero signup):</p>
            <div class="demo-chip-row">
              <button class="demo-chip" data-demo-role="investor">Investor</button>
              <button class="demo-chip" data-demo-role="business">Entrepreneur</button>
              <button class="demo-chip" data-demo-role="banker">Banker</button>
              <button class="demo-chip" data-demo-role="advisor">Advisor</button>
              <button class="demo-chip" data-demo-role="user">Explorer</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="metrics-strip">
      <div class="container metrics-strip-grid">
        <div class="metric-item">
          <div class="metric-val">${formatINR(stats.totalAsk, { compact: true })}</div>
          <div class="metric-lbl">Active founder funding asks</div>
        </div>
        <div class="metric-item">
          <div class="metric-val">${formatINR(stats.totalCapital, { compact: true })}</div>
          <div class="metric-lbl">Deployable investor mandate capacity</div>
        </div>
        <div class="metric-item">
          <div class="metric-val">${stats.loansCount}</div>
          <div class="metric-lbl">Live SME &amp; startup bank loan products</div>
        </div>
        <div class="metric-item">
          <div class="metric-val">5 Roles</div>
          <div class="metric-lbl">Unified ecosystem on one platform</div>
        </div>
      </div>
    </section>

    <section class="landing-section" id="how-it-works">
      <div class="container">
        <div class="section-head">
          <div class="section-kicker">System Modules</div>
          <h2>Five specialized desks, one private capital network</h2>
          <p>Eliminate scattered cold emails and scheduling friction. Every participant enters a purpose-built workspace aligned with their mandate.</p>
        </div>
        <div class="grid-5">
          ${[
            { role: ROLES.user, iconName: 'compass' },
            { role: ROLES.business, iconName: 'lightbulb' },
            { role: ROLES.investor, iconName: 'briefcase' },
            { role: ROLES.banker, iconName: 'landmark' },
            { role: ROLES.advisor, iconName: 'award' },
          ]
            .map(
              ({ role, iconName }) => `
            <div class="card card-hover role-card">
              <div class="role-icon">${icon(iconName, 19)}</div>
              <h4>${escapeHtml(role.shortLabel)}</h4>
              <p>${escapeHtml(role.description)}</p>
              <button class="btn btn-outline btn-sm btn-block" data-demo-role="${role.id}">Preview ${escapeHtml(role.shortLabel)}</button>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="landing-section alt" id="categories">
      <div class="container">
        <div class="section-head">
          <div class="section-kicker">Business Categories</div>
          <h2>Explore high-conviction Indian sectors</h2>
          <p>Filter proposals by industry, compare benchmark IRR expectations, and move directly from thesis to founder contact.</p>
        </div>
        <div class="grid-4">
          ${BUSINESS_CATEGORIES.map((cat) => {
            const count = store.state.ideas.filter((i) => i.category === cat.id).length;
            return `
              <div class="card card-hover category-card" data-preview-cat="${cat.id}">
                <div class="category-card-top">
                  <div class="role-icon">${icon(cat.icon, 18)}</div>
                  <span class="badge badge-neutral">${count} pitch${count === 1 ? '' : 'es'}</span>
                </div>
                <h4>${escapeHtml(cat.name)}</h4>
                <p>${escapeHtml(cat.description)}</p>
                <div class="category-meta">
                  <span>Avg: <strong>${escapeHtml(cat.avgTicket)}</strong></span>
                  <span>${escapeHtml(cat.benchmarkRoi)}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </section>

    <section class="landing-section" id="lounge-preview">
      <div class="container grid-2" style="align-items:center;gap:36px;">
        <div>
          <div class="section-kicker">Investor Lounge</div>
          <h2 style="font-size:2.1rem;margin-bottom:12px;">Gather all investors in one room before writing a check</h2>
          <p style="margin-bottom:18px;">
            Individual angels lose time doing repetitive due diligence alone. In the private Investor Lounge, accredited investors and advisors publish investment intentions, form co-investment syndicates, and coordinate warm founder introductions.
          </p>
          <ul class="feature-list" style="margin-bottom:22px;">
            <li>${icon('check', 15)}<span>Discuss active startup pitches &amp; share sector diligence notes</span></li>
            <li>${icon('check', 15)}<span>Pool syndicate tickets to meet founder minimums cleanly</span></li>
            <li>${icon('check', 15)}<span>Blend equity checks with Banker debt offers in the same workspace</span></li>
          </ul>
          <button class="btn btn-dark" data-demo-role="investor">Enter Investor Lounge ${icon('arrowRight', 16)}</button>
        </div>
        <div class="card card-obsidian stack-sm" style="padding:24px;">
          ${store.state.loungeThreads
            .slice(0, 2)
            .map(
              (t) => `
            <div class="match-preview" style="margin-bottom:0;">
              <div class="row-between" style="margin-bottom:6px;">
                <span class="badge badge-brass">${escapeHtml(t.tag)}</span>
                <span style="font-size:0.74rem;color:#9CB2AB;">${t.upvotes} endorsements &bull; ${t.replies.length} replies</span>
              </div>
              <div style="font-family:var(--font-display);color:#fff;font-size:1.02rem;margin-bottom:4px;">${escapeHtml(t.title)}</div>
              <p style="font-size:0.8rem;color:#B5C6C0;">${escapeHtml(t.body.slice(0, 125))}...</p>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="landing-section alt" id="pricing">
      <div class="container">
        <div class="row-between" style="align-items:flex-end;margin-bottom:28px;">
          <div class="section-head" style="margin-bottom:0;">
            <div class="section-kicker">Two-Sided Monetization</div>
            <h2>Fair platform fees from both ends</h2>
            <p>${escapeHtml(PLATFORM_FEE_NOTE)}</p>
          </div>
          <div class="tabs" role="tablist">
            <button class="tab-btn active" data-pricing-side="investor">For Investors</button>
            <button class="tab-btn" data-pricing-side="business">For Entrepreneurs</button>
          </div>
        </div>
        <div class="grid-3" id="landing-pricing-grid">
          ${renderPricingCards()}
        </div>
        <p style="margin-top:16px;font-size:0.8rem;color:var(--ink-muted);text-align:center;">
          Need just one introduction? Pay-per-connect unlocks start at <strong>₹499</strong> (+18% GST) with instant simulated invoice receipts.
        </p>
      </div>
    </section>

    <footer class="landing-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <a href="#/" class="brand brand-light">${brandMarkSvg()}<span>${APP_NAME}</span></a>
            <p style="margin-top:8px;max-width:340px;font-size:0.84rem;color:#9CB2AB;">
              A modular web platform bridging investors, business people, bankers, and business advisors for structured venture capital formation.
            </p>
          </div>
          <div class="row-gap">
            <button class="btn btn-outline btn-sm" style="background:transparent;color:#fff;border-color:rgba(255,255,255,0.22);" data-go-auth-tab="login">Sign In</button>
            <button class="btn btn-primary btn-sm" data-go-auth-tab="register">Create Free Account</button>
          </div>
        </div>
        <div class="footer-bottom">
          <span>&copy; 2026 ${APP_NAME}. Built with modular HTML, CSS, ES Modules &amp; Firebase-ready architecture.</span>
          <span>Demo billing &amp; sample data included for instant evaluation.</span>
        </div>
      </div>
    </footer>
  `;

  // Smooth anchor links on landing
  container.querySelectorAll('.landing-links a').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('href').slice(1);
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Pricing side toggle
  container.querySelectorAll('[data-pricing-side]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pricingSide = btn.dataset.pricingSide;
      container.querySelectorAll('[data-pricing-side]').forEach((b) => b.classList.toggle('active', b === btn));
      const grid = container.querySelector('#landing-pricing-grid');
      grid.innerHTML = renderPricingCards();
      wireAuthButtons(grid);
    });
  });

  function wireAuthButtons(scope) {
    scope.querySelectorAll('[data-go-auth]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(`#/auth?mode=register&role=${btn.dataset.goAuth}`));
    });
    scope.querySelectorAll('[data-go-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(`#/auth?mode=${btn.dataset.goAuthTab}`));
    });
    scope.querySelectorAll('[data-demo-role]').forEach((btn) => {
      btn.addEventListener('click', () => demoLogin(btn.dataset.demoRole));
    });
    scope.querySelectorAll('[data-preview-cat]').forEach((card) => {
      card.addEventListener('click', () => demoLogin('investor', `#/ideas?cat=${card.dataset.previewCat}`));
    });
  }

  wireAuthButtons(container);
}
