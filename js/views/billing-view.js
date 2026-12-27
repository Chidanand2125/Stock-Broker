/**
 * VentureBridge — Billing, Plans & Credits (Both-Ends Monetization)
 * Supports Investor Plans, Entrepreneur Plans, Pay-Per-Connect Credit Packs,
 * simulated checkout with GST calculation, and printable invoice receipt modal.
 */

import { calculateGstBreakdown, findPlanById, getPlansForRole } from '../billing.js';
import { CREDIT_PACKS, PLATFORM_FEE_NOTE } from '../config.js';
import { logger } from '../logger.js';
import { store } from '../store.js';
import { openModal, showToast } from '../ui-components.js';
import { escapeHtml, formatINR, formatShortDate, icon } from '../utils.js';

function openCheckoutModal({ title, baseAmount, credits, onConfirm }) {
  const breakdown = calculateGstBreakdown(baseAmount);
  openModal({
    title: 'Complete Simulated Checkout',
    subtitle: `${title} • Adds ${credits} contact unlock credit${credits === 1 ? '' : 's'}`,
    size: 'sm',
    bodyHtml: `
      <div class="notice-banner" style="margin-bottom:16px;">
        ${icon('shield', 16)}
        <span><strong>Demo Billing Mode:</strong> No real card or UPI charge is processed. Instant receipt &amp; credits are recorded in your ledger.</span>
      </div>

      <div style="background:var(--bg-subtle);border-radius:10px;padding:14px;margin-bottom:16px;font-size:0.86rem;">
        <div class="row-between" style="margin-bottom:6px;"><span>Subtotal</span><strong class="mono">${formatINR(breakdown.base)}</strong></div>
        <div class="row-between" style="margin-bottom:6px;"><span>CGST (9%)</span><span class="mono">${formatINR(breakdown.cgst)}</span></div>
        <div class="row-between" style="margin-bottom:6px;"><span>SGST (9%)</span><span class="mono">${formatINR(breakdown.sgst)}</span></div>
        <div class="divider" style="margin:8px 0;"></div>
        <div class="row-between"><strong>Total Payable</strong><strong class="mono" style="font-size:1.05rem;">${formatINR(breakdown.total)}</strong></div>
      </div>

      <form id="checkout-form">
        <div class="field">
          <label for="pay-method">Payment Method (Simulated)</label>
          <select id="pay-method">
            <option value="UPI (Demo)">UPI — GPay / PhonePe / Paytm</option>
            <option value="Card (Demo)">Credit / Debit Card</option>
            <option value="NetBanking (Demo)">Corporate NetBanking</option>
          </select>
        </div>
        <div class="row-gap" style="justify-content:flex-end;margin-top:12px;">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary">${breakdown.total === 0 ? 'Activate Free Plan' : `Pay ${formatINR(breakdown.total)}`}</button>
        </div>
      </form>
    `,
    onMount: (root, close) => {
      root.querySelector('#checkout-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const method = root.querySelector('#pay-method').value;
        close();
        onConfirm(method);
      });
    },
  });
}

function openInvoiceModal(tx) {
  openModal({
    title: `Invoice ${tx.invoiceNo}`,
    subtitle: `VentureBridge Private Capital Network • Issued ${formatShortDate(tx.createdAt)}`,
    size: 'sm',
    bodyHtml: `
      <div class="stack-sm" style="font-size:0.86rem;">
        <div class="row-between"><span style="color:var(--ink-muted);">Billed To</span><strong>${escapeHtml(tx.userName)}</strong></div>
        <div class="row-between"><span style="color:var(--ink-muted);">Item</span><strong>${escapeHtml(tx.item)}</strong></div>
        <div class="row-between"><span style="color:var(--ink-muted);">Method</span><span>${escapeHtml(tx.method)}</span></div>
        <div class="row-between"><span style="color:var(--ink-muted);">Status</span><span class="badge badge-success">${escapeHtml(tx.status)}</span></div>
        <div class="divider" style="margin:6px 0;"></div>
        <div class="row-between"><span>Base Amount</span><span class="mono">${formatINR(tx.amount)}</span></div>
        <div class="row-between"><span>GST (18%)</span><span class="mono">${formatINR(tx.gst)}</span></div>
        <div class="row-between"><strong>Total Paid</strong><strong class="mono">${formatINR(tx.total)}</strong></div>
        <p style="font-size:0.74rem;color:var(--ink-muted);margin-top:8px;">Simulated invoice generated for academic &amp; demo evaluation.</p>
      </div>
    `,
  });
}

export function renderBilling(container) {
  const user = store.getCurrentUser();
  let viewSide = user.role === 'investor' || user.role === 'business' ? user.role : 'other';
  logger.info('billing', 'view_opened', { currentPlan: user.planId, credits: user.credits });

  function draw() {
    const freshUser = store.getCurrentUser();
    const activePlan = findPlanById(freshUser.planId);
    const plans = getPlansForRole(viewSide);
    const myTxs = store.state.transactions.filter((t) => t.userId === freshUser.id);

    container.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h2>Billing, Plans &amp; Credits</h2>
            <p>${escapeHtml(PLATFORM_FEE_NOTE)}</p>
          </div>
          <div class="card" style="padding:10px 16px;display:flex;align-items:center;gap:16px;">
            <div>
              <div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink-muted);">Current Plan</div>
              <strong>${escapeHtml(activePlan.name)}</strong>
            </div>
            <div style="width:1px;height:28px;background:var(--border);"></div>
            <div>
              <div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink-muted);">Unlock Credits</div>
              <strong class="mono" style="color:var(--brand-brass);font-size:1.1rem;">${freshUser.credits || 0}</strong>
            </div>
          </div>
        </div>

        <div class="stack-md">
          <div class="row-between">
            <h3>Membership Tiers</h3>
            <div class="tabs">
              <button class="tab-btn ${viewSide === 'investor' ? 'active' : ''}" data-bill-side="investor">Investor Plans</button>
              <button class="tab-btn ${viewSide === 'business' ? 'active' : ''}" data-bill-side="business">Entrepreneur Plans</button>
              <button class="tab-btn ${viewSide === 'other' ? 'active' : ''}" data-bill-side="other">Banker &amp; Advisor</button>
            </div>
          </div>

          <div class="grid-3">
            ${plans
              .map((plan) => {
                const isCurrent = freshUser.planId === plan.id;
                return `
                <div class="card pricing-card ${plan.featured ? 'featured' : ''}">
                  <div class="row-between">
                    <h4>${escapeHtml(plan.name)}</h4>
                    ${isCurrent ? '<span class="badge badge-success">Active</span>' : plan.featured ? '<span class="badge badge-emerald">Popular</span>' : ''}
                  </div>
                  <div class="pricing-price">${plan.price === 0 ? 'Free' : formatINR(plan.price)} <span>${plan.price === 0 ? '' : escapeHtml(plan.period)}</span></div>
                  <p style="font-size:0.84rem;">${escapeHtml(plan.description)}</p>
                  <ul class="feature-list">
                    ${plan.features.map((f) => `<li>${icon('check', 15)}<span>${escapeHtml(f)}</span></li>`).join('')}
                  </ul>
                  <button class="btn ${isCurrent ? 'btn-outline' : plan.featured ? 'btn-primary' : 'btn-dark'} btn-block" data-select-plan="${plan.id}">
                    ${isCurrent ? 'Renew / Add Credits' : plan.price === 0 ? 'Switch to Free' : 'Select Plan'}
                  </button>
                </div>
              `;
              })
              .join('')}
          </div>
        </div>

        <div class="stack-md">
          <h3>Pay-Per-Connect Credit Packs</h3>
          <div class="grid-3">
            ${CREDIT_PACKS.map(
              (pack) => `
              <div class="card card-hover row-between" style="align-items:center;">
                <div>
                  <h4 style="margin-bottom:2px;">${escapeHtml(pack.name)}</h4>
                  <div style="font-size:0.78rem;color:var(--ink-muted);">${escapeHtml(pack.note)}</div>
                </div>
                <div style="text-align:right;">
                  <div class="mono" style="font-weight:700;font-size:1.05rem;margin-bottom:6px;">${formatINR(pack.price)}</div>
                  <button class="btn btn-brass btn-sm" data-buy-pack="${pack.id}">Add Credits</button>
                </div>
              </div>
            `
            ).join('')}
          </div>
        </div>

        <div class="stack-sm">
          <h3>Transaction &amp; Invoice Ledger</h3>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Method</th>
                  <th>Total (incl. GST)</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${
                  myTxs.length
                    ? myTxs
                        .map(
                          (tx) => `
                      <tr>
                        <td class="mono">${escapeHtml(tx.invoiceNo)}</td>
                        <td>${formatShortDate(tx.createdAt)}</td>
                        <td>${escapeHtml(tx.item)}</td>
                        <td>${escapeHtml(tx.method)}</td>
                        <td class="mono">${formatINR(tx.total)}</td>
                        <td><span class="badge badge-success">${escapeHtml(tx.status)}</span></td>
                        <td><button class="btn btn-ghost btn-sm" data-view-inv="${tx.id}">Receipt</button></td>
                      </tr>
                    `
                        )
                        .join('')
                    : `<tr><td colspan="7" style="text-align:center;color:var(--ink-muted);padding:24px;">No billing events yet.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-bill-side]').forEach((btn) => {
      btn.addEventListener('click', () => {
        viewSide = btn.dataset.billSide;
        draw();
      });
    });

    container.querySelectorAll('[data-select-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const plan = findPlanById(btn.dataset.selectPlan);
        openCheckoutModal({
          title: `${plan.name} Plan`,
          baseAmount: plan.price,
          credits: plan.credits,
          onConfirm: (method) => {
            store.purchasePlan(plan, method);
            showToast(`${plan.name} activated! +${plan.credits} credits added.`, 'success');
            draw();
          },
        });
      });
    });

    container.querySelectorAll('[data-buy-pack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pack = CREDIT_PACKS.find((p) => p.id === btn.dataset.buyPack);
        if (!pack) return;
        openCheckoutModal({
          title: pack.name,
          baseAmount: pack.price,
          credits: pack.credits,
          onConfirm: (method) => {
            store.purchaseCredits(pack, method);
            showToast(`Added ${pack.credits} connect credits!`, 'success');
            draw();
          },
        });
      });
    });

    container.querySelectorAll('[data-view-inv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tx = store.state.transactions.find((t) => t.id === btn.dataset.viewInv);
        if (tx) openInvoiceModal(tx);
      });
    });
  }

  draw();
}
