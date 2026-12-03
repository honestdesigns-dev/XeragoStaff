import { jsPDF } from 'jspdf';
import { Employee, PayrollRecord, PolicyDocument } from '../types/hrms';

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function formatINRPlain(amount: number): string {
  return `INR ${amount.toLocaleString('en-IN')}`;
}

export function downloadPayslipPDF(employee: Employee, record: PayrollRecord) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;

  // Header bar
  doc.setFillColor(36, 158, 94); // Deep Indigo #4338CA
  doc.rect(0, 0, pageWidth, 84, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('XERAGO STAFFSYNC', margin, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Xerago Solutions Pvt. Ltd. • Confidential Monthly Payslip', margin, 56);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(record.monthLabel, pageWidth - margin, 40, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Pay Date: ${record.payDate}`, pageWidth - margin, 56, { align: 'right' });

  // Employee Details Box
  let y = 110;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 92, 6, 6, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Employee Details', margin + 16, y + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const col1X = margin + 16;
  const col2X = pageWidth / 2 + 12;

  doc.setTextColor(71, 85, 105);
  doc.text(`Name: ${employee.name}`, col1X, y + 42);
  doc.text(`Employee ID: ${employee.employeeCode}`, col1X, y + 58);
  doc.text(`Designation: ${employee.title}`, col1X, y + 74);

  doc.text(`Department: ${employee.department}`, col2X, y + 42);
  doc.text(`Bank Account: ${employee.bankName} (${employee.bankAccountMasked})`, col2X, y + 58);
  doc.text(`PAN: ${employee.panMasked}  |  UAN: ${employee.uanNumber}`, col2X, y + 74);

  // Net Salary Summary Banner
  y += 112;
  doc.setFillColor(239, 250, 243);
  doc.setDrawColor(209, 215, 220);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 54, 6, 6, 'FD');

  doc.setTextColor(36, 158, 94);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('NET PAYABLE SALARY', margin + 16, y + 22);

  doc.setFontSize(18);
  doc.text(formatINRPlain(record.netSalary), margin + 16, y + 42);

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Gross Earnings: ${formatINRPlain(record.grossSalary)}`, pageWidth - margin - 16, y + 24, { align: 'right' });
  doc.text(`Total Deductions: ${formatINRPlain(record.totalDeductions)}`, pageWidth - margin - 16, y + 40, { align: 'right' });

  // Earnings & Deductions Table
  y += 78;
  const tableWidth = pageWidth - margin * 2;
  const halfW = tableWidth / 2 - 8;

  // Earnings Header
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, halfW, 26, 'F');
  doc.rect(margin + halfW + 16, y, halfW, 26, 'F');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('EARNINGS', margin + 12, y + 17);
  doc.text('AMOUNT', margin + halfW - 12, y + 17, { align: 'right' });

  doc.text('DEDUCTIONS', margin + halfW + 28, y + 17);
  doc.text('AMOUNT', margin + tableWidth - 12, y + 17, { align: 'right' });

  const earningsRows = [
    ['Basic Salary', formatINRPlain(record.basic)],
    ['House Rent Allowance (HRA)', formatINRPlain(record.hra)],
    ['Special Allowance', formatINRPlain(record.specialAllowance)],
    ['Performance Bonus', formatINRPlain(record.performanceBonus)],
  ];

  const deductionRows = [
    ['Employee Provident Fund (EPF)', formatINRPlain(record.epfEmployee)],
    ['Income Tax (TDS)', formatINRPlain(record.incomeTaxTds)],
    ['Professional Tax', formatINRPlain(record.professionalTax)],
    ['Loss of Pay (LOP)', formatINRPlain(record.lopDeduction)],
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  let rowY = y + 46;
  for (let i = 0; i < 4; i++) {
    doc.setTextColor(51, 65, 85);
    doc.text(earningsRows[i][0], margin + 12, rowY);
    doc.setTextColor(15, 23, 42);
    doc.text(earningsRows[i][1], margin + halfW - 12, rowY, { align: 'right' });

    doc.setTextColor(51, 65, 85);
    doc.text(deductionRows[i][0], margin + halfW + 28, rowY);
    doc.setTextColor(15, 23, 42);
    doc.text(deductionRows[i][1], margin + tableWidth - 12, rowY, { align: 'right' });

    doc.setDrawColor(241, 245, 249);
    doc.line(margin, rowY + 8, margin + halfW, rowY + 8);
    doc.line(margin + halfW + 16, rowY + 8, margin + tableWidth, rowY + 8);
    rowY += 28;
  }

  // Totals row
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Total Gross Earnings', margin + 12, rowY + 6);
  doc.text(formatINRPlain(record.grossSalary), margin + halfW - 12, rowY + 6, { align: 'right' });

  doc.text('Total Deductions', margin + halfW + 28, rowY + 6);
  doc.text(formatINRPlain(record.totalDeductions), margin + tableWidth - 12, rowY + 6, { align: 'right' });

  // Employer EPF & Notes
  rowY += 44;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Employer EPF Contribution (Informational): ${formatINRPlain(record.epfEmployer)}`, margin, rowY);
  if (record.varianceNote) {
    rowY += 18;
    doc.text(`Payroll Note: ${record.varianceNote}`, margin, rowY, { maxWidth: tableWidth });
  }

  // Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 760, pageWidth - margin, 760);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'This is a system-generated payslip from Xerago StaffSync. No physical signature is required.',
    margin,
    778
  );
  doc.text(`Generated on ${new Date().toLocaleDateString('en-IN')}`, pageWidth - margin, 778, { align: 'right' });

  doc.save(`Xerago_Payslip_${employee.employeeCode}_${record.month}.pdf`);
}

export function downloadPolicyPDF(policy: PolicyDocument) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;

  doc.setFillColor(36, 158, 94);
  doc.rect(0, 0, pageWidth, 72, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(policy.title, margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Xerago Policy Knowledge Base  •  ${policy.category}  •  ${policy.version}  •  Updated ${policy.lastUpdated}`,
    margin,
    54
  );

  let y = 104;
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(10);
  const summaryLines = doc.splitTextToSize(policy.summary, pageWidth - margin * 2);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 14 + 20;

  for (const sec of policy.sections) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(sec.heading, margin, y);
    y += 18;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    const bodyLines = doc.splitTextToSize(sec.body, pageWidth - margin * 2);
    doc.text(bodyLines, margin, y);
    y += bodyLines.length * 15 + 18;
  }

  doc.save(`Xerago_Policy_${policy.id}_${policy.version}.pdf`);
}
