# ForensicQuery — Digital Evidence Intelligence Platform

**Live demo:** https://forensicquery-five.vercel.app

ForensicQuery is a browser-based investigation workspace designed to help analysts, auditors, and reviewers answer questions across large collections of documents — without reading every file cover to cover. Instead of manually opening folder after folder, you upload your evidence once, let the platform index and fingerprint it, and then ask plain-language questions. Every answer comes back with direct citations to the exact passages it was drawn from, and the system is deliberately honest: when the evidence isn't there, it says so instead of guessing.

The platform is **local-first** — your documents are processed and searched on your own machine or session, not shipped off to a third-party search service. An optional AI summarization layer can be enabled for grounded, citation-backed summaries, but the core retrieval engine works entirely on its own.

---

## Why ForensicQuery

Traditional document review in an investigation is slow and error-prone:

- Analysts spend hours scanning PDFs, spreadsheets, chat exports, and email threads.
- Facts scattered across a dozen files are easy to miss or misremember.
- Contradictions between witness statements, logs, and ledgers often go unnoticed until much later.
- Report writing means re-finding and re-verifying the same passages over and over.

ForensicQuery turns that workflow into a guided process: **ingest → index → query → verify → report**. It keeps every claim traceable back to a specific document, section, or row — the same discipline a real forensic review demands.

---

## Core Capabilities

### 1. Evidence Ingestion & Fingerprinting
- Upload **PDF, TXT, CSV, and JSON** files directly in the browser.
- Every document is fingerprinted with **SHA-256 hashing** the moment it arrives, so exact duplicates are flagged immediately rather than silently analyzed twice.
- PDFs are read in-browser using an embedded text layer — no file ever needs to leave your session for basic processing.
- Each document is automatically classified (incident report, communication log, witness statement, financial record, access log, system export, policy, etc.) so the workspace stays organized as the case grows.

### 2. Automatic Indexing & Entity Extraction
Once uploaded, each document is segmented into searchable passages and analyzed for:

- **Key terms and topics** — so queries can match meaning-relevant excerpts, not just exact words.
- **Entities** — email addresses, IP addresses, currency amounts, reference numbers, and people/organizations.
- **Dates and timestamps** — extracted and normalized so they can be lined up chronologically later.

### 3. Plain-Language Querying With Citations
The heart of the product is the **Investigation Assistant**:

- Ask questions like *"When was the vendor bank detail changed?"* or *"Who accessed Lab 4B after hours?"* across a single case or all investigations at once.
- Results return the **most relevant passages** ranked by a transparent retrieval score, each linked back to its source document, section, page, or row range.
- Every result carries a **confidence label** — Strong, Moderate, Partial, or **Insufficient Evidence** — computed strictly from how much of the evidence actually matched.
- If nothing supports the answer, the system states plainly: *"Insufficient evidence found in the available documents."* It never fabricates citations.

### 4. Optional AI Synthesis (Grounded)
For users who want a written summary on top of retrieval, an optional server-side AI layer can produce a concise synthesis — but only over the passages that were actually retrieved. The AI is instructed to cite sources inline, flag contradictions and gaps, and admit when the excerpts don't answer the question. Every AI summary is displayed with a clear disclaimer reminding reviewers to verify against the original documents.

### 5. Timeline & Conflict Detection
- All extracted dates across a case's documents are assembled into a unified **chronological timeline**.
- The platform automatically detects **conflicting accounts** — for example, a witness statement claiming an event happened on one date while a system log shows a different one — and surfaces them for review.
- This is one of the most valuable forensic features: contradictions between testimony and telemetry are exactly where investigations turn.

### 6. Evidence Explorer (Relationship Graph)
A visual graph shows how documents relate to one another based on shared terms, entities, and references. It's a fast way to see which files belong together — an email thread, a ledger export, and an incident report all cluster naturally — and to spot documents that might be relevant but were filed under the wrong heading.

### 7. Case Reports & Export
- Generate structured **PDF or CSV case summaries** directly from the workspace, including the evidence summary, timeline event counts, and detected conflicts.
- Exports are designed to be review-ready artifacts an analyst can attach to a case file.

### 8. Analytics Dashboard
A dedicated analytics view charts workspace activity over time: case activity breakdown, document formats in play, evidence classifications, and search outcomes — including how often queries hit strong evidence versus insufficient-evidence responses. Useful for understanding review coverage and where the evidence base is thin.

### 9. Full Audit Trail
Every meaningful action is logged: cases created or updated, documents uploaded or flagged as duplicates, queries executed, reports exported, demo data loaded or reset, logins, and settings changes. The audit log gives reviewers a complete, timestamped record of how the workspace was used.

### 10. Accounts, Roles & Preferences
- Local account registration and sign-in with roles and organization labels.
- Personal preferences for table density, automatic term highlighting, optional AI summaries, and default case scope.
- A **demo mode** lets anyone explore the full platform instantly with a rich fictional dataset — no setup required.

---

## The Built-In Demo Cases

ForensicQuery ships with three fully fictional investigation scenarios, each containing six interlocking documents (18 total) designed to demonstrate real forensic reasoning:

### Case FQ-2026-014 — Meridian Logistics Invoice Diversion
*A financial fraud scenario.* A $48,750 invoice payment is routed to an unverified bank account after a spoofed vendor email exploits a missing phone-verification step. The evidence set includes an incident report, the spoofed email thread, a witness statement, an accounts-payetable ledger export, mail-gateway authentication telemetry, and the corporate policy that was bypassed. Analysts can trace the diversion, spot the lookalike sender domain, and find the date discrepancies between testimony and logs.

### Case FQ-2026-021 — Helion Labs Prototype Access Incident
*An insider data-exposure scenario.* A 3.4 GB encrypted archive of prototype schematics is exported from a restricted cleanroom workstation by a contractor in his notice period. Badge access logs, DLP endpoint events, an interview statement, a colleague's report, and the cleanroom security policy together reveal after-hours access and conflicting accounts of when it happened.

### Case FQ-2026-033 — Northbridge Transit Dispatch Outage
*An infrastructure incident scenario.* A 94-minute regional outage follows an unapproved firmware push to a dispatch gateway, complicated by a failed failover caused by an expired standby certificate. Telemetry events, a delay log, an operations chat transcript, a change ticket approved for the wrong date, and a remediation checklist show how scheduling and certificate gaps combined into a regional failure.

Each case is intentionally seeded with realistic messiness — conflicting dates, missing approvals, near-miss details — so the platform's retrieval, timeline, and conflict-detection features have something real to find.

---

## How a Typical Review Flows

1. **Open a case** (or create a new one) and upload the evidence files.
2. **Let indexing run** — documents are fingerprinted, classified, segmented, and scanned for terms, entities, and dates automatically.
3. **Ask questions** in the Assistant — across one case or everything in the workspace.
4. **Follow the citations** back to the exact source passage to verify each claim yourself.
5. **Check the timeline** for the sequence of events and any contradictions between accounts.
6. **Explore the graph** to confirm nothing relevant was overlooked.
7. **Export a report** summarizing findings for the case file.

---

## Privacy & Security Posture

- **Local-first processing:** documents are parsed, indexed, and searched in the browser/session. There is no bulk upload of your evidence to external search infrastructure.
- **No fabricated answers:** retrieval scores and confidence labels are computed from actual matched evidence, and the "insufficient evidence" state is a first-class outcome, not an error.
- **Optional AI, clearly labeled:** AI synthesis is off unless configured, operates only over retrieved passages, always cites its sources, and carries an explicit verification disclaimer.
- **Auditability:** the activity log records who did what and when, supporting chain-of-custody-style review.
- **Duplicate detection:** SHA-256 fingerprinting prevents the same file from being silently analyzed twice.

---

## Tech Stack (Summary)

ForensicQuery is a modern single-page web application:

- **Frontend:** React with TypeScript, Tailwind CSS, Framer Motion animations, and Recharts for analytics visualizations.
- **Retrieval engine:** a custom in-house passage retrieval system with tokenization, stemming, stop-word filtering, passage scoring, entity/date extraction, and conflict detection.
- **Document handling:** PDF text extraction via PDF.js, plus native parsing for TXT, CSV, and JSON.
- **Reporting:** client-side PDF generation (jsPDF) and CSV export.
- **Backend:** a lightweight Express server providing optional API endpoints (AI status and grounded synthesis); the app degrades gracefully to fully local operation when AI is not configured.
- **Deployment:** hosted on Vercel with serverless API functions and static frontend delivery.

---

## Getting Started

**Try it instantly:** open https://forensicquery-five.vercel.app and click **Launch Demo** — the full workspace loads with the three fictional cases ready to explore.

**Run locally:**

```bash
npm install
npm run dev
```

Then open http://localhost:3000. No API key is required — the optional AI features simply stay off.

**Deploy:** the project ships with a `vercel.json`; `vercel --prod --yes` builds and publishes it.

---

## Important Notes

- All demo cases, people, companies, and events are **entirely fictional** and exist only to demonstrate the platform's capabilities.
- ForensicQuery is an **analytical assistant**, not a legal or forensic authority. Findings should always be verified against original source documents, as the platform itself emphasizes throughout.
- AI-generated summaries (when enabled) are derived strictly from retrieved passages and are labeled as such.
