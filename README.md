# Xerago StaffSync — AI-Powered HRMS

**Tagline:** *Your workplace. Simplified.*

Xerago StaffSync is a responsive, enterprise SaaS Human Resource Management System built with **React, TypeScript, Tailwind CSS, Lucide Icons, Recharts, and jsPDF**. It combines full manual HR self-service parity with **StaffSync AI**, a grounded, confirmation-gated conversational HR assistant.

## Key Capabilities

- **Employee Dashboard:** Live clock-in/clock-out timer with Office/WFH & break toggles, leave balances, attendance summary, latest payslip PDF download, announcements, holidays, and AI proactive insights.
- **StaffSync AI Assistant:** Accessible via both a dedicated page and a contextual side panel (full-screen on mobile). Supports interactive confirmation cards for leave requests and attendance corrections, authorised payroll variance explanations, cited HR policy answers, voice input, RBAC privacy guards, and human HR escalation.
- **Leave Management:** Live working-day calculation (excluding weekends & public holidays), half-day/full-day selection, overlap & medical-certificate policy validation, calendar, and history with cancellation.
- **Attendance Management:** Live timer, daily attendance log, missing-punch detection, and guided regularisation workflow.
- **Payroll & Payslips:** 6-month Recharts salary comparison chart, earnings/deductions & EPF/TDS breakdown, genuine downloadable **PDF payslips**, and payroll support queries.
- **Company Policies:** Searchable 8-category Knowledge Base with full document reader and PDF export.
- **My Requests:** Unified request centre with visual stage-by-stage approval timelines (`Submitted → Manager Review → HR Review → Approved`) and real-time notifications.
- **Manager & HR Admin Consoles:** Role-based access with a clearly labelled **Demo Role Switcher** (Employee: *Ananya Sharma*, Manager: *Vikram Nair*, HR Admin: *Meera Krishnan*) to test end-to-end approvals, policy publishing, AI analytics, and audit logs.
- **UX Case Study:** Complete research & product documentation in [`UX_CASE_STUDY.md`](./UX_CASE_STUDY.md).

## Running Locally

```bash
npm install
npm run dev
```

## Build for Production (Vercel Ready)

```bash
npm run build
```

## Optional Cloud Configuration

Demo mode persists state in `localStorage` with real-time cross-tab synchronization via `BroadcastChannel` and runs a grounded local HRMS AI engine out of the box. To connect external services in production, configure `.env`:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GEMINI_API_KEY=your_server_proxied_gemini_key
```
