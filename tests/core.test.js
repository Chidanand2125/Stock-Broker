import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeMatchScore,
  escapeHtml,
  formatINR,
  isValidEmail,
  maskEmail,
  maskPhone,
} from '../js/utils.js';
import { calculateGstBreakdown, canSeeContact, getPlansForRole } from '../js/billing.js';
import { ActionLogger } from '../js/logger.js';
import { VentureStore } from '../js/store.js';

test('escapeHtml neutralizes XSS vectors', () => {
  const input = `<script>alert("xss")</script>'&`;
  const output = escapeHtml(input);
  assert.equal(output, '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;&#39;&amp;');
});

test('formatINR formats Indian currency compactly and accurately', () => {
  assert.equal(formatINR(12000000, { compact: true }), '₹1.20 Cr');
  assert.equal(formatINR(750000, { compact: true }), '₹7.5 L');
  assert.equal(formatINR(2499), '₹2,499');
});

test('email validation and contact masking protect privacy', () => {
  assert.equal(isValidEmail('founder@startup.in'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(maskEmail('ananya@khetiq.in'), 'an••••@khetiq.in');
  assert.ok(maskPhone('+91 98230 77412').endsWith('7412'));
});

test('computeMatchScore scores matching sector, ticket, and stage high', () => {
  const idea = { category: 'agritech', fundingAsk: 10000000, stage: 'Seed' };
  const strongMatch = { sectors: ['agritech'], ticketMin: 5000000, ticketMax: 20000000, preferredStages: ['Seed'] };
  const weakMatch = { sectors: ['d2c'], ticketMin: 500000, ticketMax: 1000000, preferredStages: ['Series A'] };
  assert.ok(computeMatchScore(idea, strongMatch) >= 90);
  assert.ok(computeMatchScore(idea, weakMatch) <= 50);
});

test('calculateGstBreakdown computes 18% split CGST + SGST', () => {
  const res = calculateGstBreakdown(2499);
  assert.equal(res.base, 2499);
  assert.equal(res.gst, 450);
  assert.equal(res.cgst + res.sgst, res.gst);
  assert.equal(res.total, 2949);
});

test('getPlansForRole returns distinct two-sided plans for investor and business', () => {
  const inv = getPlansForRole('investor');
  const biz = getPlansForRole('business');
  assert.notEqual(inv[1].id, biz[1].id);
  assert.ok(inv.some((p) => p.price > 0));
  assert.ok(biz.some((p) => p.price > 0));
});

test('ActionLogger records, filters, exports JSON, and clears events', () => {
  const log = new ActionLogger();
  log.setUser({ id: 'u_test', role: 'investor', name: 'Tester' });
  log.audit('ideas', 'idea_posted', { company: 'Acme' });
  log.warn('billing', 'low_credits', { remaining: 0 });
  assert.equal(log.getAll().length, 2);
  assert.equal(log.getAll({ level: 'WARN' }).length, 1);
  assert.equal(log.getAll({ query: 'acme' }).length, 1);
  assert.ok(log.exportJSON().includes('idea_posted'));
  log.clear();
  assert.equal(log.getAll().length, 1); // logs_cleared info entry
});

test('VentureStore supports auth, idea posting, unlocking, loans, queries, and billing', () => {
  const s = new VentureStore();
  s.resetDemoData();

  // Register new business founder
  const reg = s.register({
    name: 'Test Founder',
    email: 'testfounder@example.in',
    password: 'password123',
    phone: '+91 90000 11111',
    role: 'business',
    organization: 'TestLabs Pvt Ltd',
    city: 'Pune',
  });
  assert.equal(reg.ok, true);
  assert.equal(s.getCurrentUser().credits, 1);

  // Post business idea
  const ideaRes = s.addIdea({
    companyName: 'TestLabs',
    title: 'Smart Irrigation Valves',
    category: 'agritech',
    stage: 'Seed',
    fundingAsk: 5000000,
    equityOffered: 10,
    summary: 'Saves 40% water',
    problem: 'Manual valve losses',
    solution: 'Automated IoT valves',
  });
  assert.equal(ideaRes.ok, true);
  assert.equal(canSeeContact(s.getCurrentUser(), ideaRes.idea), true);

  // Submit query & answer as advisor
  const qRes = s.addQuery({ topic: 'Valuation', question: 'Fair Seed dilution?' });
  assert.equal(qRes.ok, true);
  const ansRes = s.answerQuery(qRes.query.id, 'Typically 10-15% at Seed stage.');
  assert.equal(ansRes.query.status, 'Answered');

  // Switch to demo investor and unlock an idea
  const invRes = s.loginAsDemo('investor');
  assert.equal(invRes.ok, true);
  const startCredits = invRes.user.credits;
  const unlock = s.recordUnlock(ideaRes.idea.id, ideaRes.idea.companyName);
  assert.equal(unlock.ok, true);
  assert.equal(s.getCurrentUser().credits, startCredits - 1);
  assert.equal(canSeeContact(s.getCurrentUser(), ideaRes.idea), true);

  // Duplicate unlock does not double-charge
  const unlockAgain = s.recordUnlock(ideaRes.idea.id, ideaRes.idea.companyName);
  assert.equal(unlockAgain.alreadyUnlocked, true);
  assert.equal(s.getCurrentUser().credits, startCredits - 1);

  // Buy credit pack
  const buyRes = s.purchaseCredits({ id: 'pack_5', name: 'Growth Pack (5)', credits: 5, price: 1999 }, 'UPI (Demo)');
  assert.equal(buyRes.ok, true);
  assert.equal(s.getCurrentUser().credits, startCredits - 1 + 5);
  assert.equal(buyRes.tx.total, 2359);
});
