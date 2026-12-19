import { jsPDF } from 'jspdf';
import type { EvidenceDocument, ExtractedDateEvent, InvestigationCase, WorkspaceState } from '../types/forensic';
import { buildCaseSummaryReport, detectTimelineConflicts, formatBytes } from './retrieval';

function csvCell(value: string | number | undefined): string {
  const s = String(value ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCaseSummaryPdf(
  targetCase: InvestigationCase,
  documents: EvidenceDocument[],
  allEvents: ExtractedDateEvent[],
  generatedBy: string,
): { summaryExcerpt: string; conflictCount: number; eventCount: number } {
  const caseDocs = documents.filter((d) => d.caseId === targetCase.id);
  const caseEvents = detectTimelineConflicts(allEvents.filter((e) => e.caseId === targetCase.id));
  const conflicts = caseEvents.filter((e) => Boolean(e.conflictGroupId));
  const summaryText = buildCaseSummaryReport(targetCase, documents, allEvents);

  const pdf = new jsPDF({ unit: 'pt', format: 'letter' });
  const margin = 48;
  const pageWidth = pdf.internal.pageSize.getWidth();
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pdf.internal.pageSize.getHeight() - 52) {
      pdf.addPage();
      y = 52;
    }
  };

  pdf.setFillColor(12, 18, 32);
  pdf.rect(0, 0, pageWidth, 88, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.text('FORENSICQUERY — Investigation Summary Report', margin, 42);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.setTextColor(180, 195, 220);
  pdf.text(
    `Case ${targetCase.code}  |  Generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC  |  Analyst: ${generatedBy}`,
    margin,
    62,
  );

  y = 114;
  pdf.setTextColor(20, 28, 46);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.text(targetCase.title, margin, y);
  y += 18;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(71, 85, 105);
  pdf.text(
    `Category: ${targetCase.category}   ·   Status: ${targetCase.status}   ·   Demo Data: ${targetCase.isDemo ? 'Yes (Fictional)' : 'No'}`,
    margin,
    y,
  );
  y += 20;

  pdf.setTextColor(30, 41, 59);
  pdf.setFontSize(10);
  const descLines = pdf.splitTextToSize(targetCase.description || 'No description recorded.', maxWidth);
  pdf.text(descLines, margin, y);
  y += descLines.length * 14 + 16;

  // Analytical Summary
  ensureSpace(90);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11.5);
  pdf.setTextColor(15, 23, 42);
  pdf.text('Automated Extractive Summary', margin, y);
  y += 16;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(51, 65, 85);
  const sumLines = pdf.splitTextToSize(summaryText, maxWidth);
  pdf.text(sumLines, margin, y);
  y += sumLines.length * 13 + 18;

  // Indexed Evidence Inventory
  ensureSpace(60);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11.5);
  pdf.setTextColor(15, 23, 42);
  pdf.text(`Evidence Documents (${caseDocs.length})`, margin, y);
  y += 16;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);

  if (caseDocs.length === 0) {
    pdf.text('No evidence documents indexed in this case.', margin, y);
    y += 16;
  } else {
    for (const doc of caseDocs) {
      ensureSpace(34);
      pdf.setTextColor(15, 23, 42);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`${doc.name} (${doc.format} · ${formatBytes(doc.sizeBytes)})`, margin, y);
      y += 12;
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(71, 85, 105);
      pdf.text(
        `Class: ${doc.classification}  |  Status: ${doc.processingStatus}  |  Passages: ${doc.passages.length}  |  SHA-256: ${doc.sha256.slice(0, 16)}…`,
        margin + 8,
        y,
      );
      y += 16;
    }
  }

  // Timeline highlights
  y += 8;
  ensureSpace(60);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11.5);
  pdf.setTextColor(15, 23, 42);
  pdf.text(`Extracted Timeline Entries (${caseEvents.length} total, ${conflicts.length} flagged conflicts)`, margin, y);
  y += 16;
  pdf.setFontSize(8.8);

  const displayEvents = caseEvents.slice(0, 20);
  for (const ev of displayEvents) {
    ensureSpace(38);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(ev.conflictGroupId ? 185 : 15, ev.conflictGroupId ? 28 : 23, ev.conflictGroupId ? 28 : 42);
    const conflictTag = ev.conflictGroupId ? ' [DATE CONFLICT]' : '';
    pdf.text(`${ev.isoDate}${ev.timeText ? ' ' + ev.timeText : ''} — ${ev.documentName} (${ev.locationRef})${conflictTag}`, margin, y);
    y += 11;
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    const exLines = pdf.splitTextToSize(ev.excerpt, maxWidth - 10);
    pdf.text(exLines.slice(0, 2), margin + 8, y);
    y += Math.min(exLines.length, 2) * 11 + 8;
  }

  ensureSpace(40);
  y += 10;
  pdf.setDrawColor(203, 213, 225);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 14;
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  pdf.text(
    'Analytical Disclaimer: Prepared from local workspace documents (demonstration data where labeled). Not a legally certified forensic report.',
    margin,
    y,
  );

  const safeCode = targetCase.code.replace(/[^A-Za-z0-9_-]/g, '_');
  pdf.save(`FORENSICQUERY_${safeCode}_Summary.pdf`);

  return {
    summaryExcerpt: summaryText.slice(0, 260),
    conflictCount: conflicts.length,
    eventCount: caseEvents.length,
  };
}

export function exportCaseSummaryCsv(
  targetCase: InvestigationCase,
  documents: EvidenceDocument[],
  allEvents: ExtractedDateEvent[],
): { summaryExcerpt: string; conflictCount: number; eventCount: number } {
  const caseDocs = documents.filter((d) => d.caseId === targetCase.id);
  const caseEvents = detectTimelineConflicts(allEvents.filter((e) => e.caseId === targetCase.id));
  const conflicts = caseEvents.filter((e) => Boolean(e.conflictGroupId));

  const lines: string[] = [
    ['RecordType', 'CaseCode', 'DocumentName', 'Format', 'Classification', 'DateOrUploaded', 'LocationOrStatus', 'ConflictFlag', 'SHA256OrExcerpt']
      .map(csvCell)
      .join(','),
  ];

  for (const doc of caseDocs) {
    lines.push(
      [
        'DOCUMENT',
        targetCase.code,
        doc.name,
        doc.format,
        doc.classification,
        doc.uploadedAt,
        doc.processingStatus,
        doc.duplicateOfId ? 'DUPLICATE' : 'OK',
        doc.sha256,
      ]
        .map(csvCell)
        .join(','),
    );
  }

  for (const ev of caseEvents) {
    lines.push(
      [
        'TIMELINE_EVENT',
        targetCase.code,
        ev.documentName,
        '',
        ev.topicKey,
        `${ev.isoDate}${ev.timeText ? ' ' + ev.timeText : ''}`,
        ev.locationRef,
        ev.conflictGroupId ? 'CONFLICT' : 'CLEAR',
        ev.excerpt,
      ]
        .map(csvCell)
        .join(','),
    );
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const safeCode = targetCase.code.replace(/[^A-Za-z0-9_-]/g, '_');
  downloadBlob(blob, `FORENSICQUERY_${safeCode}_Export.csv`);

  return {
    summaryExcerpt: buildCaseSummaryReport(targetCase, documents, allEvents).slice(0, 260),
    conflictCount: conflicts.length,
    eventCount: caseEvents.length,
  };
}

export function exportWorkspaceJsonBackup(workspace: WorkspaceState): void {
  const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `FORENSICQUERY_Workspace_Backup_${new Date().toISOString().slice(0, 10)}.json`);
}
