import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  History,
  LifeBuoy,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';
import { generateAIResponse } from '../../lib/aiEngine';
import { downloadPayslipPDF, formatINR } from '../../lib/pdfGenerator';
import { AICardPayload, ChatMessage, LeaveType } from '../../types/hrms';

interface StaffSyncAIProps {
  mode: 'page' | 'drawer';
  onClose?: () => void;
}

function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/g);
    return (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, j) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={j} className="font-semibold text-[#1F1F1F]">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('*') && part.endsWith('*')) {
            return (
              <em key={j} className="italic text-[#5B6780]">
                {part.slice(1, -1)}
              </em>
            );
          }
          return <React.Fragment key={j}>{part}</React.Fragment>;
        })}
      </p>
    );
  });
}

export const StaffSyncAI: React.FC<StaffSyncAIProps> = ({ mode, onClose }) => {
  const {
    state,
    currentUser,
    aiSeedPrompt,
    clearAiSeedPrompt,
    submitLeaveRequest,
    submitAttendanceCorrection,
    submitSupportOrWfhRequest,
    openPolicy,
    setActiveModule,
    addAuditLog,
    setConversations,
    setActiveConversationId,
    showToast,
  } = useHRMS();

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [lastUserQuery, setLastUserQuery] = useState<string>('');
  const [showHistoryMobile, setShowHistoryMobile] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeSession =
    state.conversations.find((c) => c.id === state.activeConversationId) || state.conversations[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length, isTyping]);

  useEffect(() => {
    if (aiSeedPrompt) {
      const prompt = aiSeedPrompt;
      clearAiSeedPrompt();
      handleSend(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiSeedPrompt]);

  const createNewConversation = () => {
    const id = `conv-${Date.now()}`;
    const newSession = {
      id,
      title: 'New Conversation',
      updatedAt: 'Just now',
      messages: [
        {
          id: `msg-${Date.now()}`,
          role: 'assistant' as const,
          aiGenerated: true,
          timestamp: 'Just now',
          content: `Hello ${currentUser.name.split(' ')[0]}. How can I help with your leave, attendance, payroll, or policy questions today?`,
          followUps: [
            'I need leave tomorrow',
            'I forgot to clock out yesterday',
            'Why is my salary lower this month?',
            'What is the work from home policy?',
          ],
        },
      ],
    };
    setConversations((prev) => [newSession, ...prev]);
    setActiveConversationId(id);
    setShowHistoryMobile(false);
  };

  const deleteConversation = (id: string) => {
    if (state.conversations.length <= 1) return;
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (state.activeConversationId === id && next[0]) {
        setActiveConversationId(next[0].id);
      }
      return next;
    });
  };

  const updateMessageCard = (msgId: string, updater: (card: AICardPayload) => AICardPayload) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id !== activeSession.id
          ? conv
          : {
              ...conv,
              messages: conv.messages.map((m) =>
                m.id === msgId && m.card ? { ...m, card: updater(m.card) } : m
              ),
            }
      )
    );
  };

  const handleSend = (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || isTyping) return;

    const queryToRun = text === 'Retry request' && lastUserQuery ? lastUserQuery : text;
    if (text !== 'Retry request') setLastUserQuery(text);
    setInput('');

    const nowStamp = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: queryToRun,
      timestamp: nowStamp,
    };

    const lastAssistant = [...(activeSession?.messages || [])]
      .reverse()
      .find((m) => m.role === 'assistant');
    const previousAssistantContext = lastAssistant?.content.includes('What time did you finish work')
      ? 'awaiting_clockout_time'
      : undefined;

    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === activeSession.id
          ? {
              ...conv,
              title: conv.title === 'New Conversation' ? queryToRun.slice(0, 38) : conv.title,
              updatedAt: 'Just now',
              messages: [...conv.messages, userMsg],
            }
          : conv
      )
    );

    setIsTyping(true);
    setTimeout(() => {
      const result = generateAIResponse(queryToRun, {
        currentUser,
        allEmployees: state.employees,
        attendance: state.attendance,
        payroll: state.payroll,
        requests: state.requests,
        policies: state.policies,
        holidays: state.holidays,
        simulateOutage: state.settings.simulateAiOutage,
        previousAssistantContext,
      });

      if (result.auditAction) {
        addAuditLog({
          actorId: currentUser.id,
          actorName: currentUser.name,
          actorRole: currentUser.role,
          ...result.auditAction,
        });
      }

      const botMsg: ChatMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        aiGenerated: true,
        timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        content: result.content,
        card: result.card || null,
        followUps: result.followUps,
        isError: result.isError,
      };

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeSession.id
            ? { ...conv, updatedAt: 'Just now', messages: [...conv.messages, botMsg] }
            : conv
        )
      );
      setIsTyping(false);
    }, 350);
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast('info', 'Voice input is not supported in this browser.');
      return;
    }
    if (isListening) {
      setIsListening(false);
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      setIsListening(true);
      recognition.onresult = (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const renderInteractiveCard = (msg: ChatMessage) => {
    if (!msg.card) return null;
    const isEditing = editingMsgId === msg.id;

    if (msg.card.type === 'leave_confirmation') {
      const card = msg.card;
      const isSubmitted = card.status === 'submitted';

      return (
        <div className="mt-3 rounded-lg border border-[#D1D7DC] bg-white p-4">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#249E5E]" />
              <span className="text-xs font-bold uppercase tracking-wide text-[#1F1F1F]">
                Leave Request Summary
              </span>
            </div>
            {isSubmitted ? (
              <span className="inline-flex items-center gap-1 rounded bg-[#EDF7ED] px-2 py-0.5 text-xs font-semibold text-[#0E811C]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Submitted ({card.requestId})
              </span>
            ) : (
              <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                Confirmation Required
              </span>
            )}
          </div>

          {isEditing && !isSubmitted ? (
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-[#5B6780]">Leave Type</span>
                  <select
                    value={card.leaveType}
                    onChange={(e) => {
                      const lt = e.target.value as LeaveType;
                      const avail = currentUser.leaveBalances[lt].available;
                      updateMessageCard(msg.id, (c) =>
                        c.type === 'leave_confirmation'
                          ? { ...c, leaveType: lt, availableBalance: avail, remainingBalance: Math.max(0, avail - c.days) }
                          : c
                      );
                    }}
                    className="mt-1 w-full rounded border border-[#8A94A6] px-2.5 py-1.5 text-[#1F1F1F]"
                  >
                    <option value="Casual Leave">Casual Leave</option>
                    <option value="Sick Leave">Sick Leave</option>
                    <option value="Earned Leave">Earned Leave</option>
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-[#5B6780]">Date</span>
                  <input
                    type="date"
                    value={card.startDate}
                    onChange={(e) =>
                      updateMessageCard(msg.id, (c) =>
                        c.type === 'leave_confirmation'
                          ? { ...c, startDate: e.target.value, endDate: e.target.value }
                          : c
                      )
                    }
                    className="mt-1 w-full rounded border border-[#8A94A6] px-2.5 py-1.5 text-[#1F1F1F]"
                  />
                </label>
              </div>
              <label className="block">
                <span className="font-semibold text-[#5B6780]">Reason</span>
                <input
                  type="text"
                  value={card.reason}
                  onChange={(e) =>
                    updateMessageCard(msg.id, (c) =>
                      c.type === 'leave_confirmation' ? { ...c, reason: e.target.value } : c
                    )
                  }
                  className="mt-1 w-full rounded border border-[#8A94A6] px-2.5 py-1.5 text-[#1F1F1F]"
                />
              </label>
              <button
                type="button"
                onClick={() => setEditingMsgId(null)}
                className="rounded bg-[#F5F7F8] px-3 py-1.5 font-semibold text-[#1F1F1F] hover:bg-[#E5E7EB]"
              >
                Save Edits
              </button>
            </div>
          ) : (
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-[#5B6780]">Leave Type</dt>
                <dd className="font-semibold text-[#1F1F1F]">{card.leaveType}</dd>
              </div>
              <div>
                <dt className="text-[#5B6780]">Selected Date</dt>
                <dd className="font-semibold text-[#1F1F1F]">
                  {card.startDate === card.endDate ? card.startDate : `${card.startDate} → ${card.endDate}`}
                </dd>
              </div>
              <div>
                <dt className="text-[#5B6780]">Duration</dt>
                <dd className="font-semibold text-[#1F1F1F]">{card.days} working day(s)</dd>
              </div>
              <div>
                <dt className="text-[#5B6780]">Reporting Manager</dt>
                <dd className="font-semibold text-[#1F1F1F]">{card.managerName}</dd>
              </div>
              <div>
                <dt className="text-[#5B6780]">Available Balance</dt>
                <dd className="font-semibold text-[#1F1F1F]">{card.availableBalance} days</dd>
              </div>
              <div>
                <dt className="text-[#5B6780]">Remaining After</dt>
                <dd className="font-semibold text-[#0E811C]">{card.remainingBalance} days</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#5B6780]">Reason</dt>
                <dd className="font-semibold text-[#1F1F1F]">{card.reason}</dd>
              </div>
            </dl>
          )}

          {!isSubmitted ? (
            <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#E5E7EB] pt-3">
              <button
                type="button"
                onClick={() => setEditingMsgId(isEditing ? null : msg.id)}
                className="inline-flex items-center gap-1.5 rounded border border-[#249E5E] bg-white px-3 py-1.5 text-xs font-semibold text-[#249E5E] hover:bg-[#EFFAF3]"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = submitLeaveRequest({
                    leaveType: card.leaveType,
                    startDate: card.startDate,
                    endDate: card.endDate,
                    isHalfDay: card.isHalfDay,
                    reason: card.reason,
                    createdByAI: true,
                  });
                  if (res.ok && res.request) {
                    setEditingMsgId(null);
                    updateMessageCard(msg.id, (c) =>
                      c.type === 'leave_confirmation'
                        ? { ...c, status: 'submitted', requestId: res.request!.id }
                        : c
                    );
                  } else if (res.error) {
                    showToast('error', res.error);
                  }
                }}
                className="btn-xerago-primary inline-flex items-center gap-1.5 rounded px-4 py-1.5 text-xs font-semibold"
              >
                Confirm & Submit
              </button>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between border-t border-[#E5E7EB] pt-2.5 text-xs">
              <span className="text-[#5B6780]">Balance reserved & manager notified.</span>
              <button
                type="button"
                onClick={() => {
                  setActiveModule('requests');
                  onClose?.();
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#249E5E] hover:underline"
              >
                View in My Requests <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      );
    }

    if (msg.card.type === 'attendance_confirmation') {
      const card = msg.card;
      const isSubmitted = card.status === 'submitted';

      return (
        <div className="mt-3 rounded-lg border border-[#D1D7DC] bg-white p-4">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#249E5E]" />
              <span className="text-xs font-bold uppercase tracking-wide text-[#1F1F1F]">
                Attendance Regularisation
              </span>
            </div>
            {isSubmitted ? (
              <span className="rounded bg-[#EDF7ED] px-2 py-0.5 text-xs font-semibold text-[#0E811C]">
                Submitted ({card.requestId})
              </span>
            ) : (
              <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                Review Required
              </span>
            )}
          </div>

          {isEditing && !isSubmitted ? (
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className="font-semibold text-[#5B6780]">Clock-In</span>
                  <input
                    type="time"
                    value={card.requestedClockIn}
                    onChange={(e) =>
                      updateMessageCard(msg.id, (c) =>
                        c.type === 'attendance_confirmation' ? { ...c, requestedClockIn: e.target.value } : c
                      )
                    }
                    className="mt-1 w-full rounded border border-[#8A94A6] px-2.5 py-1.5"
                  />
                </label>
                <label>
                  <span className="font-semibold text-[#5B6780]">Clock-Out</span>
                  <input
                    type="time"
                    value={card.requestedClockOut}
                    onChange={(e) =>
                      updateMessageCard(msg.id, (c) =>
                        c.type === 'attendance_confirmation' ? { ...c, requestedClockOut: e.target.value } : c
                      )
                    }
                    className="mt-1 w-full rounded border border-[#8A94A6] px-2.5 py-1.5"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => setEditingMsgId(null)}
                className="rounded bg-[#F5F7F8] px-3 py-1.5 font-semibold text-[#1F1F1F]"
              >
                Save Edits
              </button>
            </div>
          ) : (
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-[#5B6780]">Date</dt>
                <dd className="font-semibold text-[#1F1F1F]">{card.date}</dd>
              </div>
              <div>
                <dt className="text-[#5B6780]">Approver</dt>
                <dd className="font-semibold text-[#1F1F1F]">{card.managerName}</dd>
              </div>
              <div>
                <dt className="text-[#5B6780]">Clock-In</dt>
                <dd className="font-semibold text-[#1F1F1F]">{card.requestedClockIn}</dd>
              </div>
              <div>
                <dt className="text-[#5B6780]">Clock-Out</dt>
                <dd className="font-semibold text-[#0E811C]">{card.requestedClockOut}</dd>
              </div>
            </dl>
          )}

          {!isSubmitted ? (
            <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#E5E7EB] pt-3">
              <button
                type="button"
                onClick={() => setEditingMsgId(isEditing ? null : msg.id)}
                className="rounded border border-[#249E5E] bg-white px-3 py-1.5 text-xs font-semibold text-[#249E5E] hover:bg-[#EFFAF3]"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = submitAttendanceCorrection({
                    date: card.date,
                    requestedClockIn: card.requestedClockIn,
                    requestedClockOut: card.requestedClockOut,
                    reason: card.reason,
                    createdByAI: true,
                  });
                  if (res.ok && res.request) {
                    setEditingMsgId(null);
                    updateMessageCard(msg.id, (c) =>
                      c.type === 'attendance_confirmation'
                        ? { ...c, status: 'submitted', requestId: res.request!.id }
                        : c
                    );
                  } else if (res.error) {
                    showToast('error', res.error);
                  }
                }}
                className="rounded bg-[#249E5E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1E8A51]"
              >
                Confirm & Submit
              </button>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between border-t border-[#E5E7EB] pt-2.5 text-xs">
              <span className="text-[#5B6780]">Sent to {card.managerName}.</span>
              <button
                type="button"
                onClick={() => {
                  setActiveModule('requests');
                  onClose?.();
                }}
                className="font-semibold text-[#249E5E] hover:underline"
              >
                Track Request →
              </button>
            </div>
          )}
        </div>
      );
    }

    if (msg.card.type === 'payroll_explanation') {
      const card = msg.card;
      const targetPayroll = state.payroll.find((p) => p.id === card.payrollId);
      return (
        <div className="mt-3 rounded-lg border border-[#D1D7DC] bg-white p-4">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
            <span className="text-xs font-bold uppercase tracking-wide text-[#1F1F1F]">
              Payslip Comparison
            </span>
            <span className="rounded bg-[#F5F7F8] px-2 py-0.5 text-xs font-bold text-[#1F1F1F]">
              {card.difference < 0 ? `-${formatINR(Math.abs(card.difference))}` : `+${formatINR(card.difference)}`}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 rounded bg-[#F5F7F8] p-3 text-xs">
            <div>
              <p className="text-[#5B6780]">{card.previousMonth}</p>
              <p className="mt-0.5 text-sm font-bold text-[#1F1F1F]">{formatINR(card.previousNet)}</p>
            </div>
            <div>
              <p className="text-[#5B6780]">{card.currentMonth}</p>
              <p className="mt-0.5 text-sm font-bold text-[#1F1F1F]">{formatINR(card.currentNet)}</p>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {card.reasons.map((r, idx) => (
              <div key={idx} className="rounded border border-[#E5E7EB] p-2.5 text-xs">
                <div className="flex justify-between font-semibold">
                  <span className="text-[#1F1F1F]">{r.label}</span>
                  <span className={r.delta < 0 ? 'text-[#B91C1C]' : 'text-[#0E811C]'}>
                    {r.delta < 0 ? `-${formatINR(Math.abs(r.delta))}` : `+${formatINR(r.delta)}`}
                  </span>
                </div>
                <p className="mt-1 text-[#5B6780]">{r.detail}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-[#E5E7EB] pt-3">
            {targetPayroll && (
              <button
                type="button"
                onClick={() => downloadPayslipPDF(currentUser, targetPayroll)}
                className="rounded border border-[#249E5E] bg-white px-3 py-1.5 text-xs font-semibold text-[#249E5E] hover:bg-[#EFFAF3]"
              >
                Download PDF
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveModule('payroll');
                onClose?.();
              }}
              className="rounded bg-[#249E5E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E8A51]"
            >
              Open Payroll
            </button>
          </div>
        </div>
      );
    }

    if (msg.card.type === 'policy_answer') {
      const card = msg.card;
      return (
        <div className="mt-3 rounded-lg border border-[#D1D7DC] bg-white p-4">
          <div className="flex items-start gap-2 border-b border-[#E5E7EB] pb-2.5">
            <FileText className="mt-0.5 h-4 w-4 text-[#249E5E]" />
            <div>
              <p className="text-xs font-bold text-[#1F1F1F]">{card.policyTitle}</p>
              <p className="text-[11px] text-[#5B6780]">
                {card.category} Policy • Updated {card.lastUpdated}
              </p>
            </div>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-[#1F1F1F]">{card.simplifiedAnswer}</p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[#5B6780]">
            {card.keyPoints.map((kp, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#249E5E]" />
                <span>{kp}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3">
            <button
              type="button"
              onClick={() => openPolicy(card.policyId)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#249E5E] hover:underline"
            >
              Read Full Policy Document <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            {card.canEscalate && (
              <button
                type="button"
                onClick={() => handleSend('Escalate to HR')}
                className="inline-flex items-center gap-1 rounded border border-[#D1D7DC] px-2.5 py-1 text-xs font-semibold text-[#1F1F1F] hover:bg-[#F5F7F8]"
              >
                <LifeBuoy className="h-3.5 w-3.5 text-[#5B6780]" /> Contact HR
              </button>
            )}
          </div>
        </div>
      );
    }

    if (msg.card.type === 'escalation_card') {
      const card = msg.card;
      const isSubmitted = card.status === 'submitted';
      return (
        <div className="mt-3 rounded-lg border border-[#D1D7DC] bg-white p-4">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
            <span className="text-xs font-bold text-[#1F1F1F]">Escalate to People Operations</span>
            {isSubmitted && (
              <span className="rounded bg-[#EDF7ED] px-2 py-0.5 text-xs font-semibold text-[#0E811C]">
                Ticket {card.ticketId}
              </span>
            )}
          </div>
          {!isSubmitted ? (
            <div className="mt-3 space-y-2 text-xs">
              <input
                type="text"
                value={card.topic}
                onChange={(e) =>
                  updateMessageCard(msg.id, (c) =>
                    c.type === 'escalation_card' ? { ...c, topic: e.target.value } : c
                  )
                }
                className="w-full rounded border border-[#8A94A6] px-2.5 py-1.5 font-semibold text-[#1F1F1F]"
              />
              <textarea
                rows={2}
                value={card.summary}
                onChange={(e) =>
                  updateMessageCard(msg.id, (c) =>
                    c.type === 'escalation_card' ? { ...c, summary: e.target.value } : c
                  )
                }
                className="w-full rounded border border-[#8A94A6] px-2.5 py-1.5 text-[#1F1F1F]"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const res = submitSupportOrWfhRequest({
                      type: 'HR Support',
                      title: card.topic,
                      summary: card.summary,
                      priority: 'High',
                      createdByAI: true,
                    });
                    if (res.ok && res.request) {
                      updateMessageCard(msg.id, (c) =>
                        c.type === 'escalation_card'
                          ? { ...c, status: 'submitted', ticketId: res.request!.id }
                          : c
                      );
                    }
                  }}
                  className="rounded bg-[#249E5E] px-4 py-1.5 font-semibold text-white hover:bg-[#1E8A51]"
                >
                  Submit to HR
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-2.5 text-xs text-[#5B6780]">
              Routed to Meera Krishnan (People Operations).
            </p>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div
      className={`flex h-full w-full bg-white ${
        mode === 'page' ? 'overflow-hidden' : 'flex-col'
      }`}
    >
      {mode === 'page' && (
        <aside
          className={`${
            showHistoryMobile ? 'fixed inset-y-0 left-0 z-40 w-72 shadow-xl' : 'hidden'
          } flex-col border-r border-[#DDE3EA] bg-[#F5F7FA] lg:static lg:flex lg:w-72 lg:shadow-none`}
        >
          <div className="flex items-center justify-between border-b border-[#D1D7DC] p-3.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5B6780]">
              History
            </span>
            <button
              type="button"
              onClick={createNewConversation}
              className="inline-flex items-center gap-1 rounded bg-[#249E5E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1E8A51]"
            >
              <Plus className="h-3.5 w-3.5" /> New
            </button>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {state.conversations.map((conv) => (
              <div
                key={conv.id}
                className={`group flex items-center justify-between rounded px-2.5 py-2 text-xs ${
                  conv.id === activeSession.id
                    ? 'bg-[#EFFAF3] font-semibold text-[#249E5E]'
                    : 'text-[#1F1F1F] hover:bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveConversationId(conv.id);
                    setShowHistoryMobile(false);
                  }}
                  className="flex-1 truncate text-left"
                >
                  {conv.title}
                </button>
                {state.conversations.length > 1 && (
                  <button
                    type="button"
                    aria-label="Delete conversation"
                    onClick={() => deleteConversation(conv.id)}
                    className="ml-1 opacity-0 text-[#5B6780] hover:text-[#B91C1C] group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="border-t border-[#D1D7DC] p-3 text-[11px] text-[#5B6780]">
            <div className="flex items-center gap-1.5 font-semibold text-[#1F1F1F]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0E811C]" /> Private & Audited
            </div>
            <p className="mt-1">Only your authorised HR records are read; confirmation is always required.</p>
          </div>
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-[#D1D7DC] bg-[#EFFAF3] px-4 py-3">
          <div className="flex items-center gap-2.5">
            {mode === 'page' && (
              <button
                type="button"
                onClick={() => setShowHistoryMobile(!showHistoryMobile)}
                className="rounded p-1.5 text-[#1F1F1F] hover:bg-white lg:hidden"
                aria-label="Toggle history"
              >
                <History className="h-4 w-4" />
              </button>
            )}
            <div className="flex h-8 w-8 items-center justify-center rounded bg-[#249E5E] text-white">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1F1F1F]">StaffSync Assistant</h2>
              <p className="text-[11px] text-[#5B6780]">
                {currentUser.name} ({currentUser.employeeCode})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {mode === 'drawer' && (
              <button
                type="button"
                onClick={createNewConversation}
                title="New conversation"
                className="rounded p-1.5 text-[#5B6780] hover:bg-white hover:text-[#1F1F1F]"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSend('Escalate to HR')}
              className="hidden items-center gap-1 rounded border border-[#D1D7DC] bg-white px-2.5 py-1 text-xs font-semibold text-[#1F1F1F] hover:bg-[#F5F7F8] sm:inline-flex"
            >
              Contact HR
            </button>
            {mode === 'drawer' && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Assistant"
                className="rounded p-1.5 text-[#5B6780] hover:bg-white hover:text-[#1F1F1F]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {state.settings.simulateAiOutage && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>Assistant service is currently unavailable. Manual HR forms remain fully operational.</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto bg-white px-4 py-6 sm:px-6">
          <div className={`space-y-5 ${mode === 'page' ? 'mx-auto max-w-3xl' : ''}`}>
          {activeSession?.messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[90%] sm:max-w-[84%]`}>
                <div
                  className={`rounded-lg px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#249E5E] text-white'
                      : msg.isError
                        ? 'border border-red-200 bg-red-50 text-[#B91C1C]'
                        : 'border border-[#E5E7EB] bg-[#F5F7F8] text-[#1F1F1F]'
                  }`}
                >
                  {msg.role === 'user' ? msg.content : renderFormattedText(msg.content)}
                  {msg.isError && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleSend('Retry request')}
                        className="inline-flex items-center gap-1 rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#B91C1C]"
                      >
                        <RefreshCw className="h-3 w-3" /> Retry
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveModule('leave');
                          onClose?.();
                        }}
                        className="rounded border border-[#D1D7DC] bg-white px-2.5 py-1 text-xs font-semibold text-[#1F1F1F]"
                      >
                        Use Leave Form
                      </button>
                    </div>
                  )}
                </div>

                {renderInteractiveCard(msg)}

                <div className="mt-1 px-1 text-[11px] text-[#5B6780]">
                  {msg.timestamp} {msg.aiGenerated ? '• Automated HR Assistant' : ''}
                </div>

                {msg.followUps && msg.followUps.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.followUps.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleSend(q)}
                        className="rounded border border-[#249E5E]/40 bg-white px-2.5 py-1 text-xs font-semibold text-[#249E5E] hover:bg-[#EFFAF3]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="inline-block rounded-lg border border-[#E5E7EB] bg-[#F5F7F8] px-4 py-2 text-xs text-[#5B6780]">
              Looking up your records...
            </div>
          )}
          <div ref={messagesEndRef} />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="border-t border-[#DDE3EA] bg-[#FAFBFD] px-4 py-4 sm:px-6"
        >
          <div className={`flex items-center gap-2 rounded-lg border border-[#B6C4D6] bg-white px-3.5 py-2 shadow-2xs focus-within:border-[#249E5E] ${mode === 'page' ? 'mx-auto max-w-3xl' : ''}`}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Type a question — e.g. "I need leave tomorrow"'
              aria-label="Message StaffSync Assistant"
              className="flex-1 bg-transparent text-sm text-[#1F1F1F] placeholder:text-[#5B6780] focus:outline-none"
            />
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label="Voice input"
              className={`rounded p-1.5 ${
                isListening ? 'bg-red-50 text-[#B91C1C]' : 'text-[#5B6780] hover:bg-[#F5F7F8]'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
              className="btn-xerago-primary rounded p-1.5"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
}
