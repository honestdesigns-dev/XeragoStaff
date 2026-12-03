import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileCheck,
  LifeBuoy,
  Plus,
  Search,
  ShieldAlert,
  MessageSquare,
  Users,
  X,
} from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';
import { formatINR } from '../../lib/pdfGenerator';
import { PolicyCategory } from '../../types/hrms';

type AdminTab = 'directory' | 'policies' | 'tickets' | 'payroll' | 'analytics' | 'audit';

export const HRAdminModule: React.FC = () => {
  const { state, currentUser, addOrUpdatePolicy, reviewRequest } = useHRMS();
  const [tab, setTab] = useState<AdminTab>('directory');
  const [empSearch, setEmpSearch] = useState('');
  const [policyModalOpen, setPolicyModalOpen] = useState(false);

  // New Policy form state
  const [polTitle, setPolTitle] = useState('');
  const [polCategory, setPolCategory] = useState<PolicyCategory>('Leave');
  const [polVersion, setPolVersion] = useState('v1.0');
  const [polSummary, setPolSummary] = useState('');
  const [polBody, setPolBody] = useState('');

  if (currentUser.role !== 'hr_admin') {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-red-600" />
        <h2 className="mt-3 text-sm font-semibold text-red-900">HR Admin Access Required</h2>
        <p className="mt-1 text-xs text-red-700">
          Switch to Meera Krishnan (HR Admin) in the top bar Demo Role Switcher to evaluate the HR Admin Console.
        </p>
      </div>
    );
  }

  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    return state.employees.filter(
      (e) =>
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q)
    );
  }, [state.employees, empSearch]);

  const hrTickets = state.requests.filter(
    (r) => r.type === 'HR Support' || r.type === 'Payroll Query' || r.requiresHrReview
  );

  const aiActionsCount = state.auditLogs.filter((l) => l.category === 'AI Action').length;
  const securityBlocksCount = state.auditLogs.filter((l) => l.category === 'Security').length;
  const aiRequestsCount = state.requests.filter((r) => r.createdByAI).length;

  const targetChartData = [
    { metric: 'Task Time Cut', target: 60 },
    { metric: 'Support Query Cut', target: 40 },
    { metric: 'Nav Steps Cut', target: 50 },
    { metric: 'Error Reduction', target: 50 },
    { metric: 'Task Completion', target: 95 },
    { metric: 'Satisfaction', target: 90 },
  ];

  const handlePublishPolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!polTitle.trim() || !polSummary.trim()) return;
    addOrUpdatePolicy({
      title: polTitle.trim(),
      category: polCategory,
      version: polVersion.trim() || 'v1.0',
      summary: polSummary.trim(),
      owner: 'People Operations',
      effectiveDate: new Date().toISOString().slice(0, 10),
      keywords: polTitle.toLowerCase().split(/\s+/),
      sections: [
        {
          heading: '1. Policy Overview & Guidelines',
          body: polBody.trim() || polSummary.trim(),
        },
      ],
    });
    setPolTitle('');
    setPolSummary('');
    setPolBody('');
    setPolicyModalOpen(false);
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'directory', label: 'Employee Directory', icon: Users },
    { id: 'policies', label: 'Policy Management', icon: BookOpen },
    { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy },
    { id: 'payroll', label: 'Payroll Records', icon: CreditCard },
    { id: 'analytics', label: 'AI Analytics', icon: MessageSquare },
    { id: 'audit', label: 'Audit Logs', icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#1F1F1F]">HR Admin Console</h1>
        <p className="text-sm text-[#5B6780]">
          Manage employee records, HR policies, support tickets, payroll summaries, AI governance, and audit logs.
        </p>
      </div>

      {/* Coursera-Style Horizontal Underline Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-[#D1D7DC]">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`-mb-px inline-flex items-center gap-1.5 border-b-2 pb-3 text-sm font-semibold transition-colors ${
                isActive
                  ? 'border-[#0056D2] text-[#0056D2]'
                  : 'border-transparent text-[#5B6780] hover:border-[#8A94A6] hover:text-[#1F1F1F]'
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. Employee Directory */}
      {tab === 'directory' && (
        <div className="rounded-lg border border-[#D1D7DC] bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D1D7DC] p-4">
            <h2 className="text-sm font-semibold text-[#1F1F1F]">
              All Employees ({filteredEmployees.length})
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={empSearch}
                onChange={(e) => setEmpSearch(e.target.value)}
                placeholder="Search name, dept, ID..."
                className="w-full rounded-lg border border-[#8A94A6] py-1.5 pl-8 pr-3 text-xs"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F7F8] text-[#5B6780]">
                <tr>
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">ID</th>
                  <th className="px-5 py-3 font-medium">Department</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Work Mode</th>
                  <th className="px-5 py-3 font-medium">CL / SL / EL Avail</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[#F5F7F8]/70">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#1F1F1F]">{emp.name}</p>
                      <p className="text-[11px] text-[#5B6780]">{emp.title}</p>
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-600">{emp.employeeCode}</td>
                    <td className="px-5 py-3 text-slate-700">{emp.department}</td>
                    <td className="px-5 py-3 capitalize text-slate-600">{emp.role.replace('_', ' ')}</td>
                    <td className="px-5 py-3 text-slate-600">{emp.workMode}</td>
                    <td className="px-5 py-3 text-slate-700">
                      {emp.leaveBalances['Casual Leave'].available} / {emp.leaveBalances['Sick Leave'].available} /{' '}
                      {emp.leaveBalances['Earned Leave'].available}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          emp.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {emp.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Policy Management */}
      {tab === 'policies' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1F1F1F]">
              Published HR Policies ({state.policies.length})
            </h2>
            <button
              type="button"
              onClick={() => setPolicyModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0056D2] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#00419E]"
            >
              <Plus className="h-3.5 w-3.5" /> Publish New Policy
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {state.policies.map((pol) => (
              <div key={pol.id} className="rounded-lg border border-[#D1D7DC] bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-[#F3F8FF] px-2 py-0.5 text-[11px] font-medium text-[#0056D2]">
                    {pol.category}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {pol.version} • {pol.lastUpdated}
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold text-[#1F1F1F]">{pol.title}</p>
                <p className="mt-1 text-xs text-slate-600">{pol.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Support Tickets */}
      {tab === 'tickets' && (
        <div className="rounded-lg border border-[#D1D7DC] bg-white overflow-hidden">
          <div className="border-b border-[#D1D7DC] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#1F1F1F]">
              Employee HR & Payroll Support Tickets ({hrTickets.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {hrTickets.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">{t.id}</span>
                    <span className="text-xs font-semibold text-[#1F1F1F]">{t.employeeName}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                      {t.type}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-800">{t.title}</p>
                  <p className="mt-0.5 text-xs text-[#5B6780]">{t.summary}</p>
                </div>
                {t.status === 'Pending' ? (
                  <button
                    type="button"
                    onClick={() => reviewRequest(t.id, 'Approved', 'Resolved by HR Operations.')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark Resolved
                  </button>
                ) : (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                    {t.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Payroll Records */}
      {tab === 'payroll' && (
        <div className="rounded-lg border border-[#D1D7DC] bg-white overflow-hidden">
          <div className="border-b border-[#D1D7DC] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#1F1F1F]">Latest Payroll Disbursement Register</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F7F8] text-[#5B6780]">
                <tr>
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">Month</th>
                  <th className="px-5 py-3 font-medium">Gross</th>
                  <th className="px-5 py-3 font-medium">TDS</th>
                  <th className="px-5 py-3 font-medium">EPF</th>
                  <th className="px-5 py-3 font-medium">Net Paid</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.payroll.slice(0, 8).map((p) => {
                  const emp = state.employees.find((e) => e.id === p.employeeId);
                  return (
                    <tr key={p.id} className="hover:bg-[#F5F7F8]/70">
                      <td className="px-5 py-3 font-medium text-[#1F1F1F]">{emp?.name || p.employeeId}</td>
                      <td className="px-5 py-3 text-slate-600">{p.monthLabel}</td>
                      <td className="px-5 py-3 text-slate-700">{formatINR(p.grossSalary)}</td>
                      <td className="px-5 py-3 text-slate-700">{formatINR(p.incomeTaxTds)}</td>
                      <td className="px-5 py-3 text-slate-700">{formatINR(p.epfEmployee)}</td>
                      <td className="px-5 py-3 font-semibold text-[#1F1F1F]">{formatINR(p.netSalary)}</td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. AI Usage Analytics */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[#D1D7DC] bg-white p-5">
              <p className="text-xs text-[#5B6780]">Live Session AI Actions Logged</p>
              <p className="mt-2 text-2xl font-semibold text-[#0056D2]">{aiActionsCount}</p>
              <p className="mt-1 text-[11px] text-slate-400">Confirmed with explicit human consent</p>
            </div>
            <div className="rounded-lg border border-[#D1D7DC] bg-white p-5">
              <p className="text-xs text-[#5B6780]">AI-Assisted Requests Submitted</p>
              <p className="mt-2 text-2xl font-semibold text-emerald-700">{aiRequestsCount}</p>
              <p className="mt-1 text-[11px] text-slate-400">Leave, attendance & HR escalations</p>
            </div>
            <div className="rounded-lg border border-[#D1D7DC] bg-white p-5">
              <p className="text-xs text-[#5B6780]">Privacy / RBAC Blocks</p>
              <p className="mt-2 text-2xl font-semibold text-amber-600">{securityBlocksCount}</p>
              <p className="mt-1 text-[11px] text-slate-400">Unauthorized cross-employee queries blocked</p>
            </div>
          </div>

          <div className="rounded-lg border border-[#D1D7DC] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#1F1F1F]">
                  Proposed Product Success Targets (%)
                </h2>
                <p className="text-xs text-[#5B6780]">
                  Design hypotheses & proposed KPI targets (pending usability validation — not yet achieved production metrics).
                </p>
              </div>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                Proposed Targets
              </span>
            </div>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={targetChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} unit="%" />
                  <Tooltip formatter={(v: number) => `${v}% (Target)`} />
                  <Bar dataKey="target" fill="#0056D2" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* 6. Audit Logs */}
      {tab === 'audit' && (
        <div className="rounded-lg border border-[#D1D7DC] bg-white overflow-hidden">
          <div className="border-b border-[#D1D7DC] px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1F1F1F]">
              <FileCheck className="h-4 w-4 text-[#0056D2]" /> AI Governance & System Audit Trail
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F7F8] text-[#5B6780]">
                <tr>
                  <th className="px-5 py-3 font-medium">Timestamp</th>
                  <th className="px-5 py-3 font-medium">Actor</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Action & Details</th>
                  <th className="px-5 py-3 font-medium">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F5F7F8]/70">
                    <td className="px-5 py-3 whitespace-nowrap font-mono text-[11px] text-[#5B6780]">
                      {log.timestamp}
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-medium text-[#1F1F1F]">{log.actorName}</span>
                      <span className="ml-1 text-[10px] uppercase text-slate-400">({log.actorRole})</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                        {log.category}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-[#1F1F1F]">{log.action}</p>
                      <p className="text-[11px] text-[#5B6780]">{log.details}</p>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          log.status === 'Success'
                            ? 'bg-emerald-50 text-emerald-700'
                            : log.status === 'Blocked'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Publish New Policy Modal */}
      {policyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setPolicyModalOpen(false)}
        >
          <form
            onSubmit={handlePublishPolicy}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-lg border border-[#D1D7DC] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-[#1F1F1F]">Publish New HR Policy</h3>
              <button
                type="button"
                onClick={() => setPolicyModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">Policy Title</label>
                <input
                  type="text"
                  required
                  value={polTitle}
                  onChange={(e) => setPolTitle(e.target.value)}
                  placeholder="e.g. Parental & Sabbatical Leave Policy"
                  className="mt-1 w-full rounded-lg border border-[#8A94A6] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Category</label>
                <select
                  value={polCategory}
                  onChange={(e) => setPolCategory(e.target.value as PolicyCategory)}
                  className="mt-1 w-full rounded-lg border border-[#8A94A6] bg-white px-3 py-2 text-sm"
                >
                  <option value="Leave">Leave</option>
                  <option value="Attendance">Attendance</option>
                  <option value="Work-from-Home">Work-from-Home</option>
                  <option value="Travel & Reimbursement">Travel & Reimbursement</option>
                  <option value="Employee Benefits">Employee Benefits</option>
                  <option value="Code of Conduct">Code of Conduct</option>
                  <option value="Holiday">Holiday</option>
                  <option value="IT & Security">IT & Security</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Version</label>
                <input
                  type="text"
                  value={polVersion}
                  onChange={(e) => setPolVersion(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#8A94A6] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Short Summary</label>
              <input
                type="text"
                required
                value={polSummary}
                onChange={(e) => setPolSummary(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#8A94A6] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Policy Content</label>
              <textarea
                rows={4}
                required
                value={polBody}
                onChange={(e) => setPolBody(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#8A94A6] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPolicyModalOpen(false)}
                className="rounded-lg border border-[#D1D7DC] px-3.5 py-2 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0056D2] px-4 py-2 text-xs font-medium text-white hover:bg-[#00419E]"
              >
                Publish Policy
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
