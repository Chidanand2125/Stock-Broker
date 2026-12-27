/**
 * VentureBridge — Repository / State Store
 *
 * Uses localStorage in instant Demo Mode and seamlessly mirrors writes to
 * Cloud Firestore when `FIREBASE_CONFIG.enabled = true`.
 * Every state mutation is logged through `logger`.
 */

import { STORAGE_KEY } from './config.js';
import { initFirebase } from './firebase-config.js';
import { logger } from './logger.js';
import { createSeedState, hashPasswordDemo } from './seed-data.js';
import { generateId, isValidEmail } from './utils.js';

function safeStorage() {
  try {
    if (typeof globalThis.localStorage !== 'undefined') return globalThis.localStorage;
  } catch {
    // Blocked
  }
  return null;
}

class VentureStore {
  constructor() {
    this.mode = 'local';
    this.firebase = null;
    this.listeners = new Set();
    this.state = this.loadState();
    logger.setUser(this.getCurrentUser());
  }

  async init() {
    const handle = await initFirebase();
    this.firebase = handle;
    this.mode = handle.mode || 'local';
    logger.info('store', 'initialized', { mode: this.mode, users: this.state.users.length });
    return this.mode;
  }

  loadState() {
    const ls = safeStorage();
    if (ls) {
      try {
        const raw = ls.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.ideas)) {
            return parsed;
          }
        }
      } catch {
        // Corrupt storage — fall back to seed
      }
    }
    const seed = createSeedState();
    this.saveState(seed);
    return seed;
  }

  saveState(nextState = this.state) {
    this.state = nextState;
    const ls = safeStorage();
    if (ls) {
      try {
        ls.setItem(STORAGE_KEY, JSON.stringify(nextState));
      } catch {
        logger.warn('store', 'storage_quota_exceeded');
      }
    }
    this.notify();
  }

  resetDemoData() {
    const fresh = createSeedState();
    this.saveState(fresh);
    logger.setUser(null);
    logger.audit('store', 'demo_data_reset');
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch {
        // Protect store from subscriber failures
      }
    }
  }

  async mirrorToFirestore(collectionName, docId, data) {
    if (this.mode !== 'firebase' || !this.firebase?.db || !this.firebase?.fsMod) return;
    try {
      const { doc, setDoc } = this.firebase.fsMod;
      await setDoc(doc(this.firebase.db, collectionName, docId), data, { merge: true });
      logger.debug('firebase', 'firestore_synced', { collection: collectionName, docId });
    } catch (err) {
      logger.warn('firebase', 'firestore_sync_failed', { collection: collectionName, error: err?.message });
    }
  }

  // ---------- Auth ----------
  getCurrentUser() {
    if (!this.state.currentUserId) return null;
    return this.state.users.find((u) => u.id === this.state.currentUserId) || null;
  }

  getUserById(id) {
    return this.state.users.find((u) => u.id === id) || null;
  }

  register({ name, email, password, phone, role, organization, city }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!name || name.trim().length < 2) return { ok: false, error: 'Please enter your full name.' };
    if (!isValidEmail(cleanEmail)) return { ok: false, error: 'Please enter a valid email address.' };
    if (!password || String(password).length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
    if (this.state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      logger.warn('auth', 'register_duplicate_email', { email: cleanEmail });
      return { ok: false, error: 'An account with this email already exists. Please sign in.' };
    }

    const defaultPlan = role === 'investor' ? 'inv_free' : role === 'business' ? 'biz_free' : 'partner_free';
    const startingCredits = role === 'investor' || role === 'business' ? 1 : 3;

    const user = {
      id: generateId('u'),
      name: name.trim(),
      email: cleanEmail,
      phone: String(phone || '').trim() || '+91 90000 00000',
      role: role || 'user',
      organization: String(organization || '').trim() || 'Independent',
      city: String(city || '').trim() || 'India',
      bio: '',
      planId: defaultPlan,
      credits: startingCredits,
      verified: false,
      passwordHash: hashPasswordDemo(password),
      createdAt: new Date().toISOString(),
      unlockedIds: [],
    };

    this.state.users.push(user);
    this.state.currentUserId = user.id;
    this.saveState();
    logger.setUser(user);
    logger.audit('auth', 'user_registered', { userId: user.id, role: user.role, city: user.city });
    this.mirrorToFirestore('users', user.id, { ...user, passwordHash: undefined });
    return { ok: true, user };
  }

  login(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const user = this.state.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      logger.warn('auth', 'login_failed_unknown', { email: cleanEmail });
      return { ok: false, error: 'No account found for that email address.' };
    }
    if (user.passwordHash !== hashPasswordDemo(password)) {
      logger.warn('auth', 'login_failed_password', { email: cleanEmail });
      return { ok: false, error: 'Incorrect password. Demo accounts use "demo123".' };
    }
    this.state.currentUserId = user.id;
    this.saveState();
    logger.setUser(user);
    logger.audit('auth', 'user_logged_in', { userId: user.id, role: user.role });
    return { ok: true, user };
  }

  loginAsDemo(role) {
    const match = this.state.users.find((u) => u.role === role);
    if (!match) return { ok: false, error: 'Demo persona not available.' };
    this.state.currentUserId = match.id;
    this.saveState();
    logger.setUser(match);
    logger.audit('auth', 'demo_persona_switched', { userId: match.id, role: match.role });
    return { ok: true, user: match };
  }

  logout() {
    const prev = this.getCurrentUser();
    this.state.currentUserId = null;
    this.saveState();
    logger.audit('auth', 'user_logged_out', { userId: prev?.id || 'anonymous' });
    logger.setUser(null);
  }

  // ---------- Business Ideas (Entrepreneurs) ----------
  addIdea(payload) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };

    const idea = {
      id: generateId('idea'),
      ownerId: user.id,
      founderName: user.name,
      companyName: String(payload.companyName || '').trim(),
      title: String(payload.title || '').trim(),
      category: payload.category || 'fintech',
      stage: payload.stage || 'Seed',
      city: String(payload.city || user.city || 'India').trim(),
      fundingAsk: Number(payload.fundingAsk || 0),
      equityOffered: Number(payload.equityOffered || 0),
      minInvestment: Number(payload.minInvestment || 0),
      revenueAnnual: Number(payload.revenueAnnual || 0),
      projectedRoi: String(payload.projectedRoi || '2.5x – 3.5x target').trim(),
      summary: String(payload.summary || '').trim(),
      problem: String(payload.problem || '').trim(),
      solution: String(payload.solution || '').trim(),
      traction: String(payload.traction || '').trim(),
      contactEmail: String(payload.contactEmail || user.email).trim(),
      contactPhone: String(payload.contactPhone || user.phone).trim(),
      website: String(payload.website || '').trim(),
      status: 'Open',
      createdAt: new Date().toISOString(),
    };

    this.state.ideas.unshift(idea);
    this.saveState();
    logger.audit('ideas', 'idea_posted', { ideaId: idea.id, company: idea.companyName, ask: idea.fundingAsk });
    this.mirrorToFirestore('ideas', idea.id, idea);
    return { ok: true, idea };
  }

  // ---------- Investor Proposals ----------
  addInvestorProposal(payload) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };

    const proposal = {
      id: generateId('inv_prop'),
      ownerId: user.id,
      investorName: user.name,
      firmName: String(payload.firmName || user.organization || 'Private Investor').trim(),
      title: String(payload.title || '').trim(),
      sectors: Array.isArray(payload.sectors) && payload.sectors.length ? payload.sectors : ['fintech'],
      preferredStages: Array.isArray(payload.preferredStages) && payload.preferredStages.length ? payload.preferredStages : ['Seed'],
      ticketMin: Number(payload.ticketMin || 0),
      ticketMax: Number(payload.ticketMax || 0),
      targetRoi: String(payload.targetRoi || '20%+ IRR').trim(),
      city: String(payload.city || user.city || 'India').trim(),
      thesis: String(payload.thesis || '').trim(),
      criteria: String(payload.criteria || '').trim(),
      contactEmail: String(payload.contactEmail || user.email).trim(),
      contactPhone: String(payload.contactPhone || user.phone).trim(),
      activeSyndicate: String(payload.activeSyndicate || 'Individual Capital').trim(),
      createdAt: new Date().toISOString(),
    };

    this.state.investorProposals.unshift(proposal);
    this.saveState();
    logger.audit('investors', 'proposal_posted', { proposalId: proposal.id, maxTicket: proposal.ticketMax });
    this.mirrorToFirestore('investorProposals', proposal.id, proposal);
    return { ok: true, proposal };
  }

  // ---------- Banker Loans ----------
  addLoan(payload) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };

    const loan = {
      id: generateId('loan'),
      ownerId: user.id,
      bankerName: user.name,
      bankName: String(payload.bankName || user.organization || 'Partner Bank').trim(),
      productName: String(payload.productName || '').trim(),
      loanType: String(payload.loanType || 'Term Loan').trim(),
      minAmount: Number(payload.minAmount || 0),
      maxAmount: Number(payload.maxAmount || 0),
      interestRate: String(payload.interestRate || '10.5% p.a.').trim(),
      tenureMonths: Number(payload.tenureMonths || 36),
      collateralRequired: String(payload.collateralRequired || 'As per credit review').trim(),
      eligibility: String(payload.eligibility || '').trim(),
      processingFee: String(payload.processingFee || '0.75% + GST').trim(),
      contactEmail: String(payload.contactEmail || user.email).trim(),
      contactPhone: String(payload.contactPhone || user.phone).trim(),
      createdAt: new Date().toISOString(),
    };

    this.state.loans.unshift(loan);
    this.saveState();
    logger.audit('banker', 'loan_posted', { loanId: loan.id, bank: loan.bankName, maxAmount: loan.maxAmount });
    this.mirrorToFirestore('loans', loan.id, loan);
    return { ok: true, loan };
  }

  // ---------- Business Advisor Information & Queries ----------
  addAdvisoryInfo(payload) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };

    const words = String(payload.body || '').trim().split(/\s+/).length;
    const info = {
      id: generateId('adv'),
      ownerId: user.id,
      authorName: user.name,
      firm: String(user.organization || 'Independent Advisor').trim(),
      category: String(payload.category || 'Strategy & Growth').trim(),
      title: String(payload.title || '').trim(),
      summary: String(payload.summary || '').trim(),
      body: String(payload.body || '').trim(),
      readTime: `${Math.max(2, Math.round(words / 180))} min read`,
      createdAt: new Date().toISOString(),
    };

    this.state.advisoryInfo.unshift(info);
    this.saveState();
    logger.audit('advisor', 'info_posted', { infoId: info.id, category: info.category });
    this.mirrorToFirestore('advisoryInfo', info.id, info);
    return { ok: true, info };
  }

  addQuery(payload) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };

    const query = {
      id: generateId('q'),
      ownerId: user.id,
      askedBy: user.name,
      askedRole: user.role,
      topic: String(payload.topic || 'General').trim(),
      question: String(payload.question || '').trim(),
      details: String(payload.details || '').trim(),
      status: 'Open',
      solution: '',
      answeredBy: '',
      answeredAt: null,
      createdAt: new Date().toISOString(),
    };

    this.state.queries.unshift(query);
    this.saveState();
    logger.audit('advisor', 'query_submitted', { queryId: query.id, topic: query.topic });
    this.mirrorToFirestore('queries', query.id, query);
    return { ok: true, query };
  }

  answerQuery(queryId, solutionText) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };
    const q = this.state.queries.find((item) => item.id === queryId);
    if (!q) return { ok: false, error: 'Query not found.' };

    q.solution = String(solutionText || '').trim();
    q.status = 'Answered';
    q.answeredBy = user.name;
    q.answeredAt = new Date().toISOString();
    this.saveState();
    logger.audit('advisor', 'solution_posted', { queryId, answeredBy: user.name });
    this.mirrorToFirestore('queries', q.id, q);
    return { ok: true, query: q };
  }

  // ---------- Investor Lounge ----------
  addLoungeThread(payload) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };

    const thread = {
      id: generateId('lt'),
      ownerId: user.id,
      authorName: user.name,
      authorRole: user.role,
      firm: user.organization || 'Member',
      tag: String(payload.tag || 'Investment Intent').trim(),
      title: String(payload.title || '').trim(),
      body: String(payload.body || '').trim(),
      upvotes: 1,
      upvotedBy: [user.id],
      replies: [],
      createdAt: new Date().toISOString(),
    };

    this.state.loungeThreads.unshift(thread);
    this.saveState();
    logger.audit('lounge', 'thread_created', { threadId: thread.id, tag: thread.tag });
    this.mirrorToFirestore('loungeThreads', thread.id, thread);
    return { ok: true, thread };
  }

  addLoungeReply(threadId, body) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };
    const thread = this.state.loungeThreads.find((t) => t.id === threadId);
    if (!thread) return { ok: false, error: 'Thread not found.' };

    const reply = {
      id: generateId('r'),
      authorName: user.name,
      firm: user.organization || 'Member',
      body: String(body || '').trim(),
      createdAt: new Date().toISOString(),
    };
    thread.replies.push(reply);
    this.saveState();
    logger.info('lounge', 'reply_posted', { threadId, replyId: reply.id });
    this.mirrorToFirestore('loungeThreads', thread.id, thread);
    return { ok: true, reply };
  }

  toggleLoungeUpvote(threadId) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };
    const thread = this.state.loungeThreads.find((t) => t.id === threadId);
    if (!thread) return { ok: false, error: 'Thread not found.' };

    const idx = thread.upvotedBy.indexOf(user.id);
    if (idx === -1) {
      thread.upvotedBy.push(user.id);
      thread.upvotes += 1;
    } else {
      thread.upvotedBy.splice(idx, 1);
      thread.upvotes = Math.max(0, thread.upvotes - 1);
    }
    this.saveState();
    logger.debug('lounge', 'thread_upvoted', { threadId, upvotes: thread.upvotes });
    return { ok: true, upvotes: thread.upvotes };
  }

  // ---------- Messages ----------
  startOrOpenThread({ targetUserId, subject, entityType, entityId, initialMessage }) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };

    let thread = this.state.messageThreads.find(
      (t) =>
        t.participants.includes(user.id) &&
        t.participants.includes(targetUserId) &&
        (!entityId || t.entityId === entityId)
    );

    if (!thread) {
      thread = {
        id: generateId('mt'),
        participants: [user.id, targetUserId],
        subject: subject || 'Direct VentureBridge Introduction',
        entityType: entityType || 'direct',
        entityId: entityId || null,
        updatedAt: new Date().toISOString(),
        messages: [],
      };
      this.state.messageThreads.unshift(thread);
      logger.audit('messages', 'thread_started', { threadId: thread.id, targetUserId, entityId });
    }

    if (initialMessage && initialMessage.trim()) {
      thread.messages.push({
        id: generateId('m'),
        senderId: user.id,
        senderName: user.name,
        body: initialMessage.trim(),
        createdAt: new Date().toISOString(),
      });
      thread.updatedAt = new Date().toISOString();
    }

    this.saveState();
    this.mirrorToFirestore('messages', thread.id, thread);
    return { ok: true, thread };
  }

  sendMessage(threadId, body) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };
    const thread = this.state.messageThreads.find((t) => t.id === threadId);
    if (!thread) return { ok: false, error: 'Conversation not found.' };

    const msg = {
      id: generateId('m'),
      senderId: user.id,
      senderName: user.name,
      body: String(body || '').trim(),
      createdAt: new Date().toISOString(),
    };
    thread.messages.push(msg);
    thread.updatedAt = new Date().toISOString();
    this.saveState();
    logger.info('messages', 'message_sent', { threadId, length: msg.body.length });
    this.mirrorToFirestore('messages', thread.id, thread);
    return { ok: true, msg };
  }

  // ---------- Monetization & Unlocks ----------
  recordUnlock(targetId, targetTitle) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };
    if (!Array.isArray(user.unlockedIds)) user.unlockedIds = [];
    if (user.unlockedIds.includes(targetId)) {
      return { ok: true, alreadyUnlocked: true, user };
    }
    if ((user.credits || 0) < 1) {
      logger.warn('billing', 'unlock_blocked_no_credits', { targetId, userId: user.id });
      return { ok: false, error: 'Insufficient unlock credits. Please upgrade your plan or purchase a connect pack.' };
    }

    user.credits -= 1;
    user.unlockedIds.push(targetId);

    const tx = {
      id: generateId('tx'),
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      type: 'unlock',
      item: `Contact Unlock — ${targetTitle}`,
      amount: 0,
      gst: 0,
      total: 0,
      creditsUsed: 1,
      method: 'Plan Credit',
      status: 'Completed',
      invoiceNo: `VB-CRD-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
    };
    this.state.transactions.unshift(tx);
    this.saveState();
    logger.audit('billing', 'contact_unlocked', { targetId, remainingCredits: user.credits });
    this.mirrorToFirestore('transactions', tx.id, tx);
    return { ok: true, user, tx };
  }

  purchasePlan(plan, method = 'UPI (Demo)') {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };

    const amount = Number(plan.price || 0);
    const gst = Math.round(amount * 0.18);
    const total = amount + gst;
    user.planId = plan.id;
    user.credits = (user.credits || 0) + Number(plan.credits || 0);

    const tx = {
      id: generateId('tx'),
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      type: 'subscription',
      item: `${plan.name} Plan (${plan.period})`,
      amount,
      gst,
      total,
      creditsAdded: Number(plan.credits || 0),
      method,
      status: amount === 0 ? 'Activated' : 'Paid',
      invoiceNo: `VB-INV-2026-${Math.floor(2000 + Math.random() * 7999)}`,
      createdAt: new Date().toISOString(),
    };
    this.state.transactions.unshift(tx);
    this.saveState();
    logger.audit('billing', 'plan_activated', { planId: plan.id, total, creditsAdded: plan.credits });
    this.mirrorToFirestore('transactions', tx.id, tx);
    return { ok: true, user, tx };
  }

  purchaseCredits(pack, method = 'UPI (Demo)') {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Please sign in first.' };

    const amount = Number(pack.price || 0);
    const gst = Math.round(amount * 0.18);
    const total = amount + gst;
    user.credits = (user.credits || 0) + Number(pack.credits || 0);

    const tx = {
      id: generateId('tx'),
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      type: 'credit_pack',
      item: `${pack.name} (${pack.credits} unlocks)`,
      amount,
      gst,
      total,
      creditsAdded: Number(pack.credits || 0),
      method,
      status: 'Paid',
      invoiceNo: `VB-CRD-2026-${Math.floor(2000 + Math.random() * 7999)}`,
      createdAt: new Date().toISOString(),
    };
    this.state.transactions.unshift(tx);
    this.saveState();
    logger.audit('billing', 'credits_purchased', { packId: pack.id, credits: pack.credits, total });
    this.mirrorToFirestore('transactions', tx.id, tx);
    return { ok: true, user, tx };
  }

  getStats() {
    const totalAsk = this.state.ideas.reduce((sum, i) => sum + Number(i.fundingAsk || 0), 0);
    const totalCapital = this.state.investorProposals.reduce((sum, p) => sum + Number(p.ticketMax || 0), 0);
    const platformRevenue = this.state.transactions.reduce((sum, t) => sum + Number(t.total || 0), 0);
    return {
      ideasCount: this.state.ideas.length,
      investorsCount: this.state.investorProposals.length,
      loansCount: this.state.loans.length,
      queriesCount: this.state.queries.length,
      openQueriesCount: this.state.queries.filter((q) => q.status === 'Open').length,
      loungeCount: this.state.loungeThreads.length,
      totalAsk,
      totalCapital,
      platformRevenue,
    };
  }
}

export const store = new VentureStore();
export { VentureStore };
