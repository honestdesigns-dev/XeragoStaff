import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Download,
  HelpCircle,
  Info,
  MessageSquare,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';
import { downloadPayslipPDF, formatINR } from '../../lib/pdfGenerator';

export const PayrollModule: React.FC = () => {
  const { state, currentUser, openAiWithPrompt, submitSupportOrWfhRequest, addAuditLog } = useHRMS();

  const myPayroll = useMemo(
    () =>
      state.payroll
        .filter((p) => p.employeeId === currentUser.id)
        .sort((a, b) => b.month.localeCompare(a.month)),
    [state.payroll, currentUser.id]
  );

  const [selectedId, setSelectedId] = useState<string>(myPayroll[0]?.id || '');
  const [queryModalOpen, setQueryModalOpen] = useState(false);
  const [querySubject, setQuerySubject] = useState('TDS / Investment Proof Query');
  const [queryBody, setQueryBody] = useState('');

  const activeRecord = myPayroll.find((p) => p.id === selectedId) || myPayroll[0];
  const prevRecord = useMemo(() => {
    const idx = myPayroll.findIndex((p) => p.id === activeRecord?.id);
    return idx >= 0 ? myPayroll[idx + 1] : undefined;
  }, [myPayroll, activeRecord]);

  const handleDownload = (rec = activeRecord) => {
    if (!rec) return;
    downloadPayslipPDF(currentUser, rec);
    addAuditLog({
      actorId: currentUser.id,
      actorName: currentUser.name,
      actorRole: currentUser.role,
      action: `Downloaded Payslip PDF (${rec.monthLabel})`,
      category: 'Payroll',
      details: `Authorised payslip download for ${currentUser.employeeCode}.`,
      status: 'Success',
    });
  };

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryBody.trim()) return;
    submitSupportOrWfhRequest({
      type: 'Payroll Query',
      title: querySubject.trim(),
      summary: queryBody.trim(),
      payrollMonth: activeRecord?.month,
      queryCategory: 'Payroll & Tax',
      priority: 'Medium',
    });
    setQueryBody('');
    setQueryModalOpen(false);
  };

  if (!activeRecord) {
    return (
      <div className="rounded-lg border border-[#DDE3EA] bg-white p-10 text-center">
        <CreditCard className="mx-auto h-8 w-8 text-[#5B6780]" />
        <h2 className="mt-3 text-sm font-semibold text-[#1F1F1F]">No payroll records available</h2>
        <p className="mt-1 text-xs text-[#5B6780]">
          Your payslips will appear here once your first payroll cycle completes.
        </p>
      </div>
    );
  }

  const netDiff = prevRecord ? activeRecord.netSalary - prevRecord.netSalary : 0;
  const tdsDiff = prevRecord ? activeRecord.incomeTaxTds - prevRecord.incomeTaxTds : 0;
  const grossDiff = prevRecord ? activeRecord.grossSalary - prevRecord.grossSalary : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1F1F1F]">Payroll & Payslips</h1>
          <p className="text-sm text-[#5B6780]">
            Transparent salary breakdowns, tax & EPF details, and instant PDF payslips.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openAiWithPrompt('Why is my salary lower this month?')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#249E5E]/30 bg-[#EFFAF3] px-3.5 py-2 text-xs font-semibold text-[#249E5E] hover:bg-[#E3F6EA]"
          >
            <MessageSquare className="h-3.5 w-3.5" /> Explain Payslip
          </button>
          <button
            type="button"
            onClick={() => setQueryModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#DDE3EA] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F1F1F] hover:bg-[#F5F7FA]"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#5B6780]" /> Payroll Query
          </button>
          <button
            type="button"
            onClick={() => handleDownload(activeRecord)}
            className="btn-xerago-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" /> Download PDF
          </button>
        </div>
      </div>

      {/* Month Selector & Bank Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#DDE3EA] bg-white px-5 py-3.5">
        <div className="flex items-center gap-3">
          <label htmlFor="payroll-month" className="text-xs font-bold text-[#5B6780]">
            Pay Period:
          </label>
          <select
            id="payroll-month"
            value={activeRecord.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-md border border-[#B6C4D6] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1F1F]"
          >
            {myPayroll.map((p) => (
              <option key={p.id} value={p.id}>
                {p.monthLabel} ({p.status})
              </option>
            ))}
          </select>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-[#5B6780]">
          <ShieldCheck className="h-4 w-4 text-[#0E811C]" />
          Credited to {currentUser.bankName} ({currentUser.bankAccountMasked}) • Pay Date: {activeRecord.payDate}
        </span>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-[#DDE3EA] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#5B6780]">Gross Salary</p>
          <p className="mt-2 text-2xl font-bold text-[#1F1F1F]">
            {formatINR(activeRecord.grossSalary)}
          </p>
          <p className="mt-1 text-xs text-[#5B6780]">
            Basic + HRA + Special Allowance{activeRecord.performanceBonus > 0 ? ' + Bonus' : ''}
          </p>
        </div>
        <div className="rounded-lg border border-[#DDE3EA] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#5B6780]">Total Deductions</p>
          <p className="mt-2 text-2xl font-bold text-[#B91C1C]">
            -{formatINR(activeRecord.totalDeductions)}
          </p>
          <p className="mt-1 text-xs text-[#5B6780]">
            EPF ({formatINR(activeRecord.epfEmployee)}) + TDS ({formatINR(activeRecord.incomeTaxTds)}) + PT
          </p>
        </div>
        <div className="rounded-lg border border-[#DDE3EA] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-[#249E5E]">Net Take-Home Pay</p>
            {prevRecord && netDiff !== 0 && (
              <span
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold ${
                  netDiff < 0 ? 'bg-amber-100 text-amber-900' : 'bg-[#EAF7EE] text-[#0E811C]'
                }`}
              >
                {netDiff < 0 ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                {netDiff < 0 ? `-${formatINR(Math.abs(netDiff))}` : `+${formatINR(netDiff)}`} vs prev
              </span>
            )}
          </div>
          <p className="mt-2 text-2xl font-bold text-[#187444]">
            {formatINR(activeRecord.netSalary)}
          </p>
          <p className="mt-1 text-xs text-[#5B6780]">{activeRecord.monthLabel}</p>
        </div>
      </div>

      {activeRecord.varianceNote && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[#F5D0A9] bg-[#FFFBF2] px-4 py-3 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
          <span>
            <strong>Payroll Note:</strong> {activeRecord.varianceNote}
          </span>
        </div>
      )}

      {/* Earnings & Deductions + Month-over-Month Comparison (No Graphs) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-[#DDE3EA] bg-white p-6">
          <h2 className="text-sm font-bold text-[#1F1F1F]">
            Earnings & Deductions ({activeRecord.monthLabel})
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <p className="border-b border-[#E5E7EB] pb-2 text-[11px] font-bold uppercase tracking-wider text-[#5B6780]">
                Earnings
              </p>
              <dl className="mt-3 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#5B6780]">Basic Salary</dt>
                  <dd className="font-semibold text-[#1F1F1F]">{formatINR(activeRecord.basic)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5B6780]">HRA</dt>
                  <dd className="font-semibold text-[#1F1F1F]">{formatINR(activeRecord.hra)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5B6780]">Special Allowance</dt>
                  <dd className="font-semibold text-[#1F1F1F]">{formatINR(activeRecord.specialAllowance)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5B6780]">Performance Bonus</dt>
                  <dd className="font-semibold text-[#0E811C]">{formatINR(activeRecord.performanceBonus)}</dd>
                </div>
              </dl>
            </div>

            <div>
              <p className="border-b border-[#E5E7EB] pb-2 text-[11px] font-bold uppercase tracking-wider text-[#5B6780]">
                Deductions & Tax
              </p>
              <dl className="mt-3 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#5B6780]">Employee EPF (12%)</dt>
                  <dd className="font-semibold text-[#1F1F1F]">{formatINR(activeRecord.epfEmployee)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5B6780]">Income Tax (TDS)</dt>
                  <dd className="font-semibold text-[#B91C1C]">{formatINR(activeRecord.incomeTaxTds)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5B6780]">Professional Tax</dt>
                  <dd className="font-semibold text-[#1F1F1F]">{formatINR(activeRecord.professionalTax)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5B6780]">Loss of Pay (LOP)</dt>
                  <dd className="font-semibold text-[#1F1F1F]">{formatINR(activeRecord.lopDeduction)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-5 rounded-md bg-[#F5F7FA] p-3 text-xs text-[#5B6780]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Employer EPF Contribution: <strong className="text-[#1F1F1F]">{formatINR(activeRecord.epfEmployer)}</strong></span>
              <span>UAN: <strong className="font-mono text-[#1F1F1F]">{currentUser.uanNumber}</strong></span>
            </div>
          </div>
        </div>

        {/* Structured Month-over-Month Comparison Card (Replaces Graph) */}
        <div className="rounded-lg border border-[#DDE3EA] bg-white p-6">
          <h2 className="text-sm font-bold text-[#1F1F1F]">Month-over-Month Comparison</h2>
          <p className="mt-0.5 text-xs text-[#5B6780]">
            {prevRecord
              ? `Comparing ${activeRecord.monthLabel} against ${prevRecord.monthLabel}`
              : 'First available pay cycle on record'}
          </p>

          {prevRecord ? (
            <div className="mt-4 divide-y divide-[#EEF2F6] text-xs">
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold text-[#1F1F1F]">Gross Earnings</p>
                  <p className="text-[11px] text-[#5B6780]">Prev: {formatINR(prevRecord.grossSalary)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#1F1F1F]">{formatINR(activeRecord.grossSalary)}</p>
                  <p className="text-[11px] text-[#5B6780]">
                    {grossDiff === 0 ? 'No change' : grossDiff > 0 ? `+${formatINR(grossDiff)}` : `-${formatINR(Math.abs(grossDiff))}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold text-[#1F1F1F]">Income Tax (TDS)</p>
                  <p className="text-[11px] text-[#5B6780]">Prev: {formatINR(prevRecord.incomeTaxTds)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#B91C1C]">{formatINR(activeRecord.incomeTaxTds)}</p>
                  <p className={`text-[11px] font-semibold ${tdsDiff > 0 ? 'text-[#B45309]' : 'text-[#0E811C]'}`}>
                    {tdsDiff === 0 ? 'No change' : tdsDiff > 0 ? `+${formatINR(tdsDiff)} higher` : `-${formatINR(Math.abs(tdsDiff))} lower`}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold text-[#1F1F1F]">Provident Fund (EPF)</p>
                  <p className="text-[11px] text-[#5B6780]">Employee + Employer</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#1F1F1F]">
                    {formatINR(activeRecord.epfEmployee + activeRecord.epfEmployer)}
                  </p>
                  <p className="text-[11px] text-[#5B6780]">12% + 12% of Basic</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <div>
                  <p className="font-bold text-[#1F1F1F]">Net Pay Difference</p>
                  <p className="text-[11px] text-[#5B6780]">Prev: {formatINR(prevRecord.netSalary)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#187444]">{formatINR(activeRecord.netSalary)}</p>
                  <p className={`text-[11px] font-bold ${netDiff < 0 ? 'text-[#B45309]' : 'text-[#0E811C]'}`}>
                    {netDiff === 0 ? 'Unchanged' : netDiff < 0 ? `-${formatINR(Math.abs(netDiff))}` : `+${formatINR(netDiff)}`}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-6 text-xs text-[#5B6780]">No prior month record available to compare.</p>
          )}
        </div>
      </div>

      {/* Monthly Payslips History Table */}
      <div className="rounded-lg border border-[#DDE3EA] bg-white overflow-hidden">
        <div className="border-b border-[#E5E7EB] px-6 py-4">
          <h2 className="text-sm font-bold text-[#1F1F1F]">Monthly Payslips</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F7FA] text-[#5B6780]">
              <tr>
                <th className="px-6 py-3 font-bold">Month</th>
                <th className="px-6 py-3 font-bold">Pay Date</th>
                <th className="px-6 py-3 font-bold">Gross</th>
                <th className="px-6 py-3 font-bold">Deductions</th>
                <th className="px-6 py-3 font-bold">Net Pay</th>
                <th className="px-6 py-3 font-bold text-right">Payslip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F6]">
              {myPayroll.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAFBFD]">
                  <td className="px-6 py-3.5 font-semibold text-[#1F1F1F]">{p.monthLabel}</td>
                  <td className="px-6 py-3.5 text-[#5B6780]">{p.payDate}</td>
                  <td className="px-6 py-3.5 text-[#1F1F1F]">{formatINR(p.grossSalary)}</td>
                  <td className="px-6 py-3.5 text-[#B91C1C]">-{formatINR(p.totalDeductions)}</td>
                  <td className="px-6 py-3.5 font-bold text-[#1F1F1F]">{formatINR(p.netSalary)}</td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDownload(p)}
                      className="inline-flex items-center gap-1 font-semibold text-[#249E5E] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payroll Query Modal */}
      {queryModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setQueryModalOpen(false)}
        >
          <form
            onSubmit={handleQuerySubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-lg border border-[#DDE3EA] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h3 className="text-sm font-bold text-[#1F1F1F]">Raise Payroll Support Query</h3>
              <button
                type="button"
                onClick={() => setQueryModalOpen(false)}
                className="rounded p-1 text-[#5B6780] hover:bg-[#F5F7FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F1F1F]">Subject</label>
              <input
                type="text"
                required
                value={querySubject}
                onChange={(e) => setQuerySubject(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#B6C4D6] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F1F1F]">Details</label>
              <textarea
                rows={3}
                required
                value={queryBody}
                onChange={(e) => setQueryBody(e.target.value)}
                placeholder="Describe your payslip, TDS, or reimbursement question..."
                className="mt-1 w-full rounded-md border border-[#B6C4D6] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQueryModalOpen(false)}
                className="rounded-md border border-[#DDE3EA] px-3.5 py-2 text-xs font-semibold text-[#1F1F1F]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-xerago-primary rounded-md px-4 py-2 text-xs font-semibold"
              >
                Submit to HR Payroll
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
