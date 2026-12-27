# Test Cases Matrix — VentureBridge

## Automated Unit Tests (`tests/core.test.js`)

Run via `npm test` (Node.js built-in test runner):

| ID | Module | Test Case | Expected Result |
| :--- | :--- | :--- | :--- |
| TC-01 | `utils.js` | XSS sanitization via `escapeHtml` | `<script>`, quotes, `&` safely escaped |
| TC-02 | `utils.js` | Compact INR formatting | `12000000` → `₹1.20 Cr`, `750000` → `₹7.5 L` |
| TC-03 | `utils.js` | Email validation & contact masking | Valid/invalid emails detected; phone & email masked |
| TC-04 | `utils.js` | `computeMatchScore` compatibility logic | Matching sector/ticket/stage scores ≥ 90; mismatch ≤ 50 |
| TC-05 | `billing.js` | 18% GST calculation split | Base ₹2,499 → CGST + SGST = ₹450 → Total ₹2,949 |
| TC-06 | `billing.js` | Two-sided role plans | Distinct paid tiers returned for Investor & Business |
| TC-07 | `logger.js` | Record, filter, export JSON, clear | Filters by level/query accurately; emits valid JSON |
| TC-08 | `store.js` | Full E2E state flow | Register, post idea, ask/answer query, unlock contact (idempotent), purchase credits |

## Manual / Browser Acceptance Tests

| ID | Role | Scenario | Expected Result |
| :--- | :--- | :--- | :--- |
| MT-01 | Guest | Open Landing Page `#/` | Hero, KPI strip, 5 module cards, 8 categories, pricing toggle render cleanly |
| MT-02 | All | Switch between 5 demo personas | Sidebar updates role badge, dashboard KPIs & actions adjust |
| MT-03 | Founder | Post Business Idea via modal | New idea appears at top of Ideas feed and logs `idea_posted` |
| MT-04 | Investor | Open un-unlocked pitch & unlock contact | Deducts 1 credit, reveals email/phone, enables direct message button |
| MT-05 | Investor | Post Investor Proposal & Lounge Thread | Mandate appears in directory; thread appears in Lounge with upvote/reply |
| MT-06 | Banker | Post Loan Details & receive inquiry | Loan card displays rate/tenure/collateral; Inquiry opens thread in Messages |
| MT-07 | Advisor | Post Advisory Info & solve an Open query | Playbook readable in drawer; Query badge turns `Answered` |
| MT-08 | Both | Simulated checkout for plan or credit pack | GST breakdown displays; invoice receipt added to ledger; credits increment |
| MT-09 | Any | Open Activity Logs & Export JSON | Events filterable by level/search; `.json` file downloads |
