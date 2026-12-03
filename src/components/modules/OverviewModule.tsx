import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileWarning,
  Fingerprint,
  Megaphone,
  MessageSquare,
} from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';
import { downloadPayslipPDF, formatINR } from '../../lib/pdfGenerator';

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const OverviewModule: React.FC = () => {
  const {
    state,
    currentUser,
    setActiveModule,
    openAiWithPrompt,
  } = useHRMS();

  // Automatic biometric fingerprint check-in at 09:12 AM today
  const biometricStartMs = useMemo(() => {
    const d = new Date();
    d.setHours(9, 12, 0, 0);
    return d.getTime();
  }, []);

  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsedMs = useMemo(() => {
    return Math.max(0, nowMs - biometricStartMs);
  }, [biometricStartMs, nowMs]);

  // Progress toward 8-hour shift (28,800,000 ms)
  const shiftProgressPct = Math.min(100, Math.round((elapsedMs / (8 * 3600 * 1000)) * 100));

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const myAttendance = state.attendance.filter((a) => a.employeeId === currentUser.id);
  const missingPunch = myAttendance.find((a) => a.status === 'Missing Punch');
  const presentDays = myAttendance.filter((a) => ['Present', 'WFH', 'Late'].includes(a.status)).length;

  const clAvail = currentUser.leaveBalances['Casual Leave'].available;
  const slAvail = currentUser.leaveBalances['Sick Leave'].available;
  const elAvail = currentUser.leaveBalances['Earned Leave'].available;
  const totalAvailableLeaves = clAvail + slAvail + elAvail;
  const totalEntitlement =
    currentUser.leaveBalances['Casual Leave'].total +
    currentUser.leaveBalances['Sick Leave'].total +
    currentUser.leaveBalances['Earned Leave'].total;

  const myPayroll = state.payroll
    .filter((p) => p.employeeId === currentUser.id)
    .sort((a, b) => b.month.localeCompare(a.month));
  const latestPayslip = myPayroll[0];
  const prevPayslip = myPayroll[1];

  const myPendingRequests = state.requests.filter(
    (r) => r.employeeId === currentUser.id && r.status === 'Pending'
  );

  const recentActivities = state.requests
    .filter((r) => r.employeeId === currentUser.id)
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Overview Hero Banner with Brand Gradient + Biometric Shift Card */}
      <section
        className="rounded-xl p-6 text-white shadow-sm sm:p-8"
        style={{ background: 'linear-gradient(90deg, rgb(14, 44, 87), rgb(30, 96, 189))' }}
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-8">
            <div>
              <span className="inline-flex items-center rounded bg-white/10 px-2.5 py-1 text-xs font-semibold tracking-wide text-[#C7DFFF]">
                {currentUser.department} • {currentUser.workMode} • {todayFormatted}
              </span>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
                {greeting}, {currentUser.name.split(' ')[0]}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#D6E4F7]">
                Track your daily work hours, manage time off, review payslips, and stay up to date with Xerago policies — all in one workspace.
              </p>
            </div>

            {/* Focused Action Row */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveModule('leave')}
                className="btn-xerago-primary inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold"
              >
                <Calendar className="h-4 w-4" /> Apply for Leave
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('attendance')}
                className="group inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-[#249E5E]"
              >
                <Clock className="h-4 w-4 text-white/90 transition-colors group-hover:text-[#249E5E]" /> Correct Attendance
              </button>
              <button
                type="button"
                onClick={() => openAiWithPrompt('I need leave tomorrow')}
                className="group inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-[#249E5E]"
              >
                <MessageSquare className="h-4 w-4 text-white/90 transition-colors group-hover:text-[#249E5E]" /> Ask HR Assistant
              </button>
            </div>
          </div>

          {/* Today's Biometric Shift Card (Auto-synced via Fingerprint Check-In) */}
          <div className="flex flex-col justify-between rounded-lg bg-white p-5 text-[#1F1F1F] shadow-md lg:col-span-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5B6780]">
                Today’s Shift
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-[#EAF7EE] px-2 py-0.5 text-xs font-semibold text-[#0E811C]">
                <Fingerprint className="h-3.5 w-3.5" /> Biometric Synced
              </span>
            </div>

            <div className="my-4">
              <p className="font-mono text-3xl font-bold tracking-tight text-[#1F1F1F]">
                {formatElapsed(elapsedMs)}
              </p>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                <div
                  className="h-full rounded-full bg-[#249E5E] transition-all"
                  style={{ width: `${shiftProgressPct}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs text-[#5B6780]">
                <span>{shiftProgressPct}% of 8h shift</span>
                <span className="font-semibold text-[#1F1F1F]">In: 09:12 AM</span>
              </div>
            </div>

            <div className="rounded-md border border-[#E6ECF2] bg-[#F5F7FA] px-3 py-2.5 text-xs text-[#5B6780]">
              <p className="font-semibold text-[#1F1F1F]">Automatic Fingerprint Check-In</p>
              <p className="mt-0.5 leading-relaxed">
                Synced from Chennai Office Gate A. Check-out records automatically on exit.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Action Needed Notices (Clean Editorial Style) */}
      {state.settings.aiProactiveInsights &&
        (missingPunch || (latestPayslip && prevPayslip && latestPayslip.netSalary < prevPayslip.netSalary)) && (
          <section>
            <h2 className="text-lg font-bold text-[#1F1F1F]">Recommended Actions</h2>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              {missingPunch && (
                <div className="flex items-start justify-between gap-4 rounded-lg border border-[#DDE3EA] bg-white p-5 transition-shadow hover:shadow-md">
                  <div>
                    <p className="text-sm font-bold text-[#1F1F1F]">
                      Missing clock-out on {missingPunch.date}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#5B6780]">
                      Clock-in recorded at {missingPunch.clockIn}. Submit a regularisation before the 25th payroll cutoff.
                    </p>
                    <button
                      type="button"
                      onClick={() => openAiWithPrompt('I forgot to clock out yesterday')}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#249E5E] hover:underline"
                    >
                      Regularise now <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {latestPayslip && prevPayslip && latestPayslip.netSalary < prevPayslip.netSalary && (
                <div className="flex items-start justify-between gap-4 rounded-lg border border-[#DDE3EA] bg-white p-5 transition-shadow hover:shadow-md">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#E3F6EA] text-[#249E5E]">
                      <AlertCircle className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#1F1F1F]">
                        {latestPayslip.monthLabel} net pay changed by{' '}
                        {formatINR(latestPayslip.netSalary - prevPayslip.netSalary)}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#5B6780]">
                        Q3 TDS projection increased pending Section 80C proof upload (deadline: Dec 20).
                      </p>
                      <button
                        type="button"
                        onClick={() => openAiWithPrompt('Why is my salary lower this month?')}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#249E5E] hover:underline"
                      >
                        View salary breakdown <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

      {/* At-a-Glance Summary Cards (Clean Neutral Borders) */}
      <section>
        <h2 className="text-lg font-bold text-[#1F1F1F]">My Workspace Summary</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <button
            type="button"
            onClick={() => setActiveModule('leave')}
            className="flex flex-col justify-between rounded-lg border border-[#DDE3EA] bg-white p-5 text-left transition-shadow hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-[#5B6780]">
                  Leave Balance
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#EFFAF3] text-[#249E5E]">
                  <Calendar className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F1F1F]">{totalAvailableLeaves} days</p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E6ECF2]">
                <div
                  className="h-full bg-[#249E5E]"
                  style={{ width: `${Math.round((totalAvailableLeaves / totalEntitlement) * 100)}%` }}
                />
              </div>
            </div>
            <p className="mt-3 text-xs text-[#5B6780]">
              CL: {clAvail} • SL: {slAvail} • EL: {elAvail}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveModule('attendance')}
            className="flex flex-col justify-between rounded-lg border border-[#DDE3EA] bg-white p-5 text-left transition-shadow hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-[#5B6780]">
                  Attendance
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#EAF7EE] text-[#0E811C]">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F1F1F]">{presentDays} days</p>
            </div>
            <p className="mt-3 text-xs text-[#5B6780]">
              {missingPunch ? '1 missing punch to regularise' : 'All recent punches complete'}
            </p>
          </button>

          <div className="flex flex-col justify-between rounded-lg border border-[#DDE3EA] bg-white p-5 transition-shadow hover:shadow-md">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-[#5B6780]">
                  Latest Payslip
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#E6F4F1] text-[#0F766E]">
                  <CreditCard className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F1F1F]">
                {latestPayslip ? formatINR(latestPayslip.netSalary) : '—'}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="text-[#5B6780]">{latestPayslip?.monthLabel}</span>
              {latestPayslip && (
                <button
                  type="button"
                  onClick={() => downloadPayslipPDF(currentUser, latestPayslip)}
                  className="font-bold text-[#249E5E] hover:underline"
                >
                  Download PDF
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveModule('requests')}
            className="flex flex-col justify-between rounded-lg border border-[#DDE3EA] bg-white p-5 text-left transition-shadow hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-[#5B6780]">
                  Pending Requests
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#FEF5E7] text-[#B45309]">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F1F1F]">{myPendingRequests.length}</p>
            </div>
            <p className="mt-3 truncate text-xs text-[#5B6780]">
              {myPendingRequests[0] ? myPendingRequests[0].title : 'No pending requests'}
            </p>
          </button>
        </div>
      </section>

      {/* Editorial 3-Column Feed */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-[#D1D7DC] bg-white p-6">
          <h2 className="text-base font-bold text-[#1F1F1F]">Announcements</h2>
          <div className="mt-4 divide-y divide-[#E5E7EB]">
            {state.announcements.map((ann) => (
              <div key={ann.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#249E5E]">{ann.category}</span>
                  <span className="text-[#5B6780]">{ann.date}</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[#1F1F1F]">{ann.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5B6780]">{ann.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-[#D1D7DC] bg-white p-6">
          <h2 className="text-base font-bold text-[#1F1F1F]">Upcoming Holidays & Events</h2>
          <div className="mt-4 space-y-2.5">
            {state.holidays.slice(0, 3).map((hol) => (
              <div
                key={hol.id}
                className="flex items-center justify-between rounded border border-[#E5E7EB] bg-[#F5F7F8] px-3.5 py-2.5"
              >
                <div>
                  <p className="text-xs font-bold text-[#1F1F1F]">{hol.name}</p>
                  <p className="text-[11px] text-[#5B6780]">
                    {hol.date} • {hol.day}
                  </p>
                </div>
                <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0E811C] border border-[#D1D7DC]">
                  {hol.type}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-[#E5E7EB] pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#5B6780]">
              Upcoming Events
            </p>
            <div className="mt-2.5 space-y-2.5">
              {state.events.map((ev) => (
                <div key={ev.id} className="text-xs">
                  <p className="font-semibold text-[#1F1F1F]">{ev.title}</p>
                  <p className="text-[11px] text-[#5B6780]">
                    {ev.date} • {ev.time}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#D1D7DC] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1F1F1F]">Recent Activity</h2>
            <button
              type="button"
              onClick={() => setActiveModule('requests')}
              className="text-xs font-bold text-[#249E5E] hover:underline"
            >
              View all
            </button>
          </div>
          <div className="mt-4 divide-y divide-[#E5E7EB]">
            {recentActivities.length === 0 ? (
              <p className="text-xs text-[#5B6780]">No recent activity.</p>
            ) : (
              recentActivities.map((req) => (
                <div key={req.id} className="flex items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1F1F1F]">{req.title}</p>
                    <p className="mt-0.5 truncate text-xs text-[#5B6780]">{req.nextAction}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${
                      req.status === 'Approved'
                        ? 'bg-[#EDF7ED] text-[#0E811C]'
                        : req.status === 'Rejected'
                          ? 'bg-red-50 text-[#B91C1C]'
                          : req.status === 'Cancelled'
                            ? 'bg-[#F5F7F8] text-[#5B6780]'
                            : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
