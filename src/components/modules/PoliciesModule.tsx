import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Download,
  FileText,
  HeartPulse,
  Home,
  Lock,
  MessageSquare,
  Palmtree,
  Plane,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';
import { downloadPolicyPDF } from '../../lib/pdfGenerator';
import { PolicyCategory, PolicyDocument } from '../../types/hrms';

const CATEGORIES: Array<'All' | PolicyCategory> = [
  'All',
  'Leave',
  'Attendance',
  'Work-from-Home',
  'Travel & Reimbursement',
  'Employee Benefits',
  'Code of Conduct',
  'Holiday',
  'IT & Security',
];

const CATEGORY_VISUALS: Record<
  PolicyCategory,
  { icon: React.ComponentType<{ className?: string }>; bg: string; color: string }
> = {
  Leave: { icon: Palmtree, bg: 'bg-[#EFFAF3]', color: 'text-[#249E5E]' },
  Attendance: { icon: Clock, bg: 'bg-[#EFFAF3]', color: 'text-[#249E5E]' },
  'Work-from-Home': { icon: Home, bg: 'bg-[#E6F4F1]', color: 'text-[#0F766E]' },
  'Travel & Reimbursement': { icon: Plane, bg: 'bg-[#EFFAF3]', color: 'text-[#249E5E]' },
  'Employee Benefits': { icon: HeartPulse, bg: 'bg-[#EAF7EE]', color: 'text-[#059669]' },
  'Code of Conduct': { icon: ShieldCheck, bg: 'bg-[#EEF2F6]', color: 'text-[#249E5E]' },
  Holiday: { icon: Calendar, bg: 'bg-[#FEF5E7]', color: 'text-[#B45309]' },
  'IT & Security': { icon: Lock, bg: 'bg-[#F1F5F9]', color: 'text-[#334155]' },
};

export const PoliciesModule: React.FC = () => {
  const { state, selectedPolicyId, clearSelectedPolicy, openAiWithPrompt } = useHRMS();

  const [category, setCategory] = useState<'All' | PolicyCategory>('All');
  const [activePolicyId, setActivePolicyId] = useState<string>(state.policies[0]?.id || '');

  useEffect(() => {
    if (selectedPolicyId) {
      setActivePolicyId(selectedPolicyId);
      setCategory('All');
      clearSelectedPolicy();
    }
  }, [selectedPolicyId, clearSelectedPolicy]);

  const filtered = useMemo(() => {
    return state.policies.filter((p) => category === 'All' || p.category === category);
  }, [state.policies, category]);

  const activeDoc: PolicyDocument | null =
    filtered.find((p) => p.id === activePolicyId) || filtered[0] || null;

  const ActiveIcon = activeDoc ? CATEGORY_VISUALS[activeDoc.category].icon : BookOpen;

  return (
    <div className="space-y-6">
      {/* Engaging Brand Gradient Hero with Integrated Search */}
      <section
        className="relative overflow-hidden rounded-xl p-6 text-white shadow-md sm:p-8"
        style={{
          background: 'linear-gradient(120deg, rgb(14, 44, 87) 0%, rgb(30, 96, 189) 65%, rgb(24, 134, 108) 100%)',
        }}
      >
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#D6E8FF]">
              <BookOpen className="h-3.5 w-3.5" /> Xerago Knowledge Base • {state.policies.length} Official Policies
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
              Company Policies
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#D6E4F7]">
              Everything you need to know about leave, hybrid work, benefits, travel, and security — written clearly and always up to date.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openAiWithPrompt('What is the work from home policy?')}
            className="btn-xerago-primary inline-flex shrink-0 items-center gap-2 self-start rounded-md px-5 py-2.5 text-sm font-semibold lg:self-end"
          >
            <MessageSquare className="h-4 w-4" /> Ask Policy Assistant
          </button>
        </div>
      </section>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              category === cat
                ? 'btn-xerago-primary'
                : 'border border-[#DDE3EA] bg-white text-[#5B6780] hover:bg-[#F2F5F9] hover:text-[#1F1F1F]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Master-Detail Split Layout */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DDE3EA] bg-white p-12 text-center shadow-xs">
          <BookOpen className="mx-auto h-10 w-10 text-[#94A3B8]" />
          <p className="mt-3 text-base font-bold text-[#1F1F1F]">No matching policies found</p>
          <p className="mt-1 text-sm text-[#5B6780]">
            Try another keyword or clear your category filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Visual Policy Directory */}
          <aside className="overflow-hidden rounded-xl border border-[#DDE3EA] bg-white shadow-xs lg:col-span-4 lg:self-start">
            <div className="border-b border-[#EEF2F6] bg-[#FAFBFD] px-5 py-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#5B6780]">
                All Documents ({filtered.length})
              </p>
            </div>
            <div className="divide-y divide-[#EEF2F6] max-h-[680px] overflow-y-auto">
              {filtered.map((pol) => {
                const isSelected = activeDoc?.id === pol.id;
                const vis = CATEGORY_VISUALS[pol.category];
                const Icon = vis.icon;
                return (
                  <button
                    key={pol.id}
                    type="button"
                    onClick={() => setActivePolicyId(pol.id)}
                    className={`flex w-full items-start gap-3.5 px-4 py-4 text-left transition-all ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#EFFAF3] to-white'
                        : 'bg-white hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${vis.bg} ${vis.color}`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[#5B6780]">
                          {pol.category}
                        </span>
                        {pol.recentlyUpdated && (
                          <span className="rounded-full bg-[#EAF7EE] px-2 py-0.5 text-[10px] font-bold text-[#249E5E]">
                            Updated
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-1 text-sm font-bold leading-snug ${
                          isSelected ? 'text-[#249E5E]' : 'text-[#1F1F1F]'
                        }`}
                      >
                        {pol.title}
                      </p>
                      <p className="mt-1 text-xs text-[#5B6780]">
                        {pol.version} • {pol.lastUpdated}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right: Elevated Document Reader */}
          {activeDoc && (
            <article className="overflow-hidden rounded-xl border border-[#DDE3EA] bg-white shadow-xs lg:col-span-8">
              {/* Soft Gradient Document Header */}
              <div
                className="border-b border-[#E5E7EB] p-6 sm:p-7"
                style={{
                  background: 'linear-gradient(135deg, #EFFAF3 0%, #EFFAF3 100%)',
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs ${CATEGORY_VISUALS[activeDoc.category].color}`}
                    >
                      <ActiveIcon className="h-6 w-6" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-[#1F1F1F] shadow-2xs">
                          {activeDoc.category}
                        </span>
                        <span className="rounded-full bg-[#249E5E]/15 px-2.5 py-0.5 text-xs font-bold text-[#187444]">
                          {activeDoc.version}
                        </span>
                      </div>
                      <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#1F1F1F]">
                        {activeDoc.title}
                      </h2>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openAiWithPrompt(`Explain the ${activeDoc.title} in simple terms`)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#DDE3EA] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F1F1F] shadow-2xs hover:bg-[#FAFBFD]"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[#249E5E]" /> Ask Assistant
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadPolicyPDF(activeDoc)}
                      className="btn-xerago-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PDF
                    </button>
                  </div>
                </div>

                {/* Metadata Chips */}
                <div className="mt-5 flex flex-wrap gap-3 text-xs text-[#5B6780]">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-white/80 px-3 py-1.5">
                    <UserCheck className="h-3.5 w-3.5 text-[#249E5E]" /> Owner: <strong className="text-[#1F1F1F]">{activeDoc.owner}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-white/80 px-3 py-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#249E5E]" /> Effective: <strong className="text-[#1F1F1F]">{activeDoc.effectiveDate}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-white/80 px-3 py-1.5">
                    <FileText className="h-3.5 w-3.5 text-[#5B6780]" /> Updated: <strong className="text-[#1F1F1F]">{activeDoc.lastUpdated}</strong>
                  </span>
                </div>
              </div>

              {/* Document Body */}
              <div className="p-6 sm:p-7 space-y-6">
                <div className="rounded-xl bg-[#F5F7FA] p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#249E5E]">
                    At a Glance
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1F1F1F]">{activeDoc.summary}</p>
                </div>

                <div className="space-y-4">
                  {activeDoc.sections.map((sec, idx) => (
                    <section
                      key={idx}
                      className="flex gap-4 rounded-xl bg-[#FAFBFD] p-5 transition-colors hover:bg-[#F5F7FA]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0E2C57] text-xs font-bold text-white">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <h3 className="text-base font-bold text-[#1F1F1F]">
                          {sec.heading.replace(/^\d+\.\s*/, '')}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">{sec.body}</p>
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            </article>
          )}
        </div>
      )}
    </div>
  );
};
