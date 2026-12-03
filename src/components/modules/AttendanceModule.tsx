import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  Fingerprint,
  MessageSquare,
  X,
} from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';
import { AttendanceRecord } from '../../types/hrms';

function formatMins(mins: number): string {
  if (!mins) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function formatTimer(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AttendanceModule: React.FC = () => {
  const {
    state,
    currentUser,
    submitAttendanceCorrection,
    openAiWithPrompt,
  } = useHRMS();

  const biometricStartMs = useMemo(() => {
    const d = new Date();
    d.setHours(9, 12, 0, 0);
    return d.getTime();
  }, []);

  const [nowMs, setNowMs] = useState(Date.now());
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [correctModalRecord, setCorrectModalRecord] = useState<AttendanceRecord | null>(null);
  const [reqClockIn, setReqClockIn] = useState('09:15');
  const [reqClockOut, setReqClockOut] = useState('18:30');
  const [reqReason, setReqReason] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsedMs = useMemo(() => Math.max(0, nowMs - biometricStartMs), [biometricStartMs, nowMs]);

  const myRecords = useMemo(
    () =>
      state.attendance
        .filter((a) => a.employeeId === currentUser.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.attendance, currentUser.id]
  );

  const missingRecords = myRecords.filter((r) => r.status === 'Missing Punch');
  const filteredRecords = myRecords.filter((r) =>
    statusFilter === 'All' ? true : r.status === statusFilter
  );

  const stats = useMemo(() => {
    const present = myRecords.filter((r) => r.status === 'Present').length;
    const wfh = myRecords.filter((r) => r.status === 'WFH').length;
    const late = myRecords.filter((r) => r.status === 'Late').length;
    const early = myRecords.filter((r) => r.status === 'Early Departure').length;
    return { present, wfh, late, early };
  }, [myRecords]);

  const openCorrection = (rec: AttendanceRecord) => {
    setCorrectModalRecord(rec);
    setReqClockIn(rec.clockIn || '09:15');
    setReqClockOut(rec.clockOut || '18:30');
    setReqReason(rec.status === 'Missing Punch' ? 'Forgot to clock out at end of shift.' : '');
    setModalError(null);
  };

  const handleCorrectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctModalRecord) return;
    const res = submitAttendanceCorrection({
      date: correctModalRecord.date,
      requestedClockIn: reqClockIn,
      requestedClockOut: reqClockOut,
      reason: reqReason.trim() || 'Attendance regularisation request',
      createdByAI: false,
    });
    if (!res.ok) {
      setModalError(res.error || 'Invalid input');
    } else {
      setCorrectModalRecord(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#1F1F1F]">Attendance Management</h1>
          <p className="text-sm text-[#5B6780]">
            Track daily working hours, WFH logs, and regularise missed punches transparently.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAiWithPrompt('I forgot to clock out yesterday')}
          className="btn-xerago-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2.5 text-xs font-semibold"
        >
          <MessageSquare className="h-3.5 w-3.5" /> Regularise via Assistant
        </button>
      </div>

      {/* Automatic Biometric Sync + Summary Stats */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="flex flex-col justify-between rounded-lg border border-[#D1D7DC] bg-white p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6780]">
              Biometric Check-In
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-[#EAF7EE] px-2 py-0.5 text-[11px] font-semibold text-[#0E811C]">
              <Fingerprint className="h-3.5 w-3.5" /> Auto-Synced
            </span>
          </div>

          <div className="my-4 flex items-baseline justify-between">
            <p className="font-mono text-3xl font-semibold text-[#1F1F1F]">{formatTimer(elapsedMs)}</p>
            <span className="text-xs font-medium text-[#5B6780]">Checked in: 09:12 AM</span>
          </div>

          <p className="rounded-md bg-[#F5F7FA] px-3 py-2 text-xs text-[#5B6780]">
            Attendance starts automatically via office fingerprint check-in (Gate A). Missed punches can be regularised below.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:col-span-3">
          <div className="rounded-lg border border-[#D1D7DC] bg-white p-4">
            <p className="text-xs text-[#5B6780]">Office Present</p>
            <p className="mt-2 text-2xl font-semibold text-emerald-700">{stats.present}</p>
            <p className="mt-1 text-[11px] text-slate-400">days logged</p>
          </div>
          <div className="rounded-lg border border-[#D1D7DC] bg-white p-4">
            <p className="text-xs text-[#5B6780]">Work From Home</p>
            <p className="mt-2 text-2xl font-semibold text-[#249E5E]">{stats.wfh}</p>
            <p className="mt-1 text-[11px] text-slate-400">hybrid days</p>
          </div>
          <div className="rounded-lg border border-[#D1D7DC] bg-white p-4">
            <p className="text-xs text-[#5B6780]">Late Arrivals</p>
            <p className="mt-2 text-2xl font-semibold text-amber-600">{stats.late}</p>
            <p className="mt-1 text-[11px] text-slate-400">past 09:45 grace</p>
          </div>
          <div className="rounded-lg border border-[#D1D7DC] bg-white p-4">
            <p className="text-xs text-[#5B6780]">Early Departures</p>
            <p className="mt-2 text-2xl font-semibold text-slate-700">{stats.early}</p>
            <p className="mt-1 text-[11px] text-slate-400">before 06:00 PM</p>
          </div>
        </div>
      </div>

      {/* Attendance Log Table */}
      <div className="rounded-lg border border-[#D1D7DC] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D1D7DC] px-5 py-4">
          <h2 className="text-sm font-semibold text-[#1F1F1F]">Daily Attendance Log</h2>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Present', 'WFH', 'Late', 'Missing Punch', 'Early Departure'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  statusFilter === st
                    ? 'bg-[#249E5E] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F7F8] text-[#5B6780]">
              <tr>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Mode</th>
                <th className="px-5 py-3 font-medium">Clock In</th>
                <th className="px-5 py-3 font-medium">Clock Out</th>
                <th className="px-5 py-3 font-medium">Break</th>
                <th className="px-5 py-3 font-medium">Effective Hours</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-[#F5F7F8]/70">
                  <td className="px-5 py-3.5 font-medium text-[#1F1F1F]">{rec.date}</td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {rec.status === 'Weekend' ? '—' : rec.workMode}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-slate-700">{rec.clockIn || '—'}</td>
                  <td className="px-5 py-3.5 font-mono text-slate-700">
                    {rec.clockOut || (rec.status === 'Missing Punch' ? <span className="text-red-600 font-semibold">Missing</span> : '—')}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {rec.breakMinutes ? `${rec.breakMinutes}m` : '—'}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-[#1F1F1F]">
                    {formatMins(rec.totalMinutes)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        rec.status === 'Present'
                          ? 'bg-emerald-50 text-emerald-700'
                          : rec.status === 'WFH'
                            ? 'bg-[#EFFAF3] text-[#249E5E]'
                            : rec.status === 'Missing Punch'
                              ? 'bg-red-50 text-red-700'
                              : rec.status === 'Late' || rec.status === 'Early Departure'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-[#5B6780]'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {rec.status !== 'Weekend' ? (
                      <button
                        type="button"
                        onClick={() => openCorrection(rec)}
                        className="font-medium text-[#249E5E] hover:underline"
                      >
                        Regularise
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Guided Attendance Correction Modal */}
      {correctModalRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setCorrectModalRecord(null)}
        >
          <form
            onSubmit={handleCorrectionSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-lg border border-[#D1D7DC] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#1F1F1F]">
                  Attendance Regularisation ({correctModalRecord.date})
                </h3>
                <p className="text-xs text-[#5B6780]">Sent to {currentUser.managerName} for approval</p>
              </div>
              <button
                type="button"
                onClick={() => setCorrectModalRecord(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Clock-In Time</label>
                <input
                  type="time"
                  required
                  value={reqClockIn}
                  onChange={(e) => setReqClockIn(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#8A94A6] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Clock-Out Time</label>
                <input
                  type="time"
                  required
                  value={reqClockOut}
                  onChange={(e) => setReqClockOut(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#8A94A6] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Reason</label>
              <textarea
                rows={2}
                required
                value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                placeholder="Explain the missing or incorrect punch..."
                className="mt-1 w-full rounded-lg border border-[#8A94A6] px-3 py-2 text-sm"
              />
            </div>

            {modalError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                {modalError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCorrectModalRecord(null)}
                className="rounded-lg border border-[#D1D7DC] px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F5F7F8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-xerago-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Submit Correction
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
