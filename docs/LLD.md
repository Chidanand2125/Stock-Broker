# Low-Level Design (LLD) — VentureBridge

## 1. Module Responsibilities

| File | Responsibility |
| :--- | :--- |
| `js/config.js` | Immutable constants: 5 roles, 8 business categories, funding stages, pricing tiers, credit packs. |
| `js/firebase-config.js` | Conditional dynamic import of Firebase SDK v10; returns `{ mode: 'local' }` when unconfigured. |
| `js/logger.js` | Singleton `ActionLogger` with levels `DEBUG`, `INFO`, `WARN`, `ERROR`, `AUDIT`, 500-event ring buffer, search/filter, JSON export. |
| `js/utils.js` | Pure helpers: `escapeHtml` (XSS guard), `formatINR`, `maskEmail`, `maskPhone`, `isValidEmail`, `computeMatchScore`, inline SVG icon registry. |
| `js/billing.js` | `getPlansForRole`, `findPlanById`, `calculateGstBreakdown` (18% split CGST/SGST), `canSeeContact`. |
| `js/store.js` | Centralized `VentureStore` exposing Auth, Ideas, Investor Proposals, Loans, Advisory Info, Queries, Lounge, Messages, Unlocks, and Billing transactions. |
| `js/ui-components.js` | Framework-free Toast, Modal Dialog, Slide-over Drawer, and Empty State renderers with Escape-key dismissal. |
| `js/app.js` | Hash-based SPA router, auth guard, persistent sidebar shell, mobile drawer, topbar credit badge sync. |

## 2. Firestore / State Data Schemas

### `users`
```json
{
  "id": "u_investor_1",
  "name": "string",
  "email": "string",
  "phone": "string",
  "role": "user | business | investor | banker | advisor",
  "organization": "string",
  "city": "string",
  "planId": "string",
  "credits": 9,
  "verified": true,
  "unlockedIds": ["idea_1"],
  "createdAt": "ISO-8601"
}
```

### `ideas` (Entrepreneur Proposals)
```json
{
  "id": "idea_1",
  "ownerId": "u_business_1",
  "founderName": "string",
  "companyName": "string",
  "title": "string",
  "category": "fintech | agritech | deeptech | cleantech | healthtech | saas | d2c | logistics",
  "stage": "Idea / Pre-Seed | Seed | Pre-Series A | Series A | Growth / Bridge",
  "fundingAsk": 12000000,
  "equityOffered": 12,
  "minInvestment": 1500000,
  "projectedRoi": "string",
  "summary": "string",
  "problem": "string",
  "solution": "string",
  "traction": "string",
  "contactEmail": "string",
  "contactPhone": "string",
  "status": "Verified | Open",
  "createdAt": "ISO-8601"
}
```

### `investorProposals`
```json
{
  "id": "inv_prop_1",
  "ownerId": "u_investor_1",
  "investorName": "string",
  "firmName": "string",
  "title": "string",
  "sectors": ["agritech", "fintech"],
  "preferredStages": ["Seed", "Pre-Series A"],
  "ticketMin": 2500000,
  "ticketMax": 20000000,
  "targetRoi": "string",
  "thesis": "string",
  "criteria": "string",
  "contactEmail": "string",
  "contactPhone": "string",
  "createdAt": "ISO-8601"
}
```

### `loans` / `advisoryInfo` / `queries` / `loungeThreads` / `messageThreads` / `transactions`
- **`loans`**: Bank/NBFC name, product title, loan type, min/max INR limits, interest rate, tenure in months, collateral terms, eligibility, contact info.
- **`advisoryInfo`**: Category, title, summary, body, readTime, author metadata.
- **`queries`**: Topic, question, details, status (`Open` / `Answered`), solution, answeredBy, answeredAt.
- **`loungeThreads`**: Tag, title, body, upvotes, upvotedBy[], replies[].
- **`messageThreads`**: participants[2], subject, entityType, entityId, messages[].
- **`transactions`**: invoiceNo, type (`subscription` | `credit_pack` | `unlock`), amount, gst, total, method, status.

## 3. Security & Optimizations

- **XSS Prevention:** All dynamic text interpolated into HTML templates passes through `escapeHtml()`.
- **Role-Based Access Control:** Enforced in `firestore.rules` for live deployments (only owners update/delete their posts; transactions and logs are append-only).
- **Contact Privacy:** Emails and phone numbers are masked (`maskEmail`, `maskPhone`) until the viewer owns the listing or spends a credit to unlock.
- **No Double Charging:** `store.recordUnlock` checks `user.unlockedIds` idempotently before deducting credits.
- **Bounded Log Storage:** `ActionLogger` retains a capped 500-entry ring buffer to prevent `localStorage` exhaustion.
- **Code Optimizations:** Zero runtime dependencies, native ES module code organization, tabular numerals for zero layout shift on currency values, instant local filtering without unnecessary re-fetches.
