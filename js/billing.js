/**
 * VentureBridge — Two-Sided Billing Helpers (GST calculation, plan resolution, gating).
 */

import { PRICING_PLANS } from './config.js';

export function getPlansForRole(role) {
  if (role === 'investor') return PRICING_PLANS.investor;
  if (role === 'business') return PRICING_PLANS.business;
  return PRICING_PLANS.other;
}

export function findPlanById(planId) {
  const all = [
    ...PRICING_PLANS.investor,
    ...PRICING_PLANS.business,
    ...PRICING_PLANS.other,
  ];
  return all.find((p) => p.id === planId) || PRICING_PLANS.other[0];
}

export function calculateGstBreakdown(baseAmount, gstRate = 0.18) {
  const amount = Math.max(0, Number(baseAmount || 0));
  const gst = Math.round(amount * gstRate);
  return {
    base: amount,
    cgst: Math.round(gst / 2),
    sgst: gst - Math.round(gst / 2),
    gst,
    total: amount + gst,
  };
}

export function canSeeContact(user, entity) {
  if (!user || !entity) return false;
  if (entity.ownerId === user.id) return true;
  return Array.isArray(user.unlockedIds) && user.unlockedIds.includes(entity.id);
}
