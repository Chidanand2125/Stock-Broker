/**
 * VentureBridge — Banker Loan Desk Module
 * Bankers publish loan products; Founders explore blended debt & message lenders directly.
 */

import { logger } from '../logger.js';
import { store } from '../store.js';
import { openModal, showToast } from '../ui-components.js';
import { escapeHtml, formatINR, formatRelativeDate, icon } from '../utils.js';

function openPostLoanModal(onCreated) {
  const user = store.getCurrentUser();
  openModal({
    title: 'Post Business Loan Details',
    subtitle: 'Publish structured SME loans, working capital lines, or venture debt offerings for scaling companies.',
    size: 'lg',
    bodyHtml: `
      <form id="post-loan-form" class="form-grid">
        <div class="field">
          <label for="loan-bank">Bank / NBFC Name *</label>
          <input id="loan-bank" type="text" required value="${escapeHtml(user.organization || '')}" placeholder="e.g. Indus Growth Bank" />
        </div>
        <div class="field">
          <label for="loan-type">Loan Type *</label>
          <select id="loan-type">
            <option value="Term Loan">Term Loan</option>
            <option value="Working Capital">Working Capital</option>
            <option value="Venture Debt / Asset">Venture Debt / Asset</option>
            <option value="MSME / CGTMSE">MSME / CGTMSE</option>
            <option value="Machinery Finance">Machinery Finance</option>
          </select>
        </div>
        <div class="field form-full">
          <label for="loan-product">Loan Product Title *</label>
          <input id="loan-product" type="text" required placeholder="e.g. Growth-Stage Working Capital Overdraft" />
        </div>
        <div class="field">
          <label for="loan-min">Min Amount (INR ₹) *</label>
          <input id="loan-min" type="number" min="50000" step="50000" required placeholder="500000" />
        </div>
        <div class="field">
          <label for="loan-max">Max Amount (INR ₹) *</label>
          <input id="loan-max" type="number" min="100000" step="50000" required placeholder="25000000" />
        </div>
        <div class="field">
          <label for="loan-rate">Interest Rate *</label>
          <input id="loan-rate" type="text" required placeholder="e.g. 9.85% – 11.40% p.a." />
        </div>
        <div class="field">
          <label for="loan-tenure">Max Tenure (Months) *</label>
          <input id="loan-tenure" type="number" min="3" max="180" required placeholder="60" />
        </div>
        <div class="field">
          <label for="loan-fee">Processing Fee</label>
          <input id="loan-fee" type="text" placeholder="e.g. 0.75% + GST" />
        </div>
        <div class="field">
          <label for="loan-collateral">Collateral Terms *</label>
          <input id="loan-collateral" type="text" required placeholder="e.g. No collateral up to ₹2 Cr" />
        </div>
        <div class="field form-full">
          <label for="loan-elig">Eligibility Criteria *</label>
          <textarea id="loan-elig" required placeholder="Minimum turnover, DPIIT recognition, operating history, GST filings..."></textarea>
        </div>
        <div class="field">
          <label for="loan-email">Banker Contact Email *</label>
          <input id="loan-email" type="email" required value="${escapeHtml(user.email)}" />
        </div>
        <div class="field">
          <label for="loan-phone">Banker Contact Phone *</label>
          <input id="loan-phone" type="tel" required value="${escapeHtml(user.phone)}" />
        </div>
        <div class="form-full row-gap" style="justify-content:flex-end;margin-top:6px;">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary">Publish Loan Product</button>
        </div>
      </form>
    `,
    onMount: (root, close) => {
      root.querySelector('#post-loan-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const res = store.addLoan({
          bankName: root.querySelector('#loan-bank').value,
          loanType: root.querySelector('#loan-type').value,
          productName: root.querySelector('#loan-product').value,
          minAmount: root.querySelector('#loan-min').value,
          maxAmount: root.querySelector('#loan-max').value,
          interestRate: root.querySelector('#loan-rate').value,
          tenureMonths: root.querySelector('#loan-tenure').value,
          processingFee: root.querySelector('#loan-fee').value,
          collateralRequired: root.querySelector('#loan-collateral').value,
          eligibility: root.querySelector('#loan-elig').value,
          contactEmail: root.querySelector('#loan-email').value,
          contactPhone: root.querySelector('#loan-phone').value,
        });
        if (res.ok) {
          close();
          showToast('Loan product published to Banker Desk!', 'success');
          onCreated();
        }
      });
    },
  });
}

export function renderLoans(container, { params, navigate }) {
  logger.info('banker', 'loans_view_opened');

  function draw() {
    container.innerHTML = `
      <div class="stack-md">
        <div class="page-header">
          <div>
            <h2>Banker Loan Desk</h2>
            <p>Blend non-dilutive bank credit and venture debt alongside equity rounds to preserve founder ownership.</p>
          </div>
          <button class="btn btn-primary" id="btn-post-loan">${icon('plus', 16)} Post Loan Details</button>
        </div>

        <div class="grid-3">
          ${store.state.loans
            .map(
              (loan) => `
            <article class="card card-hover deal-card">
              <div class="deal-header">
                <div>
                  <div class="deal-company" style="color:#334652;">${escapeHtml(loan.bankName)}</div>
                  <h4 class="deal-title">${escapeHtml(loan.productName)}</h4>
                </div>
                <span class="badge badge-slate">${escapeHtml(loan.loanType)}</span>
              </div>
              <div class="deal-metrics">
                <div><small>Limit</small><strong>${formatINR(loan.maxAmount, { compact: true })}</strong></div>
                <div><small>Rate</small><strong>${escapeHtml(loan.interestRate.split(' ')[0])}</strong></div>
                <div><small>Tenure</small><strong>${escapeHtml(loan.tenureMonths)} mo</strong></div>
              </div>
              <div style="font-size:0.82rem;color:var(--ink-secondary);">
                <div style="margin-bottom:4px;"><strong>Collateral:</strong> ${escapeHtml(loan.collateralRequired)}</div>
                <div><strong>Eligibility:</strong> ${escapeHtml(loan.eligibility)}</div>
              </div>
              <div class="deal-footer">
                <span>${escapeHtml(loan.bankerName)} &bull; ${formatRelativeDate(loan.createdAt)}</span>
                <button class="btn btn-outline btn-sm" data-inquire-loan="${loan.id}">Inquire</button>
              </div>
            </article>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    container.querySelector('#btn-post-loan').addEventListener('click', () => openPostLoanModal(draw));
    container.querySelectorAll('[data-inquire-loan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const loan = store.state.loans.find((l) => l.id === btn.dataset.inquireLoan);
        if (!loan) return;
        const res = store.startOrOpenThread({
          targetUserId: loan.ownerId,
          subject: `Loan Inquiry — ${loan.productName}`,
          entityType: 'loan',
          entityId: loan.id,
          initialMessage: `Hi ${loan.bankerName}, I would like to explore eligibility for "${loan.productName}" (${loan.interestRate}).`,
        });
        if (res.ok) {
          showToast('Inquiry thread opened with lender.', 'success');
          navigate(`#/messages?thread=${res.thread.id}`);
        }
      });
    });
  }

  draw();
  if (params.get('action') === 'new') openPostLoanModal(draw);
}
