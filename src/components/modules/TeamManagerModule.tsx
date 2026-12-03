import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';
import { formatDateISO } from '../../data/seedData';
import { HRRequest } from '../../types/hrms';

export const TeamManagerModule: React.FC = () => {
  const { state, currentUser, reviewRequest } = useHRMS();
  const [reviewTarget, setReviewTarget] = useState<{ req: HRRequest; decision: 'Approved' | 'Rejected' } | null>(null);
  const [comment, setComment] = useState('');

  if (currentUser.role === 'employee') {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-red-600" />
        <h2 className="mt-3 text-sm font-semibold text-red-900">Insufficient Permissions</h2>
        <p className="mt-1 text-xs text-red-700">
          Team & Approvals is restricted to Managers and HR Admins. Switch to Vikram Nair (Manager) in the Demo Role Switcher to evaluate this view.
        </p>
      </div>
    );
  }

  const todayISO = formatDateISO(new Date());

  const teamMembers = useMemo(
    () =>
      currentUser.role === 'hr_admin'
        ? state.employees
        : state.employees.filter((e) => e.managerId === currentUser.id),
    [state.employees, currentUser]
  );

  const pendingApprovals = useMemo(
    () =>
      state.requests.filter(
        (r) =>
          r.status === 'Pending' &&
          (currentUser.role === 'hr_admin' || r.approverId === currentUser.id)
      ),
    [state.requests, currentUser]
  );

  const teamLeaves = useMemo(
    () =>
      state.requests.filter(
        (r) =>
          r.type === 'Leave' &&
          (r.status === 'Approved' || r.status === 'Pending') &&
          teamMembers.some((m) => m.id === r.employeeId)
      ),
    [state.requests, teamMembers]
  );

  const handleConfirmReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    reviewRequest(reviewTarget.req.id, reviewTarget.decision, comment.trim());
    setReviewTarget(null);
    setComment('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#1F1F1F]">Team & Approvals</h1>
        <p className="text-sm text-[#5B6780]">
          Review pending team leave and attendance requests, monitor today’s attendance, and check upcoming team leaves.
        </p>
      </div>

      {/* Pending Approvals Queue */}
      <div className="rounded-lg border border-[#D1D7DC] bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#D1D7DC] px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1F1F1F]">
            <Clock className="h-4 w-4 text-[#0056D2]" /> Pending Approvals ({pendingApprovals.length})
          </h2>
        </div>
        {pendingApprovals.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5B6780]">
            All caught up! No pending requests in your approval queue.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingApprovals.map((req) => (
              <div key={req.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#1F1F1F]">{req.employeeName}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {req.type}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">{req.id}</span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-800">{req.title}</p>
                  <p className="mt-0.5 text-xs text-[#5B6780]">{req.summary}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setReviewTarget({ req, decision: 'Rejected' });
                      setComment('');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewTarget({ req, decision: 'Approved' });
                      setComment('Approved.');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Team Attendance Overview & Team Leave Calendar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-[#D1D7DC] bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1F1F1F]">
            <Users className="h-4 w-4 text-[#0056D2]" /> Team Attendance Today ({todayISO})
          </h2>
          <div className="mt-4 space-y-2.5">
            {teamMembers.map((member) => {
              const rec = state.attendance.find(
                (a) => a.employeeId === member.id && a.date === todayISO
              );
              const status = rec?.status || (member.status === 'On Leave' ? 'On Leave' : 'Not Clocked In');
              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white"
                      style={{ backgroundColor: member.avatarColor }}
                    >
                      {member.avatarInitials}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#1F1F1F]">{member.name}</p>
                      <p className="text-[11px] text-[#5B6780]">{member.title}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        status === 'Present'
                          ? 'bg-emerald-50 text-emerald-700'
                          : status === 'WFH'
                            ? 'bg-[#F3F8FF] text-[#0056D2]'
                            : status === 'Late'
                              ? 'bg-amber-50 text-amber-700'
                              : status === 'On Leave'
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-slate-100 text-[#5B6780]'
                      }`}
                    >
                      {status}
                    </span>
                    {rec?.clockIn && (
                      <p className="mt-0.5 text-[10px] text-slate-400">In: {rec.clockIn}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-[#D1D7DC] bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1F1F1F]">
            <Calendar className="h-4 w-4 text-[#0056D2]" /> Team Leave Schedule
          </h2>
          <div className="mt-4 space-y-2.5">
            {teamLeaves.length === 0 ? (
              <p className="text-xs text-[#5B6780]">No upcoming team leaves scheduled.</p>
            ) : (
              teamLeaves.map((lv) => (
                <div
                  key={lv.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1F1F1F]">{lv.employeeName}</p>
                    <p className="text-[11px] text-[#5B6780]">
                      {lv.metadata.leaveType} • {lv.metadata.startDate}
                      {lv.metadata.endDate && lv.metadata.endDate !== lv.metadata.startDate
                        ? ` → ${lv.metadata.endDate}`
                        : ''}{' '}
                      ({lv.metadata.days}d)
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      lv.status === 'Approved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {lv.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Approve/Reject Comment Modal */}
      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setReviewTarget(null)}
        >
          <form
            onSubmit={handleConfirmReview}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-lg border border-[#D1D7DC] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-[#1F1F1F]">
                {reviewTarget.decision === 'Approved' ? 'Approve' : 'Reject'} Request {reviewTarget.req.id}
              </h3>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              <strong>{reviewTarget.req.employeeName}</strong> — {reviewTarget.req.title}
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Approval Comment {reviewTarget.decision === 'Rejected' ? '(Required)' : '(Optional)'}
              </label>
              <textarea
                rows={3}
                required={reviewTarget.decision === 'Rejected'}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add context for the employee..."
                className="mt-1 w-full rounded-lg border border-[#8A94A6] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="rounded-lg border border-[#D1D7DC] px-3.5 py-2 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`rounded-lg px-4 py-2 text-xs font-medium text-white ${
                  reviewTarget.decision === 'Approved'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                Confirm {reviewTarget.decision}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
