export type UserRole = 'employee' | 'manager' | 'hr_admin';

export type AppModule =
  | 'overview'
  | 'ai-assistant'
  | 'profile'
  | 'leave'
  | 'attendance'
  | 'payroll'
  | 'policies'
  | 'requests'
  | 'team'
  | 'hr-admin'
  | 'support'
  | 'settings';

export type LeaveType = 'Casual Leave' | 'Sick Leave' | 'Earned Leave';

export interface LeaveBalanceBucket {
  type: LeaveType;
  total: number;
  used: number;
  pending: number;
  available: number;
}

export interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  department: string;
  location: string;
  managerId: string | null;
  managerName: string;
  joinDate: string;
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  avatarInitials: string;
  avatarColor: string;
  employmentType: 'Full-Time' | 'Contract';
  workMode: 'Hybrid' | 'Remote' | 'On-site';
  bankName: string;
  bankAccountMasked: string;
  panMasked: string;
  uanNumber: string;
  status: 'Active' | 'On Leave';
  leaveBalances: Record<LeaveType, LeaveBalanceBucket>;
}

export type AttendanceStatus =
  | 'Present'
  | 'WFH'
  | 'Late'
  | 'Early Departure'
  | 'Missing Punch'
  | 'On Leave'
  | 'Holiday'
  | 'Weekend';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  clockIn: string | null; // HH:MM (24h)
  clockOut: string | null; // HH:MM (24h)
  breakMinutes: number;
  totalMinutes: number;
  status: AttendanceStatus;
  workMode: 'Office' | 'WFH';
  notes?: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  month: string; // YYYY-MM
  monthLabel: string;
  payDate: string;
  basic: number;
  hra: number;
  specialAllowance: number;
  performanceBonus: number;
  grossSalary: number;
  epfEmployee: number;
  epfEmployer: number;
  professionalTax: number;
  incomeTaxTds: number;
  lopDeduction: number;
  totalDeductions: number;
  netSalary: number;
  status: 'Paid' | 'Processing';
  varianceNote?: string;
}

export type RequestType =
  | 'Leave'
  | 'Attendance Correction'
  | 'Payroll Query'
  | 'HR Support'
  | 'WFH';

export type RequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface ApprovalStep {
  stage: 'Submitted' | 'Manager Review' | 'HR Review' | 'Decision';
  label: string;
  actorName: string;
  actorRole: string;
  status: 'completed' | 'current' | 'upcoming' | 'rejected' | 'skipped';
  timestamp?: string;
  comment?: string;
}

export interface HRRequestMetadata {
  leaveType?: LeaveType;
  startDate?: string;
  endDate?: string;
  days?: number;
  isHalfDay?: boolean;
  halfDaySession?: 'First Half' | 'Second Half';
  reason?: string;
  attachmentName?: string;
  correctionDate?: string;
  requestedClockIn?: string;
  requestedClockOut?: string;
  payrollMonth?: string;
  queryCategory?: string;
  priority?: 'Low' | 'Medium' | 'High';
}

export interface HRRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  type: RequestType;
  title: string;
  summary: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  requiresHrReview: boolean;
  approverId: string;
  approverName: string;
  nextAction: string;
  createdByAI: boolean;
  metadata: HRRequestMetadata;
  timeline: ApprovalStep[];
}

export type PolicyCategory =
  | 'Leave'
  | 'Attendance'
  | 'Work-from-Home'
  | 'Travel & Reimbursement'
  | 'Employee Benefits'
  | 'Code of Conduct'
  | 'Holiday'
  | 'IT & Security';

export interface PolicyDocument {
  id: string;
  title: string;
  category: PolicyCategory;
  summary: string;
  lastUpdated: string;
  version: string;
  owner: string;
  effectiveDate: string;
  recentlyUpdated?: boolean;
  keywords: string[];
  sections: { heading: string; body: string }[];
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  day: string;
  type: 'Public' | 'Optional';
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: 'Company' | 'HR' | 'IT' | 'Event';
  date: string;
  author: string;
  pinned?: boolean;
}

export interface UpcomingEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: 'Townhall' | 'Workshop' | 'Wellness' | 'Deadline';
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'action';
  timestamp: string;
  read: boolean;
  linkModule?: AppModule;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  category: 'AI Action' | 'Approval' | 'Policy' | 'Payroll' | 'Security' | 'System';
  details: string;
  status: 'Success' | 'Blocked' | 'Escalated';
}

export type AICardPayload =
  | {
      type: 'leave_confirmation';
      leaveType: LeaveType;
      startDate: string;
      endDate: string;
      days: number;
      isHalfDay: boolean;
      availableBalance: number;
      remainingBalance: number;
      reason: string;
      managerName: string;
      status: 'draft' | 'submitted' | 'cancelled';
      requestId?: string;
    }
  | {
      type: 'attendance_confirmation';
      date: string;
      existingClockIn: string;
      existingClockOut: string | null;
      requestedClockIn: string;
      requestedClockOut: string;
      reason: string;
      managerName: string;
      status: 'draft' | 'submitted' | 'cancelled';
      requestId?: string;
    }
  | {
      type: 'payroll_explanation';
      currentMonth: string;
      previousMonth: string;
      currentNet: number;
      previousNet: number;
      difference: number;
      payrollId: string;
      reasons: { label: string; delta: number; detail: string }[];
    }
  | {
      type: 'policy_answer';
      policyId: string;
      policyTitle: string;
      category: PolicyCategory;
      lastUpdated: string;
      simplifiedAnswer: string;
      keyPoints: string[];
      canEscalate: boolean;
    }
  | {
      type: 'escalation_card';
      topic: string;
      summary: string;
      status: 'draft' | 'submitted';
      ticketId?: string;
    };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  aiGenerated?: boolean;
  card?: AICardPayload | null;
  followUps?: string[];
  isError?: boolean;
}

export interface ConversationSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface AppSettings {
  emailNotifications: boolean;
  approvalAlerts: boolean;
  aiProactiveInsights: boolean;
  compactDensity: boolean;
  reducedMotion: boolean;
  simulateAiOutage: boolean;
  geminiApiKeyConfigured: boolean;
}

export interface LiveClockState {
  isClockedIn: boolean;
  clockInTimestamp: number | null; // epoch ms
  clockOutTimestamp: number | null;
  onBreak: boolean;
  breakStartTimestamp: number | null;
  accumulatedBreakMs: number;
  workMode: 'Office' | 'WFH';
  date: string;
}
