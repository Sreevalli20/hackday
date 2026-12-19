import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  FileSearch,
  Lock,
  Network,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const HERO_IMG = '/src/assets/images/hero_command_center_1797699744758.jpg';
const GRAPH_IMG = '/src/assets/images/feature_evidence_graph_1797699743266.jpg';
const TIMELINE_IMG = '/src/assets/images/feature_timeline_matrix_1797699742415.jpg';

const PREVIEW_SCENARIOS = [
  {
    id: 'retrieval',
    label: 'Passage Retrieval',
    question: 'Which routing number received invoice INV-88412?',
    excerpt:
      'Payment batch ACH-44901 executed on 2026-02-11 for $48,750.00 to unverified bank routing number 021000991 at Crestline Commercial Bank instead of approved routing 071000288.',
    source: 'meridian_ap_incident_report.txt · Section 1 & 3',
    note: 'Cross-referenced with ap_payment_ledger_feb2026.csv (Row 3) and spoofed_vendor_email_thread.txt.',
  },
  {
    id: 'conflict',
    label: 'Conflict Detection',
    question: 'Are there conflicting dates for Lab 4B after-hours entry?',
    excerpt:
      'Interview statement records March 10, 2026 around 8 PM, whereas raw door controller export logs BADGE-4418 entering Lab 4B North on 2026-03-09 at 22:41 UTC.',
    source: 'nikhil_patel_interview_notes.txt · lab4b_badge_access_log.csv',
    note: 'Flagged automatically for analyst verification rather than overwritten or assumed.',
  },
  {
    id: 'insufficient',
    label: 'Honest Guardrails',
    question: 'What was the license plate of the getaway vehicle?',
    excerpt:
      'Insufficient evidence found in the available documents. Zero passages matched the query terms across the 18 indexed sample files.',
    source: 'No matching source citations',
    note: 'Prevents fabricated citations whenever indexed records lack supporting text.',
  },
];

const WORKFLOW_STEPS = [
  {
    index: '01',
    title: 'Ingest and Fingerprint',
    body: 'Upload PDF, TXT, CSV, or JSON files directly in the browser. Each document is hashed with SHA-256 to surface duplicate records immediately.',
  },
  {
    index: '02',
    title: 'Segment and Index',
    body: 'Text layers are automatically classified, split into page or section passages, indexed by key terms, and scanned for entities and dates.',
  },
  {
    index: '03',
    title: 'Query with Citations',
    body: 'Ask plain-language questions across one case or all investigations. Answers highlight exact source passages and explicitly flag missing evidence.',
  },
  {
    index: '04',
    title: 'Verify and Report',
    body: 'Inspect relationship graphs, resolve conflicting timeline dates, open supporting source files, and export structured PDF or CSV case summaries.',
  },
];

export function LandingPage({
  isSignedIn,
  onEnterDemo,
  onOpenAuth,
  onGoToDashboard,
}: {
  isSignedIn: boolean;
  onEnterDemo: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onGoToDashboard: () => void;
}) {
  const [activePreview, setActivePreview] = useState(PREVIEW_SCENARIOS[0]);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const markImgError = (key: string) => {
    setImgErrors((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#182238] bg-[#070B14]/88 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            FORENSICQUERY
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
            <a href="#overview" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#workflow" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#capabilities" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#security" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Security
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            {isSignedIn ? (
              <button
                onClick={onGoToDashboard}
                className="px-4 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Open Workspace
              </button>
            ) : (
              <button
                onClick={onEnterDemo}
                className="px-4 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Launch Demo
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="overview" className="relative border-b border-[#141D31]">
        <div className="max-w-[1280px] mx-auto px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-xs font-medium text-cyan-400 mb-4">
                FOR06 · Digital Evidence Intelligence Platform
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-white max-w-xl">
                Ask questions across evidence and verify every answer
              </h1>
              <p className="mt-5 text-base text-slate-300 leading-relaxed max-w-xl">
                Replace manual folder-by-folder review with local-first passage retrieval,
                automatic document indexing, chronological conflict detection, and source-linked
                case reporting.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  onClick={onEnterDemo}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap"
                >
                  Enter Demo Workspace <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onOpenAuth('login')}
                  className="px-5 py-3 text-sm font-medium text-slate-200 border border-[#243252] hover:bg-white/[0.04] rounded-lg transition-colors whitespace-nowrap"
                >
                  Sign In or Register
                </button>
              </div>

              <p className="mt-5 text-xs text-slate-500">
                Runs completely in your browser with sample fictional data · No paid API key required
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="lg:col-span-6 min-h-[280px] lg:min-h-[400px] rounded-xl overflow-hidden border border-[#1C263E] bg-[#0B1120] relative"
            >
              {!imgErrors.hero ? (
                <img
                  src={HERO_IMG}
                  alt="Layered translucent evidence glass planes representing digital document intelligence"
                  referrerPolicy="no-referrer"
                  onError={() => markImgError('hero')}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#0E1629] via-[#131937] to-[#081523] flex items-center justify-center p-10">
                  <FileSearch className="w-16 h-16 text-violet-400/60" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/85 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>Local BM25 Retrieval · SHA-256 Deduplication</span>
                <span className="font-mono text-cyan-300">PDF · TXT · CSV · JSON</span>
              </div>
            </motion.div>
          </div>

          {/* Full-width Demonstration Statistics Strip */}
          <div className="mt-14 pt-10 border-t border-[#182238] grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-display text-3xl font-bold text-white tabular-nums">3</p>
              <p className="mt-1 text-sm text-slate-300">Fictional sample cases</p>
              <p className="text-xs text-slate-500 mt-0.5">Demonstration dataset</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-white tabular-nums">18</p>
              <p className="mt-1 text-sm text-slate-300">Pre-indexed evidence files</p>
              <p className="text-xs text-slate-500 mt-0.5">Reports, emails, CSV &amp; JSON</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-white tabular-nums">4</p>
              <p className="mt-1 text-sm text-slate-300">Supported local formats</p>
              <p className="text-xs text-slate-500 mt-0.5">Client-side extraction</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-white tabular-nums">100%</p>
              <p className="mt-1 text-sm text-slate-300">Cited passage grounding</p>
              <p className="text-xs text-slate-500 mt-0.5">Zero fabricated sources</p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Query Preview */}
      <section className="border-b border-[#141D31] bg-[#090E1A]">
        <div className="max-w-[1280px] mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-white">
              Transparent evidence retrieval, never blind guessing
            </h2>
            <p className="mt-3 text-slate-400 text-base leading-relaxed">
              Preview how ForensicQuery retrieves cited passages, surfaces date conflicts across
              witness statements and logs, and refuses to invent answers when evidence is absent.
            </p>
          </div>

          <div className="mt-8 inline-flex flex-wrap gap-1.5 p-1 rounded-lg bg-[#0E1629] border border-[#1C263E]">
            {PREVIEW_SCENARIOS.map((item) => (
              <button
                key={item.id}
                onClick={() => setActivePreview(item)}
                className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activePreview.id === item.id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-[#1C263E] bg-[#0C1220] p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-slate-500 mb-2">Sample Investigation Question</p>
              <p className="font-display text-xl font-semibold text-white leading-snug">
                “{activePreview.question}”
              </p>
              <p className="mt-4 text-xs text-slate-400 leading-relaxed">{activePreview.note}</p>
            </div>
            <div className="lg:col-span-7 rounded-lg border border-[#243252] bg-[#080C17] p-5">
              <div className="flex items-center justify-between gap-3 text-xs text-cyan-300 mb-2.5">
                <span className="font-mono truncate">{activePreview.source}</span>
              </div>
              <p className="text-sm text-slate-200 leading-7">{activePreview.excerpt}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Investigation Workflow */}
      <section id="workflow" className="border-b border-[#141D31]">
        <div className="max-w-[1280px] mx-auto px-6 py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold text-white">
              From raw uploads to verifiable findings
            </h2>
            <p className="mt-3 text-slate-400 text-base leading-relaxed">
              Every document processing step executes deterministically on your device so analysts
              maintain full visibility over extracted passages and hashes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.index}
                className="rounded-xl border border-[#1C263E] bg-[#0B1120] p-6 flex flex-col"
              >
                <span className="font-mono text-xs text-cyan-400 tabular-nums">{step.index}.</span>
                <h3 className="mt-3 font-display text-lg font-semibold text-white">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities Showcase */}
      <section id="capabilities" className="border-b border-[#141D31] bg-[#090E1A]">
        <div className="max-w-[1280px] mx-auto px-6 py-20 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-violet-300 mb-3 flex items-center gap-2">
                <Network className="w-3.5 h-3.5" /> Evidence Explorer
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Discover cross-document links across files
              </h2>
              <p className="mt-4 text-sm text-slate-400 leading-relaxed">
                Interactive relationship graphs map shared entities, invoice identifiers, email
                addresses, and recurring terms across your entire case repository. Inferred
                connections are always labeled as analytical suggestions for human review.
              </p>
            </div>
            <div className="lg:col-span-7 rounded-xl overflow-hidden border border-[#1C263E] bg-[#0C1220] aspect-[4/3] max-h-[380px] w-full">
              {!imgErrors.graph ? (
                <img
                  src={GRAPH_IMG}
                  alt="Abstract evidence node and edge network visualization"
                  referrerPolicy="no-referrer"
                  onError={() => markImgError('graph')}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0D1326] to-[#17193B]">
                  <Network className="w-14 h-14 text-indigo-400/60" />
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 order-2 lg:order-1 rounded-xl overflow-hidden border border-[#1C263E] bg-[#0C1220] aspect-[4/3] max-h-[380px] w-full">
              {!imgErrors.timeline ? (
                <img
                  src={TIMELINE_IMG}
                  alt="Minimalist layered chronological matrix visualization"
                  referrerPolicy="no-referrer"
                  onError={() => markImgError('timeline')}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0B1526] to-[#101C36]">
                  <Clock className="w-14 h-14 text-cyan-400/60" />
                </div>
              )}
            </div>
            <div className="lg:col-span-5 order-1 lg:order-2">
              <p className="text-xs font-medium text-cyan-300 mb-3 flex items-center gap-2">
                <Clock className="w-3.5 h-3.5" /> Timeline Analyzer
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Reconstruct chronologies and spot conflicting dates
              </h2>
              <p className="mt-4 text-sm text-slate-400 leading-relaxed">
                Dates extracted from reports, email threads, witness interviews, and CSV logs are
                sorted chronologically without inventing missing timestamps. Conflicting dates
                describing the same event are flagged side by side.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
            <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
              <Sparkles className="w-5 h-5 text-violet-400 mb-3" />
              <h3 className="font-display text-base font-semibold text-white">
                ForensicQuery Assistant
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                BM25-weighted local passage retrieval with exact-phrase matching, evidence coverage
                metrics, and optional server-side AI synthesis clearly separated from quotes.
              </p>
            </div>
            <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
              <FileSearch className="w-5 h-5 text-cyan-400 mb-3" />
              <h3 className="font-display text-base font-semibold text-white">
                Automated Classification
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Uploaded PDF, TXT, CSV, and JSON files are automatically categorized, hashed for
                duplicates, indexed by terms, and ready for instant preview.
              </p>
            </div>
            <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
              <ShieldCheck className="w-5 h-5 text-indigo-400 mb-3" />
              <h3 className="font-display text-base font-semibold text-white">
                Exportable Case Reports
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Download formatted PDF case summaries and structured CSV exports compiled directly
                from your indexed documents and extracted timeline entries.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Security & Privacy */}
      <section id="security" className="border-b border-[#141D31]">
        <div className="max-w-[1280px] mx-auto px-6 py-20">
          <div className="rounded-xl border border-[#1E2A44] bg-[#0B1120] p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <p className="text-xs font-medium text-cyan-400 mb-3 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5" /> Privacy &amp; Analytical Integrity
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Local-first processing with honest forensic boundaries
              </h2>
              <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-2xl">
                This demonstration workspace stores accounts, cases, uploaded documents, search
                history, and activity logs in your browser using IndexedDB and local storage.
                Please use only fictional or non-confidential sample files during evaluation.
                Generated summaries and inferred document links are analytical aids, never
                independently verified legal or forensic conclusions.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-col gap-3">
              <button
                onClick={onEnterDemo}
                className="w-full px-5 py-3 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors"
              >
                Try Demo Workspace
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="w-full px-5 py-3 text-sm font-medium text-slate-200 border border-[#243252] hover:bg-white/[0.04] rounded-lg transition-colors"
              >
                Create Local Account
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="max-w-[1280px] mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <span>FORENSICQUERY · FOR06 Digital Evidence Intelligence Demonstration</span>
        <div className="flex items-center gap-5">
          <button onClick={() => onOpenAuth('login')} className="hover:text-slate-300 transition-colors">
            Sign In
          </button>
          <button onClick={onEnterDemo} className="hover:text-slate-300 transition-colors">
            Demo Access
          </button>
        </div>
      </footer>
    </div>
  );
}
