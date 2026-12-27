# System Architecture & Wireframes — VentureBridge

## 1. High-Level Architecture

VentureBridge follows a modular client-side layered architecture designed for zero-build portability, strong maintainability, and seamless Firebase deployment.

```mermaid
flowchart TD
    UI["Browser SPA (index.html + css/styles.css)"]
    Router["Hash Router & Workspace Shell (js/app.js)"]
    Views["View Modules (js/views/*.js)"]
    Billing["Billing & Access Gating (js/billing.js)"]
    Utils["Security, INR Format & Matching (js/utils.js)"]
    Logger["Structured Action Logger (js/logger.js)"]
    Store["Repository Store Adapter (js/store.js)"]
    Local["LocalStorage Demo Persistence"]
    FB["Firebase Auth & Cloud Firestore (Optional Live Mode)"]
    Rules["firestore.rules (RBAC Security Rules)"]

    UI --> Router
    Router --> Views
    Views --> Billing
    Views --> Utils
    Views --> Store
    Views --> Logger
    Store --> Logger
    Store --> Local
    Store --> FB
    FB --> Rules
```

## 2. Deployment Justification

- **Static Edge Hosting (Firebase Hosting):** HTML, CSS, and native ES modules deploy cleanly with CDN caching, HTTPS by default, and zero backend container overhead.
- **Managed NoSQL (Cloud Firestore):** Real-time flexible document collections map naturally to startups, mandates, lounge threads, loan products, and audit logs.
- **Local Fallback Adapter:** Enables immediate offline evaluation, demos, and automated testing without provisioning cloud keys upfront.

## 3. Core User Journey Flow

```mermaid
sequenceDiagram
    participant F as Entrepreneur
    participant P as VentureBridge
    participant B as Billing/Credits
    participant I as Investor

    F->>P: Register & Post Business Idea (contact masked)
    I->>P: Register & Post Investor Mandate
    I->>P: Browse Ideas & View Match Score
    I->>B: Unlock Contact (uses 1 Credit / Subscription)
    B-->>P: Record GST Invoice & Reveal Contact
    I->>F: Direct Message & Diligence Call
    F->>P: Explore Banker Loan Desk for Blended Debt
```

## 4. Wireframes

### A. Public Landing Page
```text
+------------------------------------------------------------------------+
| [VB] VentureBridge        Modules  Categories  Pricing  Lounge  [Join] |
+------------------------------------------------------------------------+
|  Bridge idle capital into        |  +-------------------------------+  |
|  venture-backed Indian cos.      |  | Live Deal Flow Snapshot       |  |
|  [I'm an Investor] [Raising]     |  | KhetIQ   ₹1.2Cr  12%  94%Fit  |  |
|                                  |  | VoltGrid ₹3.5Cr  14%  89%Fit  |  |
|                                  |  | Preview: [Inv][Biz][Bank][Adv]|  |
+----------------------------------+----------------------------------+--+
|  KPI Strip: Total Seek | Deployable Capital | Loan Products | 5 Roles  |
+------------------------------------------------------------------------+
|  5 System Module Cards  |  8 Business Categories  |  2-Sided Pricing   |
+------------------------------------------------------------------------+
```

### B. Authenticated Workspace Shell
```text
+------------------+-----------------------------------------------------+
| [VB] Brand       | [=] Page Title     [Local Demo]   [9 Credits] [Home]|
|------------------|-----------------------------------------------------|
| WORKSPACE        |  Page Header                       [+ Primary CTA]  |
| * Overview       |  -------------------------------------------------  |
|   Categories     |  [Search Input...]   [Sector Select] [Stage Select] |
|   Business Ideas |  +----------------------+ +----------------------+  |
|   Investor Props |  | Card: Deal / Mandate | | Card: Deal / Mandate |  |
| ECOSYSTEM        |  | Ask | Equity | ROI   | | Ask | Equity | ROI   |  |
|   Investor Lounge|  | [Review & Unlock]    | | [Review & Unlock]    |  |
|   Banker Loans   |  +----------------------+ +----------------------+  |
|   Advisor Hub    |                                                     |
|   Messages       |  Slide-over Detail Drawer:                          |
| PLATFORM         |    Problem, Solution, Traction                      |
|   Billing        |    [Lock / Unlock Contact Details] -> [Message]     |
|   Activity Logs  |                                                     |
|------------------|                                                     |
| [Avatar] User    |                                                     |
| [Switch Role v]  |                                                     |
+------------------+-----------------------------------------------------+
```
