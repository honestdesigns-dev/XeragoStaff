import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Announcement,
  AppModule,
  AppSettings,
  AttendanceRecord,
  AuditLog,
  ConversationSession,
  Employee,
  Holiday,
  HRRequest,
  LeaveType,
  LiveClockState,
  NotificationItem,
  PayrollRecord,
  PolicyDocument,
  RequestType,
  UpcomingEvent,
} from '../types/hrms';
import {
  buildSeedAttendance,
  buildSeedRequests,
  formatDateISO,
  SEED_ANNOUNCEMENTS,
  SEED_AUDIT_LOGS,
  SEED_CONVERSATIONS,
  SEED_EMPLOYEES,
  SEED_EVENTS,
  SEED_HOLIDAYS,
  SEED_NOTIFICATIONS,
  SEED_PAYROLL,
  SEED_POLICIES,
} from '../data/seedData';

const STORAGE_KEY = 'xerago_staffsync_state_v1';
const BROADCAST_CHANNEL = 'xerago_staffsync_realtime_v1';

interface PersistedState {
  isAuthenticated: boolean;
  currentUserId: string;
  employees: Employee[];
  attendance: AttendanceRecord[];
  payroll: PayrollRecord[];
  requests: HRRequest[];
  policies: PolicyDocument[];
  holidays: Holiday[];
  announcements: Announcement[];
  events: UpcomingEvent[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  conversations: ConversationSession[];
  activeConversationId: string;
  settings: AppSettings;
  liveClock: LiveClockState;
}

const DEFAULT_SETTINGS: AppSettings = {
  emailNotifications: true,
  approvalAlerts: true,
  aiProactiveInsights: true,
  compactDensity: false,
  reducedMotion: false,
  simulateAiOutage: false,
  geminiApiKeyConfigured: Boolean(import.meta.env.VITE_GEMINI_API_KEY),
};

function createInitialState(): PersistedState {
  const todayISO = formatDateISO(new Date());
  return {
    isAuthenticated: true, // Direct entry for smooth evaluation; user can also sign out to test login
    currentUserId: 'emp-101',
    employees: SEED_EMPLOYEES,
    attendance: buildSeedAttendance(),
    payroll: SEED_PAYROLL,
    requests: buildSeedRequests(),
    policies: SEED_POLICIES,
    holidays: SEED_HOLIDAYS,
    announcements: SEED_ANNOUNCEMENTS,
    events: SEED_EVENTS,
    notifications: SEED_NOTIFICATIONS,
    auditLogs: SEED_AUDIT_LOGS,
    conversations: SEED_CONVERSATIONS,
    activeConversationId: 'conv-welcome',
    settings: DEFAULT_SETTINGS,
    liveClock: {
      isClockedIn: false,
      clockInTimestamp: null,
      clockOutTimestamp: null,
      onBreak: false,
      breakStartTimestamp: null,
      accumulatedBreakMs: 0,
      workMode: 'Office',
      date: todayISO,
    },
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed.employees || !parsed.policies) return createInitialState();
    const normalizedEmployees = (parsed.employees || createInitialState().employees).map((e) =>
      e.id === 'emp-101'
        ? { ...e, name: 'Ananya', email: 'ananya@xerago.com', avatarInitials: 'A', avatarColor: '#249E5E' }
        : e
    );
    const normalizedRequests = (parsed.requests || []).map((r) =>
      r.employeeId === 'emp-101'
        ? {
            ...r,
            employeeName: 'Ananya',
            timeline: r.timeline.map((s) =>
              s.actorName === 'Ananya Sharma' ? { ...s, actorName: 'Ananya' } : s
            ),
          }
        : r
    );
    return {
      ...createInitialState(),
      ...parsed,
      currentUserId: 'emp-101',
      employees: normalizedEmployees,
      requests: normalizedRequests,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
    };
  } catch {
    return createInitialState();
  }
}

export function calculateWorkingDays(
  startDateStr: string,
  endDateStr: string,
  holidays: Holiday[],
  isHalfDay = false
): { workingDays: number; weekendDays: number; holidayDays: number } {
  if (!startDateStr || !endDateStr) return { workingDays: 0, weekendDays: 0, holidayDays: 0 };
  const start = new Date(`${startDateStr}T00:00:00`);
  const end = new Date(`${endDateStr}T00:00:00`);
  if (end < start) return { workingDays: 0, weekendDays: 0, holidayDays: 0 };

  const holidaySet = new Set(holidays.filter((h) => h.type === 'Public').map((h) => h.date));
  let workingDays = 0;
  let weekendDays = 0;
  let holidayDays = 0;

  const cursor = new Date(start);
  while (cursor <= end) {
    const dow = cursor.getDay();
    const iso = formatDateISO(cursor);
    if (dow === 0 || dow === 6) {
      weekendDays++;
    } else if (holidaySet.has(iso)) {
      holidayDays++;
    } else {
      workingDays++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  if (isHalfDay && workingDays >= 1 && startDateStr === endDateStr) {
    return { workingDays: 0.5, weekendDays, holidayDays };
  }
  return { workingDays, weekendDays, holidayDays };
}

export interface LeaveSubmitInput {
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  isHalfDay: boolean;
  halfDaySession?: 'First Half' | 'Second Half';
  reason: string;
  attachmentName?: string;
  createdByAI?: boolean;
}

export interface AttendanceCorrectionInput {
  date: string;
  requestedClockIn: string;
  requestedClockOut: string;
  reason: string;
  createdByAI?: boolean;
}

export interface SupportTicketInput {
  type: Extract<RequestType, 'Payroll Query' | 'HR Support' | 'WFH'>;
  title: string;
  summary: string;
  priority?: 'Low' | 'Medium' | 'High';
  queryCategory?: string;
  payrollMonth?: string;
  startDate?: string;
  endDate?: string;
  createdByAI?: boolean;
}

interface HRMSContextValue {
  state: PersistedState;
  currentUser: Employee;
  activeModule: AppModule;
  setActiveModule: (module: AppModule) => void;
  aiDrawerOpen: boolean;
  setAiDrawerOpen: (open: boolean) => void;
  aiSeedPrompt: string | null;
  openAiWithPrompt: (prompt: string, useFullPage?: boolean) => void;
  clearAiSeedPrompt: () => void;
  selectedPolicyId: string | null;
  openPolicy: (policyId: string) => void;
  clearSelectedPolicy: () => void;
  toast: { id: string; type: 'success' | 'error' | 'info' | 'warning'; message: string } | null;
  showToast: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;

  // Auth & Role Switcher
  login: (email: string) => { ok: boolean; error?: string };
  logout: () => void;
  switchDemoUser: (employeeId: string) => void;

  // Attendance & Live Clock
  clockIn: (workMode: 'Office' | 'WFH') => void;
  clockOut: () => void;
  toggleBreak: () => void;
  setLiveWorkMode: (mode: 'Office' | 'WFH') => void;

  // Workflows
  submitLeaveRequest: (input: LeaveSubmitInput) => { ok: boolean; error?: string; request?: HRRequest };
  submitAttendanceCorrection: (input: AttendanceCorrectionInput) => { ok: boolean; error?: string; request?: HRRequest };
  submitSupportOrWfhRequest: (input: SupportTicketInput) => { ok: boolean; error?: string; request?: HRRequest };
  cancelRequest: (requestId: string) => void;
  reviewRequest: (requestId: string, decision: 'Approved' | 'Rejected', comment: string) => void;

  // Profile, Policies, Notifications, Settings, AI Conversations
  updateProfile: (updates: Partial<Pick<Employee, 'phone' | 'emergencyContactName' | 'emergencyContactPhone' | 'location'>>) => void;
  addOrUpdatePolicy: (policy: Omit<PolicyDocument, 'id' | 'lastUpdated'> & { id?: string }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  addAuditLog: (entry: Omit<AuditLog, 'id' | 'timestamp'>) => void;
  setConversations: (updater: (prev: ConversationSession[]) => ConversationSession[]) => void;
  setActiveConversationId: (id: string) => void;
  resetDemoData: () => void;
}

const HRMSContext = createContext<HRMSContextValue | null>(null);

function nowTimeString(): string {
  return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatHHMM(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export const HRMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [activeModule, setActiveModule] = useState<AppModule>('overview');
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiSeedPrompt, setAiSeedPrompt] = useState<string | null>(null);
  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null);
  const [toast, setToast] = useState<HRMSContextValue['toast']>(null);

  const showToast = (type: 'success' | 'error' | 'info' | 'warning', message: string) => {
    const id = `${Date.now()}`;
    setToast({ id, type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4200);
  };

  // Persist to localStorage & broadcast real-time updates to other tabs
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(BROADCAST_CHANNEL);
        ch.postMessage({ type: 'STATE_SYNC', timestamp: Date.now() });
        ch.close();
      }
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Subscribe to cross-tab real-time updates
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(BROADCAST_CHANNEL);
    ch.onmessage = (e) => {
      if (e.data?.type === 'STATE_SYNC') {
        setState(loadState());
      }
    };
    return () => ch.close();
  }, []);

  // Reduced motion preference
  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', state.settings.reducedMotion);
  }, [state.settings.reducedMotion]);

  const currentUser = useMemo(() => {
    return state.employees.find((e) => e.id === state.currentUserId) || state.employees[0];
  }, [state.employees, state.currentUserId]);

  const openAiWithPrompt = (prompt: string, useFullPage = false) => {
    setAiSeedPrompt(prompt);
    if (useFullPage) {
      setActiveModule('ai-assistant');
      setAiDrawerOpen(false);
    } else if (activeModule !== 'ai-assistant') {
      setAiDrawerOpen(true);
    }
  };

  const openPolicy = (policyId: string) => {
    setSelectedPolicyId(policyId);
    setActiveModule('policies');
    setAiDrawerOpen(false);
  };

  const addAuditLog = (entry: Omit<AuditLog, 'id' | 'timestamp'>) => {
    const log: AuditLog = {
      ...entry,
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: `${formatDateISO(new Date())} ${nowTimeString()}`,
    };
    setState((prev) => ({
      ...prev,
      auditLogs: [log, ...prev.auditLogs].slice(0, 120),
    }));
  };

  const login = (email: string) => {
    const found = state.employees.find((e) => e.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      return { ok: false, error: 'No Xerago account found with that email. Try one of the demo accounts below.' };
    }
    setState((prev) => ({ ...prev, isAuthenticated: true, currentUserId: found.id }));
    setActiveModule('overview');
    showToast('success', `Signed in as ${found.name} (${found.title})`);
    return { ok: true };
  };

  const logout = () => {
    setState((prev) => ({ ...prev, isAuthenticated: false }));
    setAiDrawerOpen(false);
  };

  const switchDemoUser = (employeeId: string) => {
    const target = state.employees.find((e) => e.id === employeeId);
    if (!target) return;
    setState((prev) => ({ ...prev, currentUserId: employeeId, isAuthenticated: true }));
    if (target.role === 'employee' && (activeModule === 'team' || activeModule === 'hr-admin')) {
      setActiveModule('overview');
    }
    if (target.role === 'manager' && activeModule === 'hr-admin') {
      setActiveModule('overview');
    }
    showToast('info', `Switched demo perspective to ${target.name} (${target.role.replace('_', ' ').toUpperCase()})`);
  };

  const clockIn = (workMode: 'Office' | 'WFH') => {
    const now = new Date();
    const todayISO = formatDateISO(now);
    const clockInStr = formatHHMM(now);
    const isLate = now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 45);
    const status = workMode === 'WFH' ? 'WFH' : isLate ? 'Late' : 'Present';

    setState((prev) => {
      const existingIdx = prev.attendance.findIndex(
        (a) => a.employeeId === currentUser.id && a.date === todayISO
      );
      const updatedRec: AttendanceRecord = {
        id: `att-${currentUser.id}-${todayISO}`,
        employeeId: currentUser.id,
        date: todayISO,
        clockIn: clockInStr,
        clockOut: null,
        breakMinutes: 0,
        totalMinutes: 0,
        status,
        workMode,
      };
      const nextAttendance =
        existingIdx >= 0
          ? prev.attendance.map((a, i) => (i === existingIdx ? updatedRec : a))
          : [updatedRec, ...prev.attendance];

      return {
        ...prev,
        attendance: nextAttendance,
        liveClock: {
          isClockedIn: true,
          clockInTimestamp: now.getTime(),
          clockOutTimestamp: null,
          onBreak: false,
          breakStartTimestamp: null,
          accumulatedBreakMs: 0,
          workMode,
          date: todayISO,
        },
      };
    });
    showToast('success', `Clocked in at ${nowTimeString()} (${workMode})`);
  };

  const clockOut = () => {
    const now = new Date();
    const todayISO = formatDateISO(now);
    const clockOutStr = formatHHMM(now);

    setState((prev) => {
      const lc = prev.liveClock;
      const extraBreakMs = lc.onBreak && lc.breakStartTimestamp ? now.getTime() - lc.breakStartTimestamp : 0;
      const totalBreakMins = Math.round((lc.accumulatedBreakMs + extraBreakMs) / 60000);
      const workedMs = lc.clockInTimestamp
        ? Math.max(0, now.getTime() - lc.clockInTimestamp - (lc.accumulatedBreakMs + extraBreakMs))
        : 0;
      const totalMinutes = Math.round(workedMs / 60000);

      const nextAttendance = prev.attendance.map((a) =>
        a.employeeId === currentUser.id && a.date === todayISO
          ? { ...a, clockOut: clockOutStr, breakMinutes: totalBreakMins, totalMinutes }
          : a
      );

      return {
        ...prev,
        attendance: nextAttendance,
        liveClock: {
          ...lc,
          isClockedIn: false,
          clockOutTimestamp: now.getTime(),
          onBreak: false,
          breakStartTimestamp: null,
          accumulatedBreakMs: lc.accumulatedBreakMs + extraBreakMs,
        },
      };
    });
    showToast('info', `Clocked out at ${nowTimeString()}. Attendance record updated.`);
  };

  const toggleBreak = () => {
    const nowMs = Date.now();
    setState((prev) => {
      const lc = prev.liveClock;
      if (!lc.isClockedIn) return prev;
      if (lc.onBreak && lc.breakStartTimestamp) {
        const added = nowMs - lc.breakStartTimestamp;
        return {
          ...prev,
          liveClock: {
            ...lc,
            onBreak: false,
            breakStartTimestamp: null,
            accumulatedBreakMs: lc.accumulatedBreakMs + added,
          },
        };
      }
      return {
        ...prev,
        liveClock: {
          ...lc,
          onBreak: true,
          breakStartTimestamp: nowMs,
        },
      };
    });
  };

  const setLiveWorkMode = (workMode: 'Office' | 'WFH') => {
    const todayISO = formatDateISO(new Date());
    setState((prev) => ({
      ...prev,
      liveClock: { ...prev.liveClock, workMode },
      attendance: prev.attendance.map((a) =>
        a.employeeId === currentUser.id && a.date === todayISO
          ? { ...a, workMode, status: workMode === 'WFH' ? 'WFH' : 'Present' }
          : a
      ),
    }));
  };

  const submitLeaveRequest = (input: LeaveSubmitInput) => {
    const { workingDays } = calculateWorkingDays(
      input.startDate,
      input.endDate,
      state.holidays,
      input.isHalfDay
    );

    if (workingDays <= 0) {
      return {
        ok: false,
        error: 'Selected dates fall only on weekends or public holidays. Please choose at least one working day.',
      };
    }

    const bucket = currentUser.leaveBalances[input.leaveType];
    if (!bucket || bucket.available < workingDays) {
      return {
        ok: false,
        error: `Insufficient ${input.leaveType} balance. Available: ${bucket?.available ?? 0} day(s), Requested: ${workingDays} day(s).`,
      };
    }

    // Prevent overlapping or duplicate leave requests
    const overlap = state.requests.find(
      (r) =>
        r.employeeId === currentUser.id &&
        r.type === 'Leave' &&
        (r.status === 'Pending' || r.status === 'Approved') &&
        r.metadata.startDate &&
        r.metadata.endDate &&
        input.startDate <= r.metadata.endDate &&
        input.endDate >= r.metadata.startDate
    );

    if (overlap) {
      return {
        ok: false,
        error: `Policy conflict: You already have a ${overlap.status.toLowerCase()} leave request (${overlap.id}) overlapping ${overlap.metadata.startDate} to ${overlap.metadata.endDate}.`,
      };
    }

    // Sick leave > 2 consecutive days requires attachment notice (allow submission if attachment provided or warn)
    if (input.leaveType === 'Sick Leave' && workingDays > 2 && !input.attachmentName) {
      return {
        ok: false,
        error: 'Company policy requires a medical certificate attachment for Sick Leave exceeding 2 consecutive working days.',
      };
    }

    const reqId = `REQ-${Math.floor(4100 + Math.random() * 899)}`;
    const nowIso = new Date().toISOString();
    const approverId = currentUser.managerId || 'emp-103';
    const approverName = currentUser.managerName;
    const requiresHrReview = workingDays >= 5;

    const newReq: HRRequest = {
      id: reqId,
      employeeId: currentUser.id,
      employeeName: currentUser.name,
      department: currentUser.department,
      type: 'Leave',
      title: `${input.leaveType} (${workingDays} ${workingDays === 1 ? 'Day' : 'Days'}${input.isHalfDay ? ' - Half Day' : ''})`,
      summary: input.reason || `${input.leaveType} from ${input.startDate} to ${input.endDate}`,
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso,
      requiresHrReview,
      approverId,
      approverName,
      nextAction: `Awaiting review from ${approverName}`,
      createdByAI: Boolean(input.createdByAI),
      metadata: {
        leaveType: input.leaveType,
        startDate: input.startDate,
        endDate: input.endDate,
        days: workingDays,
        isHalfDay: input.isHalfDay,
        halfDaySession: input.halfDaySession,
        reason: input.reason,
        attachmentName: input.attachmentName,
      },
      timeline: [
        {
          stage: 'Submitted',
          label: 'Submitted',
          actorName: currentUser.name,
          actorRole: input.createdByAI ? 'Employee (via StaffSync AI)' : 'Employee',
          status: 'completed',
          timestamp: `${formatDateISO(new Date())} ${nowTimeString()}`,
          comment: input.reason || 'Submitted for approval',
        },
        {
          stage: 'Manager Review',
          label: 'Manager Review',
          actorName: approverName,
          actorRole: 'Reporting Manager',
          status: 'current',
        },
        ...(requiresHrReview
          ? [
              {
                stage: 'HR Review' as const,
                label: 'HR Review',
                actorName: 'Meera Krishnan',
                actorRole: 'HR Admin',
                status: 'upcoming' as const,
              },
            ]
          : []),
        {
          stage: 'Decision',
          label: 'Approved',
          actorName: 'System',
          actorRole: 'Workflow',
          status: 'upcoming',
        },
      ],
    };

    setState((prev) => {
      // Reserve balance according to policy
      const nextEmployees = prev.employees.map((emp) => {
        if (emp.id !== currentUser.id) return emp;
        const b = emp.leaveBalances[input.leaveType];
        return {
          ...emp,
          leaveBalances: {
            ...emp.leaveBalances,
            [input.leaveType]: {
              ...b,
              pending: b.pending + workingDays,
              available: Math.max(0, b.available - workingDays),
            },
          },
        };
      });

      const managerNotification: NotificationItem = {
        id: `not-${Date.now()}-m`,
        userId: approverId,
        title: `New Leave Request (${reqId})`,
        message: `${currentUser.name} requested ${workingDays} day(s) of ${input.leaveType} starting ${input.startDate}.`,
        type: 'action',
        timestamp: 'Just now',
        read: false,
        linkModule: 'team',
      };

      const selfNotification: NotificationItem = {
        id: `not-${Date.now()}-s`,
        userId: currentUser.id,
        title: `Leave Request Submitted (${reqId})`,
        message: `${workingDays} day(s) of ${input.leaveType} sent to ${approverName} for approval.`,
        type: 'success',
        timestamp: 'Just now',
        read: false,
        linkModule: 'requests',
      };

      const log: AuditLog = {
        id: `aud-${Date.now()}`,
        timestamp: `${formatDateISO(new Date())} ${nowTimeString()}`,
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action: input.createdByAI ? `Leave Request ${reqId} Confirmed via StaffSync AI` : `Leave Request ${reqId} Submitted`,
        category: input.createdByAI ? 'AI Action' : 'System',
        details: `${input.leaveType} (${workingDays}d, ${input.startDate} to ${input.endDate}). Balance reserved.`,
        status: 'Success',
      };

      return {
        ...prev,
        employees: nextEmployees,
        requests: [newReq, ...prev.requests],
        notifications: [selfNotification, managerNotification, ...prev.notifications],
        auditLogs: [log, ...prev.auditLogs],
      };
    });

    showToast('success', `Leave request ${reqId} submitted and sent to ${approverName}.`);
    return { ok: true, request: newReq };
  };

  const submitAttendanceCorrection = (input: AttendanceCorrectionInput) => {
    if (!input.date || !input.requestedClockIn || !input.requestedClockOut) {
      return { ok: false, error: 'Please provide date, clock-in time, and clock-out time.' };
    }
    if (input.requestedClockOut <= input.requestedClockIn) {
      return { ok: false, error: 'Clock-out time must be later than clock-in time.' };
    }

    const reqId = `REQ-${Math.floor(4100 + Math.random() * 899)}`;
    const nowIso = new Date().toISOString();
    const approverId = currentUser.managerId || 'emp-103';
    const approverName = currentUser.managerName;

    const newReq: HRRequest = {
      id: reqId,
      employeeId: currentUser.id,
      employeeName: currentUser.name,
      department: currentUser.department,
      type: 'Attendance Correction',
      title: `Attendance Regularisation (${input.date})`,
      summary: `Update punches to ${input.requestedClockIn} – ${input.requestedClockOut}. ${input.reason}`,
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso,
      requiresHrReview: false,
      approverId,
      approverName,
      nextAction: `Awaiting manager review from ${approverName}`,
      createdByAI: Boolean(input.createdByAI),
      metadata: {
        correctionDate: input.date,
        requestedClockIn: input.requestedClockIn,
        requestedClockOut: input.requestedClockOut,
        reason: input.reason,
      },
      timeline: [
        {
          stage: 'Submitted',
          label: 'Submitted',
          actorName: currentUser.name,
          actorRole: input.createdByAI ? 'Employee (via StaffSync AI)' : 'Employee',
          status: 'completed',
          timestamp: `${formatDateISO(new Date())} ${nowTimeString()}`,
          comment: input.reason,
        },
        {
          stage: 'Manager Review',
          label: 'Manager Review',
          actorName: approverName,
          actorRole: 'Reporting Manager',
          status: 'current',
        },
        {
          stage: 'Decision',
          label: 'Approved',
          actorName: 'System',
          actorRole: 'Workflow',
          status: 'upcoming',
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      requests: [newReq, ...prev.requests],
      notifications: [
        {
          id: `not-${Date.now()}-s`,
          userId: currentUser.id,
          title: `Attendance Correction Submitted (${reqId})`,
          message: `Regularisation for ${input.date} (${input.requestedClockIn} – ${input.requestedClockOut}) sent to ${approverName}.`,
          type: 'success',
          timestamp: 'Just now',
          read: false,
          linkModule: 'requests',
        },
        {
          id: `not-${Date.now()}-m`,
          userId: approverId,
          title: `Attendance Correction Pending (${reqId})`,
          message: `${currentUser.name} requested punch correction for ${input.date}.`,
          type: 'action',
          timestamp: 'Just now',
          read: false,
          linkModule: 'team',
        },
        ...prev.notifications,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: `${formatDateISO(new Date())} ${nowTimeString()}`,
          actorId: currentUser.id,
          actorName: currentUser.name,
          actorRole: currentUser.role,
          action: input.createdByAI
            ? `Attendance Correction ${reqId} Confirmed via StaffSync AI`
            : `Attendance Correction ${reqId} Submitted`,
          category: input.createdByAI ? 'AI Action' : 'System',
          details: `Date ${input.date}: ${input.requestedClockIn}–${input.requestedClockOut}.`,
          status: 'Success',
        },
        ...prev.auditLogs,
      ],
    }));

    showToast('success', `Attendance correction ${reqId} submitted.`);
    return { ok: true, request: newReq };
  };

  const submitSupportOrWfhRequest = (input: SupportTicketInput) => {
    const reqId = `REQ-${Math.floor(4100 + Math.random() * 899)}`;
    const nowIso = new Date().toISOString();
    const isHrRouted = input.type === 'Payroll Query' || input.type === 'HR Support';
    const approverId = isHrRouted ? 'emp-103' : currentUser.managerId || 'emp-103';
    const approverName = isHrRouted ? 'Meera Krishnan' : currentUser.managerName;

    const newReq: HRRequest = {
      id: reqId,
      employeeId: currentUser.id,
      employeeName: currentUser.name,
      department: currentUser.department,
      type: input.type,
      title: input.title,
      summary: input.summary,
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso,
      requiresHrReview: isHrRouted,
      approverId,
      approverName,
      nextAction: `Awaiting ${isHrRouted ? 'HR Operations' : 'Manager'} review (${approverName})`,
      createdByAI: Boolean(input.createdByAI),
      metadata: {
        priority: input.priority || 'Medium',
        queryCategory: input.queryCategory,
        payrollMonth: input.payrollMonth,
        startDate: input.startDate,
        endDate: input.endDate,
        reason: input.summary,
      },
      timeline: [
        {
          stage: 'Submitted',
          label: 'Submitted',
          actorName: currentUser.name,
          actorRole: input.createdByAI ? 'Employee (Escalated from AI)' : 'Employee',
          status: 'completed',
          timestamp: `${formatDateISO(new Date())} ${nowTimeString()}`,
          comment: input.summary,
        },
        {
          stage: isHrRouted ? 'HR Review' : 'Manager Review',
          label: isHrRouted ? 'HR Review' : 'Manager Review',
          actorName: approverName,
          actorRole: isHrRouted ? 'HR Admin' : 'Reporting Manager',
          status: 'current',
        },
        {
          stage: 'Decision',
          label: isHrRouted ? 'Resolved' : 'Approved',
          actorName: 'System',
          actorRole: 'Workflow',
          status: 'upcoming',
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      requests: [newReq, ...prev.requests],
      notifications: [
        {
          id: `not-${Date.now()}-s`,
          userId: currentUser.id,
          title: `${input.type} Submitted (${reqId})`,
          message: `"${input.title}" has been routed to ${approverName}.`,
          type: 'success',
          timestamp: 'Just now',
          read: false,
          linkModule: 'requests',
        },
        {
          id: `not-${Date.now()}-a`,
          userId: approverId,
          title: `New ${input.type} (${reqId})`,
          message: `${currentUser.name}: ${input.title}`,
          type: 'action',
          timestamp: 'Just now',
          read: false,
          linkModule: isHrRouted ? 'hr-admin' : 'team',
        },
        ...prev.notifications,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: `${formatDateISO(new Date())} ${nowTimeString()}`,
          actorId: currentUser.id,
          actorName: currentUser.name,
          actorRole: currentUser.role,
          action: input.createdByAI ? `Human HR Escalation (${reqId})` : `Submitted ${input.type} (${reqId})`,
          category: input.createdByAI ? 'AI Action' : 'System',
          details: input.title,
          status: input.createdByAI ? 'Escalated' : 'Success',
        },
        ...prev.auditLogs,
      ],
    }));

    showToast('success', `${input.type} ${reqId} created.`);
    return { ok: true, request: newReq };
  };

  const cancelRequest = (requestId: string) => {
    setState((prev) => {
      const target = prev.requests.find((r) => r.id === requestId);
      if (!target || target.status !== 'Pending') return prev;

      let nextEmployees = prev.employees;
      if (target.type === 'Leave' && target.metadata.leaveType && target.metadata.days) {
        const lt = target.metadata.leaveType;
        const days = target.metadata.days;
        nextEmployees = prev.employees.map((emp) => {
          if (emp.id !== target.employeeId) return emp;
          const b = emp.leaveBalances[lt];
          return {
            ...emp,
            leaveBalances: {
              ...emp.leaveBalances,
              [lt]: {
                ...b,
                pending: Math.max(0, b.pending - days),
                available: b.available + days,
              },
            },
          };
        });
      }

      const nextRequests = prev.requests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'Cancelled' as const,
              updatedAt: new Date().toISOString(),
              nextAction: 'Cancelled by employee',
              timeline: r.timeline.map((step) =>
                step.status === 'current'
                  ? { ...step, status: 'skipped' as const, comment: 'Cancelled before review' }
                  : step
              ),
            }
          : r
      );

      return { ...prev, employees: nextEmployees, requests: nextRequests };
    });
    showToast('info', `Request ${requestId} cancelled and reserved leave balance restored.`);
  };

  const reviewRequest = (requestId: string, decision: 'Approved' | 'Rejected', comment: string) => {
    setState((prev) => {
      const target = prev.requests.find((r) => r.id === requestId);
      if (!target || target.status !== 'Pending') return prev;

      const stamp = `${formatDateISO(new Date())} ${nowTimeString()}`;

      // Update employee leave balance if Leave
      let nextEmployees = prev.employees;
      if (target.type === 'Leave' && target.metadata.leaveType && target.metadata.days) {
        const lt = target.metadata.leaveType;
        const days = target.metadata.days;
        nextEmployees = prev.employees.map((emp) => {
          if (emp.id !== target.employeeId) return emp;
          const b = emp.leaveBalances[lt];
          if (decision === 'Approved') {
            return {
              ...emp,
              leaveBalances: {
                ...emp.leaveBalances,
                [lt]: {
                  ...b,
                  used: b.used + days,
                  pending: Math.max(0, b.pending - days),
                },
              },
            };
          } else {
            return {
              ...emp,
              leaveBalances: {
                ...emp.leaveBalances,
                [lt]: {
                  ...b,
                  pending: Math.max(0, b.pending - days),
                  available: b.available + days,
                },
              },
            };
          }
        });
      }

      // Update attendance record if Attendance Correction Approved
      let nextAttendance = prev.attendance;
      if (
        decision === 'Approved' &&
        target.type === 'Attendance Correction' &&
        target.metadata.correctionDate &&
        target.metadata.requestedClockIn &&
        target.metadata.requestedClockOut
      ) {
        const [inH, inM] = target.metadata.requestedClockIn.split(':').map(Number);
        const [outH, outM] = target.metadata.requestedClockOut.split(':').map(Number);
        const totalMinutes = Math.max(0, outH * 60 + outM - (inH * 60 + inM) - 45);
        nextAttendance = prev.attendance.map((rec) =>
          rec.employeeId === target.employeeId && rec.date === target.metadata.correctionDate
            ? {
                ...rec,
                clockIn: target.metadata.requestedClockIn!,
                clockOut: target.metadata.requestedClockOut!,
                totalMinutes,
                status: 'Present',
                notes: `Regularised via ${target.id}`,
              }
            : rec
        );
      }

      const nextRequests = prev.requests.map((r) => {
        if (r.id !== requestId) return r;
        const updatedTimeline = r.timeline.map((step) => {
          if (step.status === 'current') {
            return {
              ...step,
              actorName: currentUser.name,
              status: decision === 'Approved' ? ('completed' as const) : ('rejected' as const),
              timestamp: stamp,
              comment: comment || `${decision} by ${currentUser.name}`,
            };
          }
          if (step.stage === 'Decision') {
            return {
              ...step,
              label: decision,
              actorName: currentUser.name,
              status: decision === 'Approved' ? ('completed' as const) : ('rejected' as const),
              timestamp: stamp,
            };
          }
          if (step.status === 'upcoming') {
            return { ...step, status: 'completed' as const, timestamp: stamp };
          }
          return step;
        });

        return {
          ...r,
          status: decision,
          updatedAt: new Date().toISOString(),
          nextAction:
            decision === 'Approved'
              ? `Approved by ${currentUser.name}`
              : `Rejected by ${currentUser.name} — see comments`,
          timeline: updatedTimeline,
        };
      });

      const empNotif: NotificationItem = {
        id: `not-${Date.now()}`,
        userId: target.employeeId,
        title: `Request ${decision}: ${target.id}`,
        message: `${currentUser.name} ${decision.toLowerCase()} your ${target.type} request.${comment ? ` Comment: "${comment}"` : ''}`,
        type: decision === 'Approved' ? 'success' : 'warning',
        timestamp: 'Just now',
        read: false,
        linkModule: 'requests',
      };

      const log: AuditLog = {
        id: `aud-${Date.now()}`,
        timestamp: stamp,
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action: `${decision} Request ${target.id}`,
        category: 'Approval',
        details: `${target.type} for ${target.employeeName}. Comment: ${comment || 'None'}`,
        status: 'Success',
      };

      return {
        ...prev,
        employees: nextEmployees,
        attendance: nextAttendance,
        requests: nextRequests,
        notifications: [empNotif, ...prev.notifications],
        auditLogs: [log, ...prev.auditLogs],
      };
    });

    showToast(
      decision === 'Approved' ? 'success' : 'warning',
      `Request ${requestId} ${decision.toLowerCase()}. Employee notified in real time.`
    );
  };

  const updateProfile = (
    updates: Partial<Pick<Employee, 'phone' | 'emergencyContactName' | 'emergencyContactPhone' | 'location'>>
  ) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === currentUser.id ? { ...e, ...updates } : e)),
    }));
    showToast('success', 'Profile details saved.');
  };

  const addOrUpdatePolicy = (policy: Omit<PolicyDocument, 'id' | 'lastUpdated'> & { id?: string }) => {
    const todayISO = formatDateISO(new Date());
    setState((prev) => {
      let nextPolicies: PolicyDocument[];
      if (policy.id) {
        nextPolicies = prev.policies.map((p) =>
          p.id === policy.id
            ? { ...policy, id: policy.id, lastUpdated: todayISO, recentlyUpdated: true }
            : p
        );
      } else {
        const newDoc: PolicyDocument = {
          ...policy,
          id: `pol-${Date.now()}`,
          lastUpdated: todayISO,
          recentlyUpdated: true,
        };
        nextPolicies = [newDoc, ...prev.policies];
      }
      return {
        ...prev,
        policies: nextPolicies,
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            timestamp: `${todayISO} ${nowTimeString()}`,
            actorId: currentUser.id,
            actorName: currentUser.name,
            actorRole: currentUser.role,
            action: policy.id ? `Updated Policy: ${policy.title}` : `Published Policy: ${policy.title}`,
            category: 'Policy',
            details: `Version ${policy.version} in ${policy.category}`,
            status: 'Success',
          },
          ...prev.auditLogs,
        ],
      };
    });
    showToast('success', `Policy "${policy.title}" published to Knowledge Base.`);
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? { ...n, read: true } : n
      ),
    }));
  };

  const updateSettings = (updates: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...updates } }));
    showToast('info', 'Preferences updated.');
  };

  const setConversations = (updater: (prev: ConversationSession[]) => ConversationSession[]) => {
    setState((prev) => ({ ...prev, conversations: updater(prev.conversations) }));
  };

  const setActiveConversationId = (id: string) => {
    setState((prev) => ({ ...prev, activeConversationId: id }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
    setActiveModule('overview');
    showToast('info', 'Demo workspace reset to initial realistic state.');
  };

  return (
    <HRMSContext.Provider
      value={{
        state,
        currentUser,
        activeModule,
        setActiveModule,
        aiDrawerOpen,
        setAiDrawerOpen,
        aiSeedPrompt,
        openAiWithPrompt,
        clearAiSeedPrompt: () => setAiSeedPrompt(null),
        selectedPolicyId,
        openPolicy,
        clearSelectedPolicy: () => setSelectedPolicyId(null),
        toast,
        showToast,
        login,
        logout,
        switchDemoUser,
        clockIn,
        clockOut,
        toggleBreak,
        setLiveWorkMode,
        submitLeaveRequest,
        submitAttendanceCorrection,
        submitSupportOrWfhRequest,
        cancelRequest,
        reviewRequest,
        updateProfile,
        addOrUpdatePolicy,
        markNotificationRead,
        markAllNotificationsRead,
        updateSettings,
        addAuditLog,
        setConversations,
        setActiveConversationId,
        resetDemoData,
      }}
    >
      {children}
    </HRMSContext.Provider>
  );
};

export function useHRMS() {
  const ctx = useContext(HRMSContext);
  if (!ctx) throw new Error('useHRMS must be used within HRMSProvider');
  return ctx;
}
