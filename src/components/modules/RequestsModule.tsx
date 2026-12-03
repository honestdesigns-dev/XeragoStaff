import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ClipboardList,
  Clock,
  CreditCard,
  Home,
  LifeBuoy,
  Plus,
  X,
  XCircle,
} from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';
import { RequestStatus, RequestType } from '../../types/hrms';

const TYPE_VISUALS: Record<
  RequestType,
  { icon: React.ComponentType<{ className?: string }>; bg: string; color: string }
> = {
  Leave: { icon: Calendar, bg: 'bg-[#EFFAF3]', color: 'text-[#249E5E]' },
  'Attendance Correction': { icon: Clock, bg: 'bg-[#EFFAF3]', color: 'text-[#249E5E]' },
  WFH: { icon: Home, bg: 'bg-[#E6F4F1]', color: 'text-[#0F766E]' },
  'Payroll Query': { icon: CreditCard, bg: 'bg-[#FEF5E7]', color: 'text-[#B45309]' },
  'HR Support': { icon: LifeBuoy, bg: 'bg-[#F1F5F9]', color: 'text-[#334155]' },
};

export const RequestsModule: React.FC = () => {
  const { state, currentUser, cancelRequest, setActiveModule } = useHRMS();
  const [statusFilter, setStatusFilter] = useState<'All' | RequestStatus>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | RequestType>('All');

  const allMyRequests = useMemo(
    () =>
      state.requests
        .filter((r) => r.employeeId === currentUser.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.requests, currentUser.id]
  );

  const counts = useMemo(
    () => ({
      total: allMyRequests.length,
      pending: allMyRequests.filter((r) => r.status === 'Pending').length,
      approved: allMyRequests.filter((r) => r.status === 'Approved').length,
      closed: allMyRequests.filter((r) => r.status === 'Rejected' || r.status === 'Cancelled').length,
    }),
    [allMyRequests]
  );

  const filteredRequests = useMemo(() => {
    return allMyRequests
      .filter((r) => (statusFilter === 'All' ? true : r.status === statusFilter))
      .filter((r) => (typeFilter === 'All' ? true : r.type === typeFilter));
  }, [allMyRequests, statusFilter, typeFilter]);

  return (
    <div className="space-y-6">
      {/* Engaging Gradient Hero Banner with Frosted Stat Pods */}
      <section
        className="rounded-xl p-6 text-white shadow-md sm:p-8"
        style={{
          background: 'linear-gradient(120deg, rgb(14, 44, 87) 0%, rgb(30, 96, 189) 65%, rgb(36, 158, 94) 100%)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#D6E8FF]">
              <ClipboardList className="h-3.5 w-3.5" /> Real-Time Request Tracker
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">My Requests</h1>
            <p className="mt-1.5 text-sm text-[#D6E4F7]">
              Follow every leave, attendance regularisation, WFH, and payroll request through each approval stage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('leave')}
            className="btn-xerago-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" /> New Leave Request
          </button>
        </div>

        {/* 4 Clean White KPI Cards inside Hero */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6780]">Total</p>
            <p className="mt-1 text-2xl font-bold text-[#1F1F1F]">{counts.total}</p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6780]">Pending</p>
            <p className="mt-1 text-2xl font-bold text-[#B45309]">{counts.pending}</p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6780]">Approved</p>
            <p className="mt-1 text-2xl font-bold text-[#249E5E]">{counts.approved}</p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6780]">Closed</p>
            <p className="mt-1 text-2xl font-bold text-[#5B6780]">{counts.closed}</p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DDE3EA] bg-white px-5 py-3 shadow-2xs">
        <div className="flex flex-wrap gap-2" role="tablist">
          {(['All', 'Pending', 'Approved', 'Rejected', 'Cancelled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${statusFilter === st
                ? 'btn-xerago-primary'
                : 'bg-[#F2F5F9] text-[#5B6780] hover:bg-[#E6ECF2] hover:text-[#1F1F1F]'
                }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by request type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'All' | RequestType)}
          className="rounded-md border border-[#B6C4D6] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1F1F]"
        >
          <option value="All">All Request Types</option>
          <option value="Leave">Leave</option>
          <option value="Attendance Correction">Attendance Correction</option>
          <option value="WFH">Work From Home</option>
          <option value="Payroll Query">Payroll Query</option>
          <option value="HR Support">HR Support</option>
        </select>
      </div>

      {/* Engaging Request Cards */}
      {filteredRequests.length === 0 ? (
        <div className="rounded-xl border border-[#DDE3EA] bg-white p-12 text-center shadow-xs">
          <ClipboardList className="mx-auto h-10 w-10 text-[#94A3B8]" />
          <p className="mt-3 text-base font-bold text-[#1F1F1F]">No requests found</p>
          <p className="mt-1 text-sm text-[#5B6780]">
            Try switching status filters or submit a new leave request.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredRequests.map((req) => {
            const vis = TYPE_VISUALS[req.type];
            const Icon = vis.icon;
            const headerBg =
              req.status === 'Approved'
                ? 'linear-gradient(135deg, #EFFAF3 0%, #FFFFFF 100%)'
                : req.status === 'Pending'
                  ? 'linear-gradient(135deg, #FFF9EE 0%, #FFFFFF 100%)'
                  : 'linear-gradient(135deg, #F5F7FA 0%, #FFFFFF 100%)';

            return (
              <div
                key={req.id}
                className="overflow-hidden rounded-xl border border-[#DDE3EA] bg-white shadow-xs transition-shadow hover:shadow-md"
              >
                {/* Soft Gradient Card Header */}
                <div
                  className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EEF2F6] p-6"
                  style={{ background: headerBg }}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${vis.bg} ${vis.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-bold text-[#1F1F1F] shadow-2xs">
                          {req.id}
                        </span>
                        <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-[#5B6780]">
                          {req.type}
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-lg font-bold text-[#1F1F1F]">{req.title}</h2>
                      <p className="mt-0.5 text-sm text-[#5B6780]">{req.summary}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3.5 py-1 text-xs font-bold ${req.status === 'Approved'
                        ? 'bg-[#249E5E] text-white'
                        : req.status === 'Rejected'
                          ? 'bg-[#B91C1C] text-white'
                          : req.status === 'Cancelled'
                            ? 'bg-[#E6ECF2] text-[#5B6780]'
                            : 'bg-[#FEF0D7] text-[#B45309]'
                        }`}
                    >
                      {req.status}
                    </span>
                    {req.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => cancelRequest(req.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#DDE3EA] bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-red-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>

                {/* Connected Gradient Progress Stepper */}
                <div className="p-6">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-4">
                    {req.timeline.map((step, idx) => {
                      const isLast = idx === req.timeline.length - 1;
                      return (
                        <div key={idx} className="relative flex flex-col">
                          <div className="flex items-center">
                            <span
                              className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-2xs ${step.status === 'completed'
                                ? 'bg-[#249E5E] text-white'
                                : step.status === 'rejected'
                                  ? 'bg-[#B91C1C] text-white'
                                  : step.status === 'current'
                                    ? 'border-2 border-[#249E5E] bg-[#EFFAF3] text-[#249E5E]'
                                    : 'border border-[#CBD5E1] bg-white text-[#94A3B8]'
                                }`}
                            >
                              {step.status === 'completed' ? (
                                <Check className="h-4 w-4" />
                              ) : step.status === 'rejected' ? (
                                <X className="h-4 w-4" />
                              ) : step.status === 'current' ? (
                                <Clock className="h-4 w-4" />
                              ) : (
                                idx + 1
                              )}
                            </span>
                            {!isLast && (
                              <div
                                className={`hidden h-1 flex-1 rounded-full md:block ${
                                  step.status === 'completed' ? 'bg-[#249E5E]' : 'bg-[#E6ECF2]'
                                }`}
                              />
                            )}
                          </div>

                          <div className="mt-3 pr-4">
                            <p className="text-sm font-bold text-[#1F1F1F]">{step.label}</p>
                            <p className="text-xs text-[#5B6780]">
                              {step.actorName} • {step.actorRole}
                            </p>
                            {step.timestamp && (
                              <p className="mt-0.5 text-[11px] text-[#7A869A]">{step.timestamp}</p>
                            )}
                            {step.comment && (
                              <p className="mt-2 rounded-lg bg-[#F5F7FA] px-3 py-2 text-xs italic text-[#334155]">
                                “{step.comment}”
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Next Expected Action Strip */}
                  <div
                    className="mt-5 flex items-center justify-between rounded-lg px-4 py-3 text-xs"
                    style={{ background: 'linear-gradient(90deg, #EFFAF3 0%, #EFFAF3 100%)' }}
                  >
                    <span className="text-[#334155]">
                      <strong className="text-[#0E2C57]">Next expected action:</strong> {req.nextAction}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
