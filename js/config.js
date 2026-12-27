/**
 * VentureBridge — Domain constants, roles, business categories, and two-sided pricing.
 */

export const APP_NAME = 'VentureBridge';
export const APP_TAGLINE = 'Private Capital & Founder Network — India';
export const STORAGE_KEY = 'venturebridge_state_v1';
export const LOG_STORAGE_KEY = 'venturebridge_logs_v1';

export const ROLES = {
  user: {
    id: 'user',
    label: 'Explorer / User',
    shortLabel: 'User',
    badgeClass: 'badge-neutral',
    description: 'Browse verified business categories, read advisor playbooks, and raise queries.',
    capabilities: ['Browse business categories', 'Read advisory guides', 'Submit queries to advisors'],
  },
  business: {
    id: 'business',
    label: 'Entrepreneur / Company',
    shortLabel: 'Founder',
    badgeClass: 'badge-emerald',
    description: 'Submit startup pitches with funding asks, unlock investor contacts, and raise venture capital.',
    capabilities: ['Post business ideas & pitch forms', 'Browse investor mandates', 'Unlock investor contacts & chat', 'Apply for banker loans'],
  },
  investor: {
    id: 'investor',
    label: 'Investor / Angel / VC',
    shortLabel: 'Investor',
    badgeClass: 'badge-brass',
    description: 'Discover vetted company ideas, post investment theses, and collaborate in the private Investor Lounge.',
    capabilities: ['View business proposals', 'Post investor proposals / mandates', 'Join private Investor Lounge', 'Unlock founder contacts & message'],
  },
  banker: {
    id: 'banker',
    label: 'Banker / Lender',
    shortLabel: 'Banker',
    badgeClass: 'badge-slate',
    description: 'Publish SME loans, working capital lines, and venture debt facilities for scaling companies.',
    capabilities: ['Post loan product details', 'Receive founder loan inquiries', 'Track lending leads'],
  },
  advisor: {
    id: 'advisor',
    label: 'Business Advisor',
    shortLabel: 'Advisor',
    badgeClass: 'badge-teal',
    description: 'Publish financial & compliance guides, review founder queries, and post expert solutions.',
    capabilities: ['Post advisory information', 'View community queries', 'Post verified solutions', 'Participate in Lounge'],
  },
};

export const BUSINESS_CATEGORIES = [
  {
    id: 'fintech',
    name: 'FinTech & Payments',
    icon: 'wallet',
    description: 'Digital banking, embedded credit, UPI infrastructure, wealth-tech, and SME compliance.',
    benchmarkRoi: '22% – 38% IRR',
    avgTicket: '₹1.5 Cr',
  },
  {
    id: 'agritech',
    name: 'AgriTech & Food',
    icon: 'sprout',
    description: 'Precision farming, cold-chain logistics, farm-to-retail marketplaces, and soil IoT.',
    benchmarkRoi: '18% – 30% IRR',
    avgTicket: '₹75 L',
  },
  {
    id: 'deeptech',
    name: 'AI & DeepTech',
    icon: 'cpu',
    description: 'Enterprise AI, industrial robotics, semiconductor design, and vertical automation.',
    benchmarkRoi: '28% – 50% IRR',
    avgTicket: '₹2.5 Cr',
  },
  {
    id: 'cleantech',
    name: 'Clean Energy & EV',
    icon: 'zap',
    description: 'Solar microgrids, battery swapping, EV fleet tech, and carbon accounting platforms.',
    benchmarkRoi: '20% – 32% IRR',
    avgTicket: '₹3.0 Cr',
  },
  {
    id: 'healthtech',
    name: 'HealthTech & Bio',
    icon: 'heart',
    description: 'Diagnostics, tier-2/3 telemedicine, chronic care SaaS, and affordable med-devices.',
    benchmarkRoi: '19% – 34% IRR',
    avgTicket: '₹1.2 Cr',
  },
  {
    id: 'saas',
    name: 'B2B SaaS & Cloud',
    icon: 'layers',
    description: 'Workflow automation, global-from-India developer tools, ERP, and cybersecurity.',
    benchmarkRoi: '24% – 42% IRR',
    avgTicket: '₹1.8 Cr',
  },
  {
    id: 'd2c',
    name: 'D2C & Consumer',
    icon: 'shopping',
    description: 'Modern Indian consumer brands, sustainable apparel, nutrition, and omnichannel retail.',
    benchmarkRoi: '16% – 28% IRR',
    avgTicket: '₹60 L',
  },
  {
    id: 'logistics',
    name: 'Logistics & Supply Chain',
    icon: 'truck',
    description: 'B2B freight orchestration, warehousing tech, last-mile EV fleets, and export corridors.',
    benchmarkRoi: '17% – 29% IRR',
    avgTicket: '₹1.4 Cr',
  },
];

export const FUNDING_STAGES = [
  'Idea / Pre-Seed',
  'Seed',
  'Pre-Series A',
  'Series A',
  'Growth / Bridge',
];

export const PRICING_PLANS = {
  investor: [
    {
      id: 'inv_free',
      name: 'Observer',
      price: 0,
      period: 'Forever',
      credits: 1,
      featured: false,
      description: 'Explore anonymized deal flow and benchmark Indian private-market sectors.',
      features: [
        'Browse all business categories & summaries',
        '1 complimentary contact unlock',
        'Read Investor Lounge public recaps',
        'Ask advisor queries',
      ],
    },
    {
      id: 'inv_pro',
      name: 'Angel Pro',
      price: 2499,
      period: '/ month',
      credits: 12,
      featured: true,
      description: 'Built for active angel investors redirecting capital from FDs and gold into direct equity.',
      features: [
        '12 direct founder contact unlocks / month',
        'Post unlimited Investor Proposals',
        'Full access to private Investor Lounge',
        'Direct encrypted messaging & deal notes',
        'Priority advisor Q&A responses',
      ],
    },
    {
      id: 'inv_syndicate',
      name: 'Syndicate Desk',
      price: 9999,
      period: '/ month',
      credits: 60,
      featured: false,
      description: 'For family offices, micro-VCs, and multi-investor syndicates running co-investment rounds.',
      features: [
        '60 contact unlocks / month + rollover',
        'Lead syndicate discussion threads',
        'First-look access to verified pitch forms',
        'Dedicated banker debt co-financing desk',
        'Exportable compliance & invoice ledger',
      ],
    },
  ],
  business: [
    {
      id: 'biz_free',
      name: 'Starter Pitch',
      price: 0,
      period: 'Forever',
      credits: 1,
      featured: false,
      description: 'Create your startup profile and test investor interest before launching a full raise.',
      features: [
        'Post 1 active business idea',
        '1 complimentary investor contact unlock',
        'Browse Banker Loan Desk rates',
        'Read Business Advisor guides',
      ],
    },
    {
      id: 'biz_launch',
      name: 'Founder Launch',
      price: 1499,
      period: '/ month',
      credits: 10,
      featured: true,
      description: 'For founders actively raising Pre-Seed to Series A capital with verified investor reach.',
      features: [
        'Post up to 5 active pitch proposals',
        '10 direct investor contact unlocks / month',
        'Featured placement in sector directory',
        'Direct chat with interested investors',
        'Fast-track banker loan introductions',
      ],
    },
    {
      id: 'biz_scale',
      name: 'Scale Raise',
      price: 4999,
      period: '/ month',
      credits: 35,
      featured: false,
      description: 'Full private marketing network support for venture-backed rounds & debt + equity combos.',
      features: [
        'Unlimited pitch revisions & updates',
        '35 investor & advisor unlocks / month',
        'Priority matching against investor theses',
        'Dedicated advisor compliance review slot',
        'GST-ready transaction receipts',
      ],
    },
  ],
  other: [
    {
      id: 'partner_free',
      name: 'Partner Access',
      price: 0,
      period: 'Forever',
      credits: 3,
      featured: false,
      description: 'Complimentary ecosystem access for verified Bankers, Business Advisors, and Explorers.',
      features: [
        '3 introductory contact unlocks',
        'Publish loan products or advisory playbooks',
        'Respond to community queries',
        'Optional add-on credits anytime',
      ],
    },
    {
      id: 'partner_pro',
      name: 'Partner Spotlight',
      price: 1999,
      period: '/ month',
      credits: 20,
      featured: true,
      description: 'Expanded deal visibility and outbound reach for lending desks and advisory firms.',
      features: [
        '20 direct contact unlocks / month',
        'Verified Partner badge across modules',
        'Priority placement in Loan & Advisory desks',
        'Full GST invoice & audit log export',
      ],
    },
  ],
};

export const CREDIT_PACKS = [
  { id: 'pack_1', name: 'Single Unlock', credits: 1, price: 499, note: 'Pay-per-connect fee' },
  { id: 'pack_5', name: 'Growth Pack (5)', credits: 5, price: 1999, note: 'Save 20% — ₹400/unlock' },
  { id: 'pack_15', name: 'Deal Room Pack (15)', credits: 15, price: 4999, note: 'Save 33% — ₹333/unlock' },
];

export const PLATFORM_FEE_NOTE = 'Both sides contribute a modest platform fee (subscriptions or ₹499/connect) to keep VentureBridge high-signal, spam-free, and focused on serious capital formation.';
