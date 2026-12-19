import type { ActivityLogEntry, EvidenceDocument, InvestigationCase, SearchHistoryEntry } from '../types/forensic';
import { processEvidenceDocument } from '../lib/retrieval';

export const DEMO_CASES: InvestigationCase[] = [
  {
    id: 'case-meridian',
    code: 'FQ-2026-014',
    title: 'Meridian Logistics Invoice Diversion',
    category: 'Financial & Cyber Fraud',
    status: 'Active',
    description:
      'Fictional review of an unauthorized vendor bank-detail update targeting Meridian Logistics accounts payable, resulting in a $48,750.00 ACH payment routed to an unverified intermediary account.',
    leadAnalyst: 'Demo Analyst',
    isDemo: true,
    createdAt: '2026-02-04T09:15:00.000Z',
    updatedAt: '2026-02-18T16:40:00.000Z',
  },
  {
    id: 'case-helion',
    code: 'FQ-2026-021',
    title: 'Helion Labs Prototype Access Incident',
    category: 'Insider Data Exposure',
    status: 'Under Review',
    description:
      'Fictional internal inquiry into after-hours access to cleanroom Lab 4B and a 3.4 GB encrypted archive exported from the Horizon-X prototype repository prior to an employee departure.',
    leadAnalyst: 'Demo Analyst',
    isDemo: true,
    createdAt: '2026-03-02T11:20:00.000Z',
    updatedAt: '2026-03-14T14:05:00.000Z',
  },
  {
    id: 'case-northbridge',
    code: 'FQ-2026-033',
    title: 'Northbridge Transit Dispatch Outage',
    category: 'Infrastructure Incident',
    status: 'Active',
    description:
      'Fictional technical incident analysis examining a 94-minute regional dispatch outage following an unapproved firmware configuration push to gateway node SRV-GW02.',
    leadAnalyst: 'Demo Analyst',
    isDemo: true,
    createdAt: '2026-04-06T08:00:00.000Z',
    updatedAt: '2026-04-12T17:30:00.000Z',
  },
];

interface RawSeedDoc {
  id: string;
  caseId: string;
  name: string;
  format: 'TXT' | 'CSV' | 'JSON';
  rawContent: string;
  pageCount?: number;
}

const RAW_DEMO_DOCS: RawSeedDoc[] = [
  // ================= CASE 1: MERIDIAN LOGISTICS (6 docs) =================
  {
    id: 'doc-mer-1',
    caseId: 'case-meridian',
    name: 'meridian_ap_incident_report.txt',
    format: 'TXT',
    rawContent: `FICTIONAL DEMONSTRATION DOCUMENT — FOR06 SAMPLE CASE FQ-2026-014

1. Executive Summary
On 2026-02-14, Meridian Logistics Finance Operations discovered that invoice INV-88412 for $48,750.00 owed to Northstar Freight Corp had been disbursed to an unverified bank routing number (021000991) held at Crestline Commercial Bank instead of the approved vendor account (071000288).

2. Vendor Update Timeline
Accounts Payable specialist Clara Jennings noted receiving a bank change request email from billing@n0rthstar-freight.example on 2026-02-09 requesting immediate ACH rerouting. Notice the substituted numeral zero ("0") in the sender domain compared to the authentic vendor domain northstar-freight.example.

3. Disbursement Reference
Payment batch ACH-44901 executed on 2026-02-11 for $48,750.00. The authentic vendor contacted Meridian Logistics on 2026-02-14 reporting invoice INV-88412 remained unpaid past terms.

4. Preliminary Gaps
No telephone callback verification was logged under Finance Policy FIN-07 prior to updating the master vendor bank record. Security requested mail gateway headers, login logs, and witness statements to reconcile the exact change date.`,
  },
  {
    id: 'doc-mer-2',
    caseId: 'case-meridian',
    name: 'spoofed_vendor_email_thread.txt',
    format: 'TXT',
    rawContent: `FICTIONAL EMAIL THREAD EXTRACT — CASE FQ-2026-014

From: billing@n0rthstar-freight.example
To: clara.jennings@meridian-logistics.example
Date: 2026-02-09 14:22 UTC
Subject: Urgent Updated Remittance Details — INV-88412

Hi Clara,
Our primary treasury account is undergoing a scheduled audit. Please route all settlements including INV-88412 ($48,750.00) to Crestline Commercial Bank, Routing 021000991, Account ending 7741 starting immediately. Please confirm once updated in your ERP portal.
Regards,
David Okafor, Accounts Receivable

---
From: clara.jennings@meridian-logistics.example
To: billing@n0rthstar-freight.example
Date: 2026-02-10 09:08 UTC
Subject: RE: Urgent Updated Remittance Details — INV-88412

Received. I have updated vendor master record VND-209 and scheduled INV-88412 inside Thursday's wire disbursement batch ACH-44901.

---
From: d.okafor@northstar-freight.example
To: finance@meridian-logistics.example
Date: 2026-02-14 10:15 UTC
Subject: Overdue Payment Notice — INV-88412

Hello Meridian Finance,
We have not received payment for INV-88412 ($48,750.00). Please verify your remittance confirmation. We never requested a change away from routing 071000288.`,
  },
  {
    id: 'doc-mer-3',
    caseId: 'case-meridian',
    name: 'clara_jennings_statement.txt',
    format: 'TXT',
    rawContent: `FICTIONAL WITNESS STATEMENT — INTERVIEW #MS-01
Interviewee: Clara Jennings, Senior Accounts Payable Specialist
Date of Statement: 2026-02-15

Q: When did you first receive the bank change request for Northstar Freight Corp?
A: I remember receiving the email from billing@n0rthstar-freight.example on February 8, 2026 late afternoon, right before I signed off for the day.

Q: When was the payment actually released?
A: I thought batch ACH-44901 for $48,750.00 cleared on February 12, 2026, though I did not pull the bank export before this meeting.

Q: Did you call David Okafor to verify the routing update?
A: No. The email looked urgent and used the exact invoice number INV-88412 and exact dollar amount, so I skipped the phone callback step.

Note: Analyst flagged date discrepancies compared with email headers (2026-02-09) and ledger export (2026-02-11).`,
  },
  {
    id: 'doc-mer-4',
    caseId: 'case-meridian',
    name: 'ap_payment_ledger_feb2026.csv',
    format: 'CSV',
    rawContent: `Date,BatchID,InvoiceRef,Vendor,AmountUSD,RoutingNumber,AccountSuffix,ApprovedBy,Status
2026-02-03,ACH-44820,INV-88301,Harborline Packaging,$12,400.00,021000021,3304,Clara Jennings,Cleared
2026-02-05,ACH-44855,INV-88349,Metro Fleet Tire,$8,920.50,071000013,8821,Marcus Hale,Cleared
2026-02-11,ACH-44901,INV-88412,Northstar Freight Corp,$48,750.00,021000991,7741,Clara Jennings,Disputed
2026-02-11,ACH-44902,INV-88418,Summit Cold Storage,$19,110.00,021000021,4490,Marcus Hale,Cleared
2026-02-13,ACH-44940,INV-88450,Northstar Freight Corp,$6,200.00,071000288,1182,Marcus Hale,Cleared
2026-02-14,REV-44901,INV-88412,Crestline Commercial Bank,$48,750.00,021000991,7741,Treasury Recall,Recall Pending`,
  },
  {
    id: 'doc-mer-5',
    caseId: 'case-meridian',
    name: 'mail_gateway_auth_telemetry.json',
    format: 'JSON',
    rawContent: JSON.stringify(
      {
        caseRef: 'FQ-2026-014',
        sourceSystem: 'Meridian Mail Gateway (Fictional)',
        exportedAt: '2026-02-16T08:30:00Z',
        events: [
          {
            eventId: 'MLG-901',
            timestamp: '2026-02-09T14:22:11Z',
            sender: 'billing@n0rthstar-freight.example',
            recipient: 'clara.jennings@meridian-logistics.example',
            sourceIp: '198.51.100.44',
            spfResult: 'fail',
            dkimResult: 'none',
            note: 'Lookalike domain detected — homoglyph numeral zero replaced letter o.',
          },
          {
            eventId: 'MLG-902',
            timestamp: '2026-02-09T14:25:03Z',
            sender: 'billing@n0rthstar-freight.example',
            recipient: 'finance-ops@meridian-logistics.example',
            sourceIp: '198.51.100.44',
            spfResult: 'fail',
            dkimResult: 'none',
            note: 'Secondary probe email quarantined by automated policy.',
          },
          {
            eventId: 'MLG-940',
            timestamp: '2026-02-14T10:15:47Z',
            sender: 'd.okafor@northstar-freight.example',
            recipient: 'finance@meridian-logistics.example',
            sourceIp: '203.0.113.19',
            spfResult: 'pass',
            dkimResult: 'pass',
            note: 'Verified authentic vendor domain reporting unpaid INV-88412.',
          },
        ],
      },
      null,
      2,
    ),
  },
  {
    id: 'doc-mer-6',
    caseId: 'case-meridian',
    name: 'vendor_verification_policy_FIN07.txt',
    format: 'TXT',
    rawContent: `FICTIONAL CORPORATE POLICY — FIN-07
Title: Vendor Bank Account Modification Control

1. Dual-Channel Verification Requirement
Any bank account or ACH routing number change exceeding $5,000.00 requires documented voice callback verification using the telephone number recorded in the original signed vendor contract. Email replies alone are prohibited.

2. Approval Separation
Changes affecting vendor master records above $25,000.00 require secondary sign-off from the Treasury Manager (Marcus Hale) prior to entering a payment batch.

3. Incident Escalation
Suspected payment diversion or spoofed vendor domains must be reported to Security Operations within 4 hours of discovery to initiate ACH recall workflows.`,
  },

  // ================= CASE 2: HELION LABS (6 docs) =================
  {
    id: 'doc-hel-1',
    caseId: 'case-helion',
    name: 'helion_security_incident_brief.txt',
    format: 'TXT',
    rawContent: `FICTIONAL DEMONSTRATION DOCUMENT — CASE FQ-2026-021

1. Incident Overview
On 2026-03-11, automated Data Loss Prevention (DLP) alert TKT-3109 flagged an unusual 3.4 GB encrypted archive export ("hx_schematics_backup.tar.enc") generated from workstation WS-LAB4B-07 inside restricted cleanroom Lab 4B at Helion Labs.

2. Subject Context
The active workstation session belonged to contractor account n.patel (Nikhil Patel), who had submitted resignation notice on 2026-03-04 with an effective departure date of 2026-03-18.

3. Physical Access Correlation
Initial badge logs show entry to Lab 4B using badge BADGE-4418 on 2026-03-09 at 22:41 UTC, outside authorized maintenance hours (07:00–19:00 UTC).

4. Open Questions
Security must reconcile the conflicting physical entry dates reported between the building receptionist note, contractor interview statement, and raw badge swipe export CSV.`,
  },
  {
    id: 'doc-hel-2',
    caseId: 'case-helion',
    name: 'lab4b_badge_access_log.csv',
    format: 'CSV',
    rawContent: `TimestampUTC,BadgeID,EmployeeName,DoorZone,Action,Result
2026-03-08 16:12:04,BADGE-4418,Nikhil Patel,Lab 4B North,Entry,Granted
2026-03-08 17:48:30,BADGE-4418,Nikhil Patel,Lab 4B North,Exit,Granted
2026-03-09 22:41:19,BADGE-4418,Nikhil Patel,Lab 4B North,Entry,Granted
2026-03-09 23:27:52,BADGE-4418,Nikhil Patel,Lab 4B North,Exit,Granted
2026-03-10 08:55:11,BADGE-1102,Elena Novak,Lab 4B North,Entry,Granted
2026-03-10 12:10:04,BADGE-1102,Elena Novak,Server Closet C,Entry,Granted
2026-03-11 09:04:40,BADGE-2094,Owen Brooks,Lab 4B North,Entry,Granted`,
  },
  {
    id: 'doc-hel-3',
    caseId: 'case-helion',
    name: 'nikhil_patel_interview_notes.txt',
    format: 'TXT',
    rawContent: `FICTIONAL WITNESS STATEMENT — INTERVIEW #HL-04
Interviewee: Nikhil Patel, Systems Contractor
Date: 2026-03-12

Q: Did you enter Lab 4B after hours earlier this week?
A: I only went back in briefly on March 10, 2026 around 8 PM to grab my personal charger and confirm test notes before handing off Horizon-X documentation.

Q: Do you recognize the encrypted export file hx_schematics_backup.tar.enc created on March 11, 2026?
A: No. I did run a local build snapshot before leaving, but I did not copy any archive onto an external USB device.

Q: Who else knows the workstation login for WS-LAB4B-07?
A: Several lab contractors share documentation folders, though each engineer is supposed to sign in with their own SSO credential.

Analyst Note: Statement claims after-hours entry occurred on 2026-03-10, conflicting with automated badge log timestamp 2026-03-09 22:41 UTC.`,
  },
  {
    id: 'doc-hel-4',
    caseId: 'case-helion',
    name: 'dlp_usb_export_events.json',
    format: 'JSON',
    rawContent: JSON.stringify(
      {
        caseRef: 'FQ-2026-021',
        alertTicket: 'TKT-3109',
        sensor: 'Endpoint-DLP-Agent (Fictional)',
        records: [
          {
            eventId: 'DLP-771',
            timestamp: '2026-03-09T22:58:44Z',
            host: 'WS-LAB4B-07',
            account: 'n.patel',
            action: 'ARCHIVE_CREATE',
            artifact: 'hx_schematics_backup.tar.enc',
            sizeMB: 3482,
            destination: 'local_staging',
          },
          {
            eventId: 'DLP-774',
            timestamp: '2026-03-09T23:14:09Z',
            host: 'WS-LAB4B-07',
            account: 'n.patel',
            action: 'REMOVABLE_MEDIA_WRITE',
            artifact: 'hx_schematics_backup.tar.enc',
            deviceSerial: 'USB-SAND-99301A',
            sizeMB: 3482,
          },
          {
            eventId: 'DLP-805',
            timestamp: '2026-03-11T07:15:00Z',
            host: 'SIEM-CORRELATOR',
            account: 'system',
            action: 'ALERT_DISPATCHED',
            artifact: 'TKT-3109',
            severity: 'High',
            note: 'Batch nightly sync surfaced delayed alert from March 9 export.',
          },
        ],
      },
      null,
      2,
    ),
  },
  {
    id: 'doc-hel-5',
    caseId: 'case-helion',
    name: 'elena_novak_email_report.txt',
    format: 'TXT',
    rawContent: `FICTIONAL INTERNAL EMAIL — CASE FQ-2026-021

From: elena.novak@helion-labs.example
To: security@helion-labs.example
Date: 2026-03-11 11:40 UTC
Subject: Odd USB Activity & Horizon-X Repo Access

Team,
When I opened Lab 4B on the morning of 2026-03-10, workstation WS-LAB4B-07 still had a terminal window minimized referencing hx_schematics_backup.tar.enc. I did not connect any removable drive. I also noticed a staging folder containing Horizon-X CAD exports that should remain strictly inside the air-gapped repository.

Please preserve the badge swipe logs for BADGE-4418 and check endpoint telemetry for 2026-03-09 evening as well as 2026-03-10.`,
  },
  {
    id: 'doc-hel-6',
    caseId: 'case-helion',
    name: 'cleanroom_data_handling_policy.txt',
    format: 'TXT',
    rawContent: `FICTIONAL SECURITY STANDARD — HL-SEC-12
Title: Cleanroom Lab 4B Removable Media & Access Hours

1. Authorized Hours
Contractors assigned to Horizon-X may enter Lab 4B between 07:00 UTC and 19:00 UTC on business days. After-hours entry requires prior written approval from Lab Director Owen Brooks.

2. Removable Storage Prohibition
Writing prototype schematics, CAD files, or encrypted archives to personal USB storage (REMOVABLE_MEDIA_WRITE) is strictly prohibited without dual security authorization.

3. Notice-Period Review
Accounts belonging to personnel within their 14-day resignation notice period are subject to elevated repository export alerting.`,
  },

  // ================= CASE 3: NORTHBRIDGE TRANSIT (6 docs) =================
  {
    id: 'doc-nor-1',
    caseId: 'case-northbridge',
    name: 'northbridge_outage_summary.txt',
    format: 'TXT',
    rawContent: `FICTIONAL DEMONSTRATION DOCUMENT — CASE FQ-2026-033

1. Outage Impact
On 2026-04-08, Northbridge Transit experienced a 94-minute regional dispatch telemetry outage from 03:12 UTC to 04:46 UTC affecting 14 commuter rail signaling zones. Trains defaulted safely to local block control with average delays of 28 minutes.

2. Initial Trigger
Network monitoring identified gateway node SRV-GW02 dropping heartbeats immediately after an automated firmware configuration push labeled FW-2026.04-RC2.

3. Change Control Discrepancy
No approved maintenance ticket was found for 2026-04-08. However, draft deployment ticket INC-7044 lists an approved maintenance window of 2026-04-09, indicating a possible scheduling date mismatch during automation rollout.

4. Restoration
Engineer Hannah Sato initiated manual rollback to stable firmware FW-2026.03-LTS and restored regional failover at 04:46 UTC.`,
  },
  {
    id: 'doc-nor-2',
    caseId: 'case-northbridge',
    name: 'gateway_telemetry_events.json',
    format: 'JSON',
    rawContent: JSON.stringify(
      {
        caseRef: 'FQ-2026-033',
        cluster: 'Northbridge-Dispatch-Core (Fictional)',
        events: [
          {
            eventId: 'NET-410',
            timestamp: '2026-04-08T03:09:20Z',
            node: 'SRV-GW02',
            actor: 'ci-deploy-bot',
            action: 'FIRMWARE_PUSH_START',
            version: 'FW-2026.04-RC2',
            sourceIp: '10.42.8.15',
          },
          {
            eventId: 'NET-415',
            timestamp: '2026-04-08T03:12:03Z',
            node: 'SRV-GW02',
            actor: 'system',
            action: 'HEARTBEAT_LOST',
            impactedZones: 14,
            error: 'TLS handshake mismatch after cipher-suite config rewrite.',
          },
          {
            eventId: 'NET-428',
            timestamp: '2026-04-08T03:40:15Z',
            node: 'SRV-GW01',
            actor: 'system',
            action: 'FAILOVER_STALLED',
            reason: 'Shared certificate bundle expired on standby gateway.',
          },
          {
            eventId: 'NET-462',
            timestamp: '2026-04-08T04:46:11Z',
            node: 'SRV-GW02',
            actor: 'hannah.sato',
            action: 'ROLLBACK_COMPLETED',
            version: 'FW-2026.03-LTS',
            status: 'Restored',
          },
        ],
      },
      null,
      2,
    ),
  },
  {
    id: 'doc-nor-3',
    caseId: 'case-northbridge',
    name: 'dispatch_delay_log_apr2026.csv',
    format: 'CSV',
    rawContent: `TimestampUTC,Line,Zone,EventType,DelayMinutes,OperatorNote
2026-04-08 03:14:00,Blue Line,Zone 04,Signal Fallback,18,Dispatch telemetry offline — switched to local block
2026-04-08 03:22:00,Green Line,Zone 09,Signal Fallback,24,SRV-GW02 unreachable
2026-04-08 03:41:00,Red Line,Zone 01,Failover Timeout,36,Standby node SRV-GW01 failed TLS handshake
2026-04-08 04:05:00,Blue Line,Zone 06,Manual Dispatch,31,Voice radio fallback engaged
2026-04-08 04:46:00,All Lines,Regional,Service Restored,0,Rollback to FW-2026.03-LTS confirmed`,
  },
  {
    id: 'doc-nor-4',
    caseId: 'case-northbridge',
    name: 'hannah_sato_incident_chat.txt',
    format: 'TXT',
    rawContent: `FICTIONAL OPERATIONS CHAT LOG — CHANNEL #ops-dispatch
Date: 2026-04-08

03:15 UTC | hannah.sato: Page received — all 14 signaling zones lost central heartbeat from SRV-GW02.
03:19 UTC | trevor.lin: Checking deploy queue. Someone merged a patch scheduled for tomorrow (2026-04-09) into tonight's ci-deploy-bot run.
03:25 UTC | hannah.sato: Confirmed firmware build FW-2026.04-RC2 pushed at 03:09 UTC. It overwrote the cipher-suite profile.
03:42 UTC | trevor.lin: Standby SRV-GW01 didn't take failover because its certificate bundle wasn't renewed.
04:10 UTC | hannah.sato: Pulling FW-2026.03-LTS image for manual console rollback.
04:46 UTC | hannah.sato: SRV-GW02 healthy again. All zones restored to centralized dispatch.`,
  },
  {
    id: 'doc-nor-5',
    caseId: 'case-northbridge',
    name: 'change_ticket_INC7044.txt',
    format: 'TXT',
    rawContent: `FICTIONAL CHANGE MANAGEMENT RECORD — INC-7044
Requested By: Trevor Lin, Infrastructure Engineering
Approved Window: 2026-04-09 03:00 UTC to 04:30 UTC
Target Asset: SRV-GW02 (Primary Dispatch Gateway)
Planned Change: Upgrade firmware to FW-2026.04-RC2 and test new TLS cipher suite.
Pre-Check Requirement: Renew standby certificate bundle on SRV-GW01 before starting rollout.

Note: Execution actually occurred on 2026-04-08 at 03:09 UTC — 24 hours prior to the approved change window — causing a scheduling conflict between the change ticket and live gateway telemetry.`,
  },
  {
    id: 'doc-nor-6',
    caseId: 'case-northbridge',
    name: 'post_incident_review_checklist.txt',
    format: 'TXT',
    rawContent: `FICTIONAL REMEDIATION ACTION LOG — CASE FQ-2026-033
Review Date: 2026-04-10

1. Lock ci-deploy-bot schedules to reject automated execution when UTC date does not match the approved ticket window (INC-7044).
2. Enable automated certificate expiration monitoring 30 days ahead of renewal on standby node SRV-GW01.
3. Require staged canary validation of firmware releases (such as FW-2026.04-RC2) prior to production push across commuter signaling zones.
4. Keep rollback images (FW-2026.03-LTS) pinned locally on gateway consoles to reduce recovery duration.`,
  },
];

export const SUGGESTED_DEMO_QUERIES: Record<string, string[]> = {
  all: [
    'Which invoice was diverted and what routing number was used?',
    'What conflicting dates appear in the Lab 4B access incident?',
    'Why did the Northbridge dispatch outage and failover stall occur?',
    'Which policy was bypassed before updating vendor bank details?',
  ],
  'case-meridian': [
    'What email domain sent the spoofed bank change request?',
    'Which conflicting dates appear in Clara Jennings statement?',
    'What policy FIN-07 requirement was skipped?',
    'What was the amount and batch ID for INV-88412?',
  ],
  'case-helion': [
    'What file was exported to removable USB media in Lab 4B?',
    'What date conflict exists between the badge log and Nikhil Patel statement?',
    'What are the authorized hours for Lab 4B under policy HL-SEC-12?',
  ],
  'case-northbridge': [
    'What firmware push triggered the SRV-GW02 outage?',
    'Why did failover to standby node SRV-GW01 stall?',
    'What scheduling conflict exists with ticket INC-7044?',
  ],
};

export async function buildDemoDocuments(): Promise<EvidenceDocument[]> {
  const docs: EvidenceDocument[] = [];
  for (let i = 0; i < RAW_DEMO_DOCS.length; i++) {
    const raw = RAW_DEMO_DOCS[i];
    const processed = await processEvidenceDocument({
      id: raw.id,
      caseId: raw.caseId,
      name: raw.name,
      format: raw.format,
      sizeBytes: new Blob([raw.rawContent]).size,
      rawContent: raw.rawContent,
      extractedText: raw.rawContent,
      pageCount: raw.pageCount,
      uploadedBy: 'Demo Workspace Loader',
      isDemo: true,
      existingDocs: docs,
    });
    // Spread fictional upload timestamps realistically across recent dates
    const caseIndex = raw.caseId === 'case-meridian' ? 0 : raw.caseId === 'case-helion' ? 1 : 2;
    const baseDate = new Date(
      caseIndex === 0 ? '2026-02-16T09:00:00Z' : caseIndex === 1 ? '2026-03-13T10:00:00Z' : '2026-04-10T11:00:00Z',
    );
    baseDate.setMinutes(baseDate.getMinutes() + (i % 6) * 28);
    processed.uploadedAt = baseDate.toISOString();
    docs.push(processed);
  }
  return docs;
}

export const INITIAL_DEMO_SEARCHES: SearchHistoryEntry[] = [
  {
    id: 'sh-demo-1',
    query: 'Which routing number received invoice INV-88412?',
    caseId: 'case-meridian',
    caseLabel: 'FQ-2026-014 — Meridian Logistics Invoice Diversion',
    matchedCount: 5,
    insufficientEvidence: false,
    confidenceLabel: 'Strong Match',
    timestamp: '2026-02-18T14:22:00.000Z',
  },
  {
    id: 'sh-demo-2',
    query: 'When did BADGE-4418 enter Lab 4B after hours?',
    caseId: 'case-helion',
    caseLabel: 'FQ-2026-021 — Helion Labs Prototype Access Incident',
    matchedCount: 4,
    insufficientEvidence: false,
    confidenceLabel: 'Strong Match',
    timestamp: '2026-03-14T11:10:00.000Z',
  },
  {
    id: 'sh-demo-3',
    query: 'Why did failover to SRV-GW01 fail during the outage?',
    caseId: 'case-northbridge',
    caseLabel: 'FQ-2026-033 — Northbridge Transit Dispatch Outage',
    matchedCount: 4,
    insufficientEvidence: false,
    confidenceLabel: 'Strong Match',
    timestamp: '2026-04-12T15:40:00.000Z',
  },
];

export const INITIAL_DEMO_ACTIVITIES: ActivityLogEntry[] = [
  {
    id: 'act-demo-1',
    type: 'demo_loaded',
    title: 'Demonstration workspace initialized',
    description: 'Loaded 3 fictional investigation cases and 18 indexed sample documents (TXT, CSV, JSON).',
    actor: 'System',
    timestamp: '2026-04-12T16:00:00.000Z',
  },
  {
    id: 'act-demo-2',
    type: 'case_created',
    title: 'Case FQ-2026-033 indexed',
    description: 'Northbridge Transit Dispatch Outage — 6 fictional evidence records extracted.',
    caseId: 'case-northbridge',
    caseCode: 'FQ-2026-033',
    actor: 'Demo Analyst',
    timestamp: '2026-04-10T11:30:00.000Z',
  },
  {
    id: 'act-demo-3',
    type: 'query_executed',
    title: 'Cross-document query executed',
    description: '"Why did failover to SRV-GW01 fail during the outage?" — 4 cited passages returned.',
    caseId: 'case-northbridge',
    caseCode: 'FQ-2026-033',
    actor: 'Demo Analyst',
    timestamp: '2026-04-12T15:40:00.000Z',
  },
  {
    id: 'act-demo-4',
    type: 'case_created',
    title: 'Case FQ-2026-021 under review',
    description: 'Helion Labs Prototype Access Incident — flagged conflicting entry dates between badge log and interview.',
    caseId: 'case-helion',
    caseCode: 'FQ-2026-021',
    actor: 'Demo Analyst',
    timestamp: '2026-03-14T10:15:00.000Z',
  },
];
