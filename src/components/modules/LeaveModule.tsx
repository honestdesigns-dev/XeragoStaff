import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  Paperclip,
  Plus,
  X,
  XCircle,
} from 'lucide-react';
import { calculateWorkingDays, useHRMS } from '../../context/HRMSContext';
import { getRelativeDateISO } from '../../data/seedData';
import { LeaveType } from '../../types/hrms';

type LeaveTab = 'requests' | 'calendar' | 'holidays';

function formatReadableDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const LeaveModule: React.FC = () => {
  const { state, currentUser, submitLeaveRequest, cancelRequest } = useHRMS();

  const [activeTab, setActiveTab] = useState<LeaveTab>('requests');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Form state inside focused slide-over drawer
  const [leaveType, setLeaveType] = useState<LeaveType>('Casual Leave');
  const [startDate, setStartDate] = useState(getRelativeDateISO(1));
  const [endDate, setEndDate] = useState(getRelativeDateISO(1));
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDaySession, setHalfDaySession] = useState<'First Half' | 'Second Half'>('First Half');
  const [reason, setReason] = useState('');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const dayCalc = useMemo(
    () => calculateWorkingDays(startDate, endDate, state.holidays, isHalfDay),
    [startDate, endDate, state.holidays, isHalfDay]
  );

  const selectedBucket = currentUser.leaveBalances[leaveType];
  const remainingAfter = Math.max(0, selectedBucket.available - dayCalc.workingDays);
  const needsMedicalCert = leaveType === 'Sick Leave' && dayCalc.workingDays > 2;

  const myLeaveRequests = useMemo(
    () =>
      state.requests
        .filter((r) => r.employeeId === currentUser.id && r.type === 'Leave')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.requests, currentUser.id]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!reason.trim()) {
      setFormError('Please enter a short reason for your manager.');
      return;
    }

    const res = submitLeaveRequest({
      leaveType,
      startDate,
      endDate,
      isHalfDay: isHalfDay && startDate === endDate,
      halfDaySession,
      reason: reason.trim(),
      attachmentName: attachmentName || undefined,
      createdByAI: false,
    });

    if (!res.ok) {
      setFormError(res.error || 'Could not submit leave request.');
    } else {
      setReason('');
      setAttachmentName('');
      setDrawerOpen(false);
      setActiveTab('requests');
    }
  };

  // Current month calendar grid
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const monthName = today.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const holidayMap = new Map(state.holidays.map((h) => [h.date, h]));

  const leaveMeta: Record<LeaveType, string> = {
    'Casual Leave': 'Resets Dec 31 • No carry forward',
    'Sick Leave': 'Medical cert required if > 2 days',
    'Earned Leave': 'Carry forward up to 15 days',
  };

  return (
    <div className="space-y-6">
      {/* Calm, Human-Centered Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F1F1F]">Leave Management</h1>
          <p className="mt-1 text-sm text-[#5B6780]">
            Check your remaining balances, review upcoming holidays, or request time off.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setDrawerOpen(true);
          }}
          className="btn-xerago-primary inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" /> Apply for Leave
        </button>
      </div>

      {/* Unified Horizontal Leave Balance Strip (Clean HCD — no visual clutter) */}
      <section
        aria-label="Leave balances"
        className="grid grid-cols-1 divide-y divide-[#E5E7EB] rounded-lg border border-[#DDE3EA] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      >
        {(['Casual Leave', 'Sick Leave', 'Earned Leave'] as LeaveType[]).map((type) => {
          const b = currentUser.leaveBalances[type];
          return (
            <div key={type} className="p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6780]">{type}</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#1F1F1F]">{b.available}</span>
                <span className="text-sm text-[#5B6780]">of {b.total} days available</span>
              </div>
              <p className="mt-2 text-xs text-[#5B6780]">
                {b.used} used {b.pending > 0 ? `• ${b.pending} pending approval` : '• 0 pending'}
              </p>
              <p className="mt-1 text-[11px] text-[#7A869A]">{leaveMeta[type]}</p>
            </div>
          );
        })}
      </section>

      {/* Progressive Disclosure Tabs */}
      <div>
        <div className="flex gap-6 border-b border-[#DDE3EA]" role="tablist">
          {(
            [
              { id: 'requests', label: `My Requests (${myLeaveRequests.length})` },
              { id: 'calendar', label: 'Leave Calendar' },
              { id: 'holidays', label: `Holidays (${state.holidays.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition-colors ${
                activeTab === t.id
                  ? 'border-[#249E5E] text-[#1F1F1F]'
                  : 'border-transparent text-[#5B6780] hover:text-[#1F1F1F]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: My Leave Requests */}
        {activeTab === 'requests' && (
          <div className="mt-5 overflow-hidden rounded-lg border border-[#DDE3EA] bg-white">
            {myLeaveRequests.length === 0 ? (
              <div className="p-12 text-center">
                <CalendarIcon className="mx-auto h-8 w-8 text-[#94A3B8]" />
                <p className="mt-3 text-sm font-semibold text-[#1F1F1F]">No leave requests yet</p>
                <p className="mt-1 text-xs text-[#5B6780]">
                  When you apply for time off, your requests and approval status will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5E7EB] bg-[#FAFBFD] text-xs font-semibold text-[#5B6780]">
                    <tr>
                      <th className="px-6 py-3.5">Leave Type</th>
                      <th className="px-6 py-3.5">Dates</th>
                      <th className="px-6 py-3.5">Duration</th>
                      <th className="px-6 py-3.5">Reason</th>
                      <th className="px-6 py-3.5">Approver</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F6]">
                    {myLeaveRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-[#FAFBFD]">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-[#1F1F1F]">{req.metadata.leaveType}</p>
                          <p className="font-mono text-[11px] text-[#5B6780]">{req.id}</p>
                        </td>
                        <td className="px-6 py-4 text-xs text-[#1F1F1F]">
                          {req.metadata.startDate === req.metadata.endDate
                            ? formatReadableDate(req.metadata.startDate)
                            : `${formatReadableDate(req.metadata.startDate)} – ${formatReadableDate(req.metadata.endDate)}`}
                        </td>
                        <td className="px-6 py-4 text-xs font-medium text-[#1F1F1F]">
                          {req.metadata.days} {req.metadata.days === 1 ? 'day' : 'days'}
                          {req.metadata.isHalfDay ? ` (${req.metadata.halfDaySession})` : ''}
                        </td>
                        <td className="max-w-xs truncate px-6 py-4 text-xs text-[#5B6780]">
                          {req.metadata.reason || req.summary}
                        </td>
                        <td className="px-6 py-4 text-xs text-[#5B6780]">{req.approverName}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              req.status === 'Approved'
                                ? 'bg-[#EAF7EE] text-[#0E811C]'
                                : req.status === 'Rejected'
                                  ? 'bg-red-50 text-[#B91C1C]'
                                  : req.status === 'Cancelled'
                                    ? 'bg-[#F2F5F9] text-[#5B6780]'
                                    : 'bg-[#FEF5E7] text-[#B45309]'
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right text-xs">
                          {req.status === 'Pending' ? (
                            <button
                              type="button"
                              onClick={() => cancelRequest(req.id)}
                              className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] hover:underline"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Cancel
                            </button>
                          ) : (
                            <span className="text-[#94A3B8]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Spacious Monthly Leave Calendar */}
        {activeTab === 'calendar' && (
          <div className="mt-5 rounded-lg border border-[#DDE3EA] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
              <h2 className="text-base font-bold text-[#1F1F1F]">{monthName}</h2>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#5B6780]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#249E5E]" /> Today
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" /> Your Leave
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#249E5E]" /> Public Holiday
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-[#5B6780]">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1.5">{d}</div>
              ))}
              {Array.from({ length: firstDayOffset }).map((_, i) => (
                <div key={`empty-${i}`} className="h-16 rounded-md bg-[#FAFBFD]" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                const isToday = dayNum === today.getDate();
                const hol = holidayMap.get(iso);
                const leaveMatch = myLeaveRequests.find(
                  (r) =>
                    (r.status === 'Approved' || r.status === 'Pending') &&
                    r.metadata.startDate &&
                    r.metadata.endDate &&
                    iso >= r.metadata.startDate &&
                    iso <= r.metadata.endDate
                );

                return (
                  <div
                    key={dayNum}
                    className={`flex h-16 flex-col items-start justify-between rounded-md border p-2 text-left ${
                      isToday
                        ? 'border-[#249E5E] bg-[#EFFAF3]'
                        : leaveMatch
                          ? 'border-[#F5D0A9] bg-[#FFFBF2]'
                          : hol
                            ? 'border-[#B7E4C7] bg-[#F1FBF5]'
                            : 'border-[#EEF2F6] bg-white'
                    }`}
                  >
                    <span
                      className={`text-xs font-semibold ${
                        isToday ? 'text-[#249E5E]' : 'text-[#1F1F1F]'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {hol && (
                      <span className="w-full truncate rounded bg-[#249E5E]/15 px-1 py-0.5 text-[10px] font-semibold text-[#187444]">
                        {hol.name}
                      </span>
                    )}
                    {!hol && leaveMatch && (
                      <span className="w-full truncate rounded bg-[#FEF0D7] px-1 py-0.5 text-[10px] font-semibold text-[#B45309]">
                        {leaveMatch.metadata.leaveType}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Clean Holiday Schedule */}
        {activeTab === 'holidays' && (
          <div className="mt-5 overflow-hidden rounded-lg border border-[#DDE3EA] bg-white">
            <div className="divide-y divide-[#EEF2F6]">
              {state.holidays.map((h) => (
                <div key={h.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="text-sm font-semibold text-[#1F1F1F]">{h.name}</p>
                    <p className="text-xs text-[#5B6780]">
                      {formatReadableDate(h.date)} • {h.day}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      h.type === 'Public'
                        ? 'bg-[#EAF7EE] text-[#0E811C]'
                        : 'bg-[#EFFAF3] text-[#249E5E]'
                    }`}
                  >
                    {h.type} Holiday
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Focused, Distraction-Free Apply for Leave Slide-Over Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#1F1F1F]">Apply for Leave</h2>
                <p className="text-xs text-[#5B6780]">
                  Sent to {currentUser.managerName} for approval
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close form"
                className="rounded-md p-1.5 text-[#5B6780] hover:bg-[#F5F7FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col justify-between overflow-y-auto p-6">
              <div className="space-y-5">
                <div>
                  <label htmlFor="drawer-leave-type" className="block text-xs font-bold text-[#1F1F1F]">
                    Leave Type
                  </label>
                  <select
                    id="drawer-leave-type"
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                    className="mt-1.5 w-full rounded-md border border-[#B6C4D6] bg-white px-3 py-2.5 text-sm text-[#1F1F1F] focus:border-[#249E5E] focus:outline-none"
                  >
                    <option value="Casual Leave">
                      Casual Leave ({currentUser.leaveBalances['Casual Leave'].available} days available)
                    </option>
                    <option value="Sick Leave">
                      Sick Leave ({currentUser.leaveBalances['Sick Leave'].available} days available)
                    </option>
                    <option value="Earned Leave">
                      Earned Leave ({currentUser.leaveBalances['Earned Leave'].available} days available)
                    </option>
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="drawer-start" className="block text-xs font-bold text-[#1F1F1F]">
                      Start Date
                    </label>
                    <input
                      id="drawer-start"
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        if (e.target.value > endDate) setEndDate(e.target.value);
                        if (e.target.value !== endDate) setIsHalfDay(false);
                      }}
                      className="mt-1.5 w-full rounded-md border border-[#B6C4D6] px-3 py-2.5 text-sm text-[#1F1F1F]"
                    />
                  </div>
                  <div>
                    <label htmlFor="drawer-end" className="block text-xs font-bold text-[#1F1F1F]">
                      End Date
                    </label>
                    <input
                      id="drawer-end"
                      type="date"
                      required
                      min={startDate}
                      value={endDate}
                      onChange={(e) => {
                        setEndDate(e.target.value);
                        if (e.target.value !== startDate) setIsHalfDay(false);
                      }}
                      className="mt-1.5 w-full rounded-md border border-[#B6C4D6] px-3 py-2.5 text-sm text-[#1F1F1F]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1F1F1F]">
                    <input
                      type="checkbox"
                      checked={isHalfDay}
                      disabled={startDate !== endDate}
                      onChange={(e) => setIsHalfDay(e.target.checked)}
                      className="h-4 w-4 rounded border-[#8A94A6] text-[#249E5E]"
                    />
                    <span>Request half-day</span>
                  </label>
                  {isHalfDay && startDate === endDate && (
                    <div className="flex gap-2 text-xs">
                      {(['First Half', 'Second Half'] as const).map((sess) => (
                        <button
                          key={sess}
                          type="button"
                          onClick={() => setHalfDaySession(sess)}
                          className={`rounded border px-3 py-1 font-semibold ${
                            halfDaySession === sess
                              ? 'border-[#249E5E] bg-[#EAF7EE] text-[#187444]'
                              : 'border-[#DDE3EA] text-[#5B6780]'
                          }`}
                        >
                          {sess}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Clear Balance Summary */}
                <div className="rounded-md border border-[#E5E7EB] bg-[#FAFBFD] p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5B6780]">Working days requested</span>
                    <span className="font-bold text-[#1F1F1F]">{dayCalc.workingDays} day(s)</span>
                  </div>
                  <div className="mt-2 flex justify-between">
                    <span className="text-[#5B6780]">Balance after approval</span>
                    <span
                      className={`font-bold ${
                        selectedBucket.available < dayCalc.workingDays ? 'text-[#B91C1C]' : 'text-[#0E811C]'
                      }`}
                    >
                      {remainingAfter} day(s) remaining
                    </span>
                  </div>
                </div>

                <div>
                  <label htmlFor="drawer-reason" className="block text-xs font-bold text-[#1F1F1F]">
                    Reason
                  </label>
                  <textarea
                    id="drawer-reason"
                    rows={3}
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Add a brief note for your reporting manager..."
                    className="mt-1.5 w-full rounded-md border border-[#B6C4D6] px-3 py-2 text-sm text-[#1F1F1F]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-bold text-[#1F1F1F]">
                    Supporting Document {needsMedicalCert ? '(Required)' : '(Optional)'}
                  </span>
                  <div className="mt-1.5 flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DDE3EA] bg-[#FAFBFD] px-3 py-2 text-xs font-semibold text-[#1F1F1F] hover:bg-[#F2F5F9]">
                      <Paperclip className="h-3.5 w-3.5 text-[#5B6780]" />
                      {attachmentName ? 'Replace File' : 'Upload File'}
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
                      />
                    </label>
                    {attachmentName && (
                      <span className="text-xs font-medium text-[#1F1F1F]">{attachmentName}</span>
                    )}
                  </div>
                </div>

                {formError && (
                  <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-[#B91C1C]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#E5E7EB] pt-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-md border border-[#DDE3EA] bg-white px-4 py-2.5 text-xs font-semibold text-[#1F1F1F] hover:bg-[#F5F7FA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-xerago-primary inline-flex items-center gap-1.5 rounded-md px-5 py-2.5 text-xs font-semibold"
                >
                  <CheckCircle2 className="h-4 w-4" /> Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
