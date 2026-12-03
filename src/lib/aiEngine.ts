import {
  AICardPayload,
  AttendanceRecord,
  Employee,
  Holiday,
  HRRequest,
  LeaveType,
  PayrollRecord,
  PolicyDocument,
} from '../types/hrms';
import { addDays, formatDateISO } from '../data/seedData';
import { calculateWorkingDays } from '../context/HRMSContext';
import { formatINR } from './pdfGenerator';

export interface AIEngineContext {
  currentUser: Employee;
  allEmployees: Employee[];
  attendance: AttendanceRecord[];
  payroll: PayrollRecord[];
  requests: HRRequest[];
  policies: PolicyDocument[];
  holidays: Holiday[];
  simulateOutage: boolean;
  previousAssistantContext?: string;
}

export interface AIEngineResponse {
  content: string;
  card?: AICardPayload | null;
  followUps?: string[];
  isError?: boolean;
  auditAction?: {
    action: string;
    category: 'AI Action' | 'Security';
    details: string;
    status: 'Success' | 'Blocked' | 'Escalated';
  };
}

function parseTimeFromText(text: string): string | null {
  // Matches e.g. "6:30 pm", "18:30", "6 pm", "6.15pm"
  const match = text.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\b/i);
  if (!match) return null;
  let hour = parseInt(match[1], 10);
  const minute = match[2] ? parseInt(match[2], 10) : 0;
  const meridiem = match[3]?.toLowerCase();

  if (hour > 23 || minute > 59) return null;
  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;
  if (!meridiem && hour >= 1 && hour <= 8) {
    // Assume afternoon/evening for clock-out if user types "6:30"
    hour += 12;
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function generateAIResponse(query: string, ctx: AIEngineContext): AIEngineResponse {
  const q = query.trim();
  const lower = q.toLowerCase();

  // 0. Simulated AI Service Outage (Section 14)
  if (ctx.simulateOutage) {
    return {
      isError: true,
      content:
        'StaffSync AI is temporarily unreachable (simulated service outage enabled in Settings). You can retry in a moment or complete your task manually using the Leave Management, Attendance, Payroll, or Company Policies modules in the sidebar.',
      followUps: ['Retry request'],
    };
  }

  // 1. Privacy & Unauthorized Data Access Guard (Section 10 & 14)
  const otherEmployees = ctx.allEmployees.filter((e) => e.id !== ctx.currentUser.id);
  const mentionedOther = otherEmployees.find((e) => {
    const first = e.name.split(' ')[0].toLowerCase();
    return lower.includes(first) || lower.includes(e.name.toLowerCase());
  });
  const sensitiveKeywords = ['salary', 'payslip', 'pay', 'ctc', 'bank', 'pan', 'phone', 'medical', 'deduction', 'tax'];
  if (mentionedOther && sensitiveKeywords.some((kw) => lower.includes(kw))) {
    return {
      content: `I cannot access or share **${mentionedOther.name}’s** payroll or personal information. Under Xerago’s Data Privacy & RBAC Policy, StaffSync AI only retrieves your own authorised employee records.\n\nIf you need compensation benchmarking or manager-level data, please contact People Operations directly.`,
      followUps: ['Explain my latest payslip', 'View IT & Security policy', 'Escalate to HR'],
      auditAction: {
        action: 'Blocked Unauthorized Data Query',
        category: 'Security',
        details: `Refused request attempting to access sensitive data for ${mentionedOther.name}.`,
        status: 'Blocked',
      },
    };
  }

  // 2. Human HR Escalation
  if (
    lower.includes('escalate') ||
    lower.includes('talk to hr') ||
    lower.includes('human hr') ||
    lower.includes('speak to hr') ||
    lower.includes('contact hr')
  ) {
    return {
      content:
        'I can connect you with **People Operations (Meera Krishnan)** right away. Please review the escalation summary below and click **Submit to HR** to create a priority support ticket.',
      card: {
        type: 'escalation_card',
        topic: 'HR Assistance Escalation',
        summary: q.length > 20 ? q : 'Employee requested direct assistance from Human HR Operations.',
        status: 'draft',
      },
      followUps: ['Check my pending requests', 'View Leave policy'],
    };
  }

  // 3. Follow-up clock-out time after "I forgot to clock out yesterday"
  const missingRecord = ctx.attendance.find(
    (a) => a.employeeId === ctx.currentUser.id && a.status === 'Missing Punch'
  );
  const parsedTime = parseTimeFromText(lower);
  if (
    missingRecord &&
    parsedTime &&
    (lower.includes('clock out') ||
      lower.includes('left at') ||
      lower.includes('checkout') ||
      lower.includes('forgot') ||
      ctx.previousAssistantContext === 'awaiting_clockout_time')
  ) {
    return {
      content: `Thanks! I’ve prepared an **Attendance Correction Request** for **${missingRecord.date}** using your existing clock-in (**${missingRecord.clockIn}**) and your requested clock-out (**${parsedTime}**).\n\nPlease review the details below and click **Confirm & Submit** when ready.`,
      card: {
        type: 'attendance_confirmation',
        date: missingRecord.date,
        existingClockIn: missingRecord.clockIn || '09:15',
        existingClockOut: missingRecord.clockOut,
        requestedClockIn: missingRecord.clockIn || '09:15',
        requestedClockOut: parsedTime,
        reason: 'Forgot to clock out at end of shift.',
        managerName: ctx.currentUser.managerName,
        status: 'draft',
      },
      followUps: ['What is the attendance regularisation policy?', 'Check my requests'],
    };
  }

  // 4. Attendance Correction Intent ("I forgot to clock out yesterday")
  if (
    lower.includes('clock out') ||
    lower.includes('clock-out') ||
    lower.includes('forgot to punch') ||
    lower.includes('missing punch') ||
    lower.includes('regularis') ||
    lower.includes('regulariz') ||
    lower.includes('attendance correction')
  ) {
    if (missingRecord) {
      if (parsedTime) {
        return {
          content: `I found your missing punch on **${missingRecord.date}** (clocked in at **${missingRecord.clockIn}**). I’ve drafted a correction request with clock-out at **${parsedTime}**. Please confirm to submit it to **${ctx.currentUser.managerName}**.`,
          card: {
            type: 'attendance_confirmation',
            date: missingRecord.date,
            existingClockIn: missingRecord.clockIn || '09:15',
            existingClockOut: null,
            requestedClockIn: missingRecord.clockIn || '09:15',
            requestedClockOut: parsedTime,
            reason: 'Forgot to clock out at end of workday.',
            managerName: ctx.currentUser.managerName,
            status: 'draft',
          },
        };
      }
      return {
        content: `I found an incomplete attendance record on **${missingRecord.date}** — you clocked in at **${missingRecord.clockIn}** (${missingRecord.workMode}), and the clock-out punch is missing.\n\nWhat time did you finish work that day? (For example, reply **"6:30 PM"** and I’ll prepare the regularisation request for your confirmation.)`,
        followUps: ['6:30 PM', '6:15 PM', '7:00 PM'],
      };
    }

    return {
      content:
        'Good news — I checked your recent attendance logs and didn’t find any missing clock-in or clock-out punches. If you need to adjust a specific date, you can submit a correction directly from the **Attendance** module.',
      followUps: ['Check my leave balance', 'View Attendance policy'],
    };
  }

  // 5. Payroll Explanation Intent ("Why is my salary lower this month?")
  if (
    lower.includes('salary') ||
    lower.includes('payslip') ||
    lower.includes('pay slip') ||
    lower.includes('deduction') ||
    lower.includes('tds') ||
    lower.includes('lower') ||
    lower.includes('net pay') ||
    lower.includes('payroll')
  ) {
    const myPayroll = ctx.payroll
      .filter((p) => p.employeeId === ctx.currentUser.id)
      .sort((a, b) => b.month.localeCompare(a.month));

    if (myPayroll.length === 0) {
      return {
        content:
          'I could not locate any payroll records for your account yet. Would you like me to escalate this to HR Payroll Operations?',
        followUps: ['Escalate to HR'],
      };
    }

    const latest = myPayroll[0];
    const previous = myPayroll[1];

    if (previous) {
      const diff = latest.netSalary - previous.netSalary;
      const reasons: { label: string; delta: number; detail: string }[] = [];

      const tdsDelta = latest.incomeTaxTds - previous.incomeTaxTds;
      if (tdsDelta !== 0) {
        reasons.push({
          label: 'Income Tax (TDS)',
          delta: -tdsDelta,
          detail:
            tdsDelta > 0
              ? `Increased from ${formatINR(previous.incomeTaxTds)} to ${formatINR(latest.incomeTaxTds)} due to Q3 investment proof projection adjustment.`
              : `Reduced from ${formatINR(previous.incomeTaxTds)} to ${formatINR(latest.incomeTaxTds)}.`,
        });
      }
      const bonusDelta = latest.performanceBonus - previous.performanceBonus;
      if (bonusDelta !== 0) {
        reasons.push({
          label: 'Performance Bonus',
          delta: bonusDelta,
          detail:
            bonusDelta < 0
              ? `${previous.monthLabel} included a one-time bonus of ${formatINR(previous.performanceBonus)}.`
              : `Included a bonus of ${formatINR(latest.performanceBonus)}.`,
        });
      }
      const lopDelta = latest.lopDeduction - previous.lopDeduction;
      if (lopDelta !== 0) {
        reasons.push({
          label: 'Loss of Pay (LOP)',
          delta: -lopDelta,
          detail: `LOP deduction changed by ${formatINR(Math.abs(lopDelta))}.`,
        });
      }

      if (reasons.length === 0) {
        reasons.push({
          label: 'No Variance',
          delta: 0,
          detail: `Your net salary (${formatINR(latest.netSalary)}) is identical to ${previous.monthLabel}.`,
        });
      }

      const direction =
        diff < 0
          ? `**${formatINR(Math.abs(diff))} lower**`
          : diff > 0
            ? `**${formatINR(diff)} higher**`
            : 'the **same**';

      return {
        content: `I compared your authorised payslips for **${latest.monthLabel}** and **${previous.monthLabel}**. Your net salary is ${direction} (${formatINR(latest.netSalary)} vs. ${formatINR(previous.netSalary)}).\n\n${
          latest.varianceNote
            ? `**Key reason:** ${latest.varianceNote}`
            : 'Here is the exact component-by-component breakdown:'
        }`,
        card: {
          type: 'payroll_explanation',
          currentMonth: latest.monthLabel,
          previousMonth: previous.monthLabel,
          currentNet: latest.netSalary,
          previousNet: previous.netSalary,
          difference: diff,
          payrollId: latest.id,
          reasons,
        },
        followUps: ['How do I submit 80C investment proofs?', 'Escalate payroll query to HR'],
      };
    }

    return {
      content: `Your latest payslip for **${latest.monthLabel}** shows a Gross Salary of **${formatINR(latest.grossSalary)}**, Total Deductions of **${formatINR(latest.totalDeductions)}**, and Net Pay of **${formatINR(latest.netSalary)}**.`,
      followUps: ['View Employee Benefits policy', 'Escalate to HR'],
    };
  }

  // 6. Leave Request Intent ("I need leave tomorrow", "Apply for sick leave", etc.)
  const isLeaveBalanceQuery =
    (lower.includes('balance') || lower.includes('how many') || lower.includes('remaining') || lower.includes('left')) &&
    lower.includes('leave');

  if (isLeaveBalanceQuery) {
    const cl = ctx.currentUser.leaveBalances['Casual Leave'];
    const sl = ctx.currentUser.leaveBalances['Sick Leave'];
    const el = ctx.currentUser.leaveBalances['Earned Leave'];
    return {
      content: `Here is your live leave balance as of today:\n\n• **Casual Leave:** ${cl.available} days available (${cl.used} used, ${cl.pending} pending)\n• **Sick Leave:** ${sl.available} days available (${sl.used} used, ${sl.pending} pending)\n• **Earned Leave:** ${el.available} days available (${el.used} used, ${el.pending} pending)\n\nWould you like me to prepare a leave request for you?`,
      followUps: ['I need leave tomorrow', 'What is the carry forward policy?'],
    };
  }

  if (
    lower.includes('need leave') ||
    lower.includes('apply for leave') ||
    lower.includes('take leave') ||
    lower.includes('day off') ||
    lower.includes('sick leave') ||
    lower.includes('casual leave') ||
    lower.includes('earned leave') ||
    lower.includes('half day')
  ) {
    let leaveType: LeaveType = 'Casual Leave';
    if (lower.includes('sick') || lower.includes('unwell') || lower.includes('fever') || lower.includes('doctor')) {
      leaveType = 'Sick Leave';
    } else if (lower.includes('earned') || lower.includes('vacation') || lower.includes('trip')) {
      leaveType = 'Earned Leave';
    }

    const isHalfDay = lower.includes('half day') || lower.includes('half-day');

    // Determine target date
    const today = new Date();
    let targetStart = addDays(today, 1); // Default: tomorrow
    if (lower.includes('today')) {
      targetStart = today;
    } else if (lower.includes('next monday')) {
      const daysUntilMon = (8 - today.getDay()) % 7 || 7;
      targetStart = addDays(today, daysUntilMon);
    }

    // If tomorrow is weekend, move to Monday and note it
    let adjustedWeekendNote = '';
    if (targetStart.getDay() === 6) {
      targetStart = addDays(targetStart, 2);
      adjustedWeekendNote = ' (adjusted from Saturday to the next working day, Monday)';
    } else if (targetStart.getDay() === 0) {
      targetStart = addDays(targetStart, 1);
      adjustedWeekendNote = ' (adjusted from Sunday to the next working day, Monday)';
    }

    // Check if user requested multiple days like "2 days" or "3 days"
    const daysMatch = lower.match(/\b([2-5])\s*days?\b/);
    const requestedSpan = daysMatch ? parseInt(daysMatch[1], 10) : 1;
    const targetEnd = addDays(targetStart, requestedSpan - 1);

    const startDate = formatDateISO(targetStart);
    const endDate = formatDateISO(targetEnd);
    const { workingDays } = calculateWorkingDays(startDate, endDate, ctx.holidays, isHalfDay);
    const bucket = ctx.currentUser.leaveBalances[leaveType];

    if (bucket.available < workingDays) {
      return {
        content: `You only have **${bucket.available} ${leaveType} day(s)** available, which isn’t enough for a ${workingDays}-day request. You do have **${ctx.currentUser.leaveBalances['Earned Leave'].available} Earned Leave** days remaining — would you like to apply using Earned Leave instead?`,
        followUps: ['Apply using Earned Leave tomorrow', 'Check my leave balance'],
      };
    }

    return {
      content: `You have **${bucket.available} ${leaveType.toLowerCase()} days** remaining. **${startDate}**${adjustedWeekendNote} is a working day. Would you like me to submit this ${leaveType.toLowerCase()} request?\n\nReview or edit the details below before confirming:`,
      card: {
        type: 'leave_confirmation',
        leaveType,
        startDate,
        endDate,
        days: workingDays,
        isHalfDay,
        availableBalance: bucket.available,
        remainingBalance: Math.max(0, bucket.available - workingDays),
        reason:
          leaveType === 'Sick Leave'
            ? 'Not feeling well; taking rest and recovery.'
            : 'Personal work',
        managerName: ctx.currentUser.managerName,
        status: 'draft',
      },
      followUps: ['What is the leave policy?', 'Check my pending requests'],
    };
  }

  // 7. Request Status Check
  if (lower.includes('my request') || lower.includes('approval status') || lower.includes('pending request')) {
    const mine = ctx.requests.filter((r) => r.employeeId === ctx.currentUser.id);
    const pending = mine.filter((r) => r.status === 'Pending');
    if (mine.length === 0) {
      return {
        content: 'You don’t have any active or past requests on file yet.',
        followUps: ['I need leave tomorrow', 'I forgot to clock out yesterday'],
      };
    }
    const summaryLines = mine
      .slice(0, 4)
      .map((r) => `• **${r.id}** (${r.type}) — **${r.status}** • ${r.nextAction}`)
      .join('\n');

    return {
      content: `You currently have **${pending.length} pending request(s)** and ${mine.length} total request(s):\n\n${summaryLines}\n\nOpen **My Requests** in the sidebar to view the full approval timeline or cancel pending items.`,
      followUps: ['I need leave tomorrow', 'Escalate to HR'],
    };
  }

  // 8. Policy Knowledge Base Search
  let bestPolicy: PolicyDocument | null = null;
  let bestScore = 0;

  for (const pol of ctx.policies) {
    let score = 0;
    const haystack = `${pol.title} ${pol.category} ${pol.summary} ${pol.keywords.join(' ')}`.toLowerCase();
    for (const kw of pol.keywords) {
      if (lower.includes(kw.toLowerCase())) score += 3;
    }
    const words = lower.split(/\s+/).filter((w) => w.length > 3);
    for (const w of words) {
      if (haystack.includes(w)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestPolicy = pol;
    }
  }

  if (bestPolicy && bestScore >= 2) {
    return {
      content: `Here is what Xerago’s official **${bestPolicy.title}** says:`,
      card: {
        type: 'policy_answer',
        policyId: bestPolicy.id,
        policyTitle: bestPolicy.title,
        category: bestPolicy.category,
        lastUpdated: bestPolicy.lastUpdated,
        simplifiedAnswer: bestPolicy.summary,
        keyPoints: bestPolicy.sections.slice(0, 3).map((s) => `${s.heading}: ${s.body}`),
        canEscalate: true,
      },
      followUps: ['I need leave tomorrow', 'Escalate to HR'],
    };
  }

  // 9. Ambiguous / General Fallback (Section 14: Handle ambiguous requests through clarification)
  return {
    content:
      'I want to make sure I help you accurately without guessing. Could you clarify what you’d like to do? Here are the things I can assist with right now:\n\n• **Apply for leave** (e.g., *"I need leave tomorrow"*)\n• **Fix a missed clock-in/out** (e.g., *"I forgot to clock out yesterday"*)\n• **Explain your payslip** (e.g., *"Why is my salary lower this month?"*)\n• **Look up official HR policies** (WFH, Travel, Insurance, Leave, Holidays, IT Security)\n• **Escalate to Human HR** if your question needs a specialist',
    followUps: [
      'I need leave tomorrow',
      'I forgot to clock out yesterday',
      'Why is my salary lower this month?',
      'What is the work from home policy?',
    ],
  };
}
