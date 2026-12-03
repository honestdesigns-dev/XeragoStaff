import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  CreditCard,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Settings,
  Shield,
  User,
  Users,
  X,
} from 'lucide-react';
import { useHRMS } from '../../context/HRMSContext';
import { AppModule } from '../../types/hrms';
import { StaffSyncAI } from '../ai/StaffSyncAI';
import xeragoLogo from '../../assets/Xerago_logo.svg';

interface NavItem {
  id: AppModule;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    currentUser,
    activeModule,
    setActiveModule,
    aiDrawerOpen,
    setAiDrawerOpen,
    openAiWithPrompt,
    openPolicy,
    switchDemoUser,
    logout,
    markNotificationRead,
    markAllNotificationsRead,
    toast,
  } = useHRMS();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  const myNotifications = useMemo(
    () => state.notifications.filter((n) => n.userId === currentUser.id),
    [state.notifications, currentUser.id]
  );
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  const pendingMyRequests = state.requests.filter(
    (r) => r.employeeId === currentUser.id && r.status === 'Pending'
  ).length;

  const pendingTeamApprovals = state.requests.filter(
    (r) => r.approverId === currentUser.id && r.status === 'Pending'
  ).length;

  const pendingHrTickets = state.requests.filter(
    (r) => r.requiresHrReview && r.status === 'Pending'
  ).length;

  const primaryNav: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'ai-assistant', label: 'HR Assistant', icon: MessageSquare },
    { id: 'leave', label: 'Leave Management', icon: Calendar },
    { id: 'attendance', label: 'Attendance', icon: Clock },
    { id: 'payroll', label: 'Payroll', icon: CreditCard },
    { id: 'policies', label: 'Company Policies', icon: BookOpen },
    { id: 'requests', label: 'My Requests', icon: ClipboardList, badge: pendingMyRequests || undefined },
  ];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const modules = primaryNav.filter((item) =>
      !q ? true : item.label.toLowerCase().includes(q)
    );
    const policies = state.policies
      .filter((p) =>
        !q
          ? false
          : p.title.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.keywords.some((k) => k.toLowerCase().includes(q))
      )
      .slice(0, 4);
    const requests = state.requests
      .filter(
        (r) =>
          r.employeeId === currentUser.id &&
          q &&
          (r.id.toLowerCase().includes(q) ||
            r.title.toLowerCase().includes(q) ||
            r.type.toLowerCase().includes(q))
      )
      .slice(0, 3);
    return { modules: modules.slice(0, 6), policies, requests };
  }, [searchQuery, state.policies, state.requests, currentUser.id]);

  const navigate = (mod: AppModule) => {
    setActiveModule(mod);
    setMobileNavOpen(false);
    if (mod === 'ai-assistant') setAiDrawerOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#1F1F1F]">
      {/* Top Global Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#DDE3EA] bg-white px-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth >= 1024) {
                setSidebarCollapsed((prev) => !prev);
              } else {
                setMobileNavOpen((prev) => !prev);
              }
            }}
            aria-label="Toggle navigation menu"
            title="Toggle navigation menu"
            className="rounded-md p-2 text-[#1F1F1F] hover:bg-[#F2F5F9]"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Official Xerago Asset Logo */}
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="flex shrink-0 items-center text-left"
          >
            <img
              src={xeragoLogo}
              alt="Xerago"
              className="h-9 w-auto object-contain sm:h-[38px]"
            />
          </button>

          {/* Clean Modern Integrated Search Bar */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="ml-2 flex w-48 items-center justify-between gap-2 rounded-md border border-[#DDE3EA] bg-[#F2F5F9] px-3 py-2 text-left text-sm text-[#5B6780] transition-colors hover:border-[#B6C4D6] hover:bg-[#EBF0F6] sm:w-80 lg:w-[400px]"
          >
            <span className="flex items-center gap-2.5 truncate">
              <Search className="h-4 w-4 shrink-0 text-[#5B6780]" />
              <span className="truncate text-[13px] font-medium text-[#5B6780]">
                Search policies, requests, payslips...
              </span>
            </span>
            <kbd className="hidden shrink-0 rounded border border-[#D1D9E4] bg-white px-1.5 py-0.5 font-sans text-[11px] font-semibold text-[#5B6780] sm:inline">
              Ctrl K
            </kbd>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Assistant Button */}
          <button
            type="button"
            onClick={() => {
              if (activeModule === 'ai-assistant') return;
              setAiDrawerOpen(!aiDrawerOpen);
            }}
            className="btn-xerago-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Assistant</span>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen(!notifOpen);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              className="relative rounded p-2 text-[#1F1F1F] hover:bg-[#F5F7F8]"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#B91C1C] text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-lg border border-[#D1D7DC] bg-white shadow-lg sm:w-96">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
                  <span className="text-sm font-semibold text-[#1F1F1F]">
                    Notifications ({unreadCount})
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-semibold text-[#249E5E] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 divide-y divide-[#E5E7EB] overflow-y-auto">
                  {myNotifications.length === 0 ? (
                    <p className="p-6 text-center text-sm text-[#5B6780]">No new notifications.</p>
                  ) : (
                    myNotifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.linkModule) navigate(n.linkModule);
                          setNotifOpen(false);
                        }}
                        className={`block w-full px-4 py-3 text-left transition-colors hover:bg-[#F5F7F8] ${
                          !n.read ? 'bg-[#EFFAF3]' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-[#1F1F1F]">{n.title}</p>
                          <span className="shrink-0 text-[11px] text-[#5B6780]">{n.timestamp}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#5B6780]">{n.message}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen(!profileOpen);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded p-1 pr-2 hover:bg-[#F5F7F8]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#249E5E] text-xs font-bold text-white">
                {currentUser.avatarInitials}
              </span>
              <span className="hidden text-left text-xs font-semibold text-[#1F1F1F] md:inline">
                {currentUser.name.split(' ')[0]}
              </span>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-lg border border-[#D1D7DC] bg-white p-2 shadow-lg">
                <div className="border-b border-[#E5E7EB] px-3 py-2">
                  <p className="text-sm font-semibold text-[#1F1F1F]">{currentUser.name}</p>
                  <p className="text-xs text-[#5B6780]">{currentUser.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#5B6780]">{currentUser.employeeCode} • {currentUser.department}</p>
                </div>
                <div className="pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setProfileOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded px-3 py-2 text-xs font-medium text-[#B91C1C] hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Body Layout: Sidebar + Main Canvas */}
      <div className="flex flex-1">
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Coursera-Style Clean Left Navigation Rail */}
        <aside
          aria-label="Primary Navigation"
          className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#DDE3EA] bg-white transition-all duration-200 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] ${
            sidebarCollapsed ? 'lg:w-[68px]' : 'lg:w-60'
          } ${mobileNavOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}`}
        >
          <div className="flex h-16 items-center justify-between border-b border-[#D1D7DC] px-4 lg:hidden">
            <img src={xeragoLogo} alt="Xerago" className="h-8 w-auto object-contain" />
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation menu"
              className="rounded p-1 text-[#5B6780] hover:bg-[#F5F7F8]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto py-3">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center justify-between border-l-4 px-4 py-2.5 text-sm transition-colors ${
                    active
                      ? 'border-[#249E5E] bg-[#EFFAF3] font-semibold text-[#249E5E]'
                      : 'border-transparent font-medium text-[#1F1F1F] hover:bg-[#F5F7F8]'
                  }`}
                >
                  <span className="flex items-center gap-3 overflow-hidden">
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#249E5E]' : 'text-[#5B6780]'}`} />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!sidebarCollapsed && item.badge ? (
                    <span className="rounded bg-[#E3F6EA] px-1.5 py-0.5 text-[11px] font-bold text-[#249E5E]">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}

          </nav>
        </aside>

        {/* Main Content Canvas: Full-bleed for HR Assistant chat, padded container for other modules */}
        <main
          className={
            activeModule === 'ai-assistant'
              ? 'min-w-0 flex-1 bg-white'
              : `min-w-0 flex-1 bg-[#F5F7FA] ${state.settings.compactDensity ? 'p-4' : 'p-5 sm:p-8'}`
          }
        >
          {activeModule === 'ai-assistant' ? (
            children
          ) : (
            <div className="mx-auto max-w-[1280px]">{children}</div>
          )}
        </main>
      </div>

      {/* Contextual Side Panel Assistant */}
      {aiDrawerOpen && activeModule !== 'ai-assistant' && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
            onClick={() => setAiDrawerOpen(false)}
          />
          <aside
            aria-label="StaffSync HR Assistant Panel"
            className="fixed inset-0 z-50 flex flex-col bg-white shadow-2xl lg:inset-y-0 lg:left-auto lg:right-0 lg:w-[420px] lg:border-l lg:border-[#D1D7DC]"
          >
            <StaffSyncAI mode="drawer" onClose={() => setAiDrawerOpen(false)} />
          </aside>
        </>
      )}

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-20"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-lg border border-[#D1D7DC] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#E5E7EB] px-4 py-3">
              <Search className="h-4 w-4 text-[#249E5E]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search policies, leave, payroll, requests..."
                className="flex-1 text-sm text-[#1F1F1F] placeholder:text-[#5B6780] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded p-1 text-[#5B6780] hover:bg-[#F5F7F8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 space-y-4 overflow-y-auto p-3">
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    openAiWithPrompt(searchQuery.trim());
                    setSearchOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded border border-[#249E5E]/30 bg-[#EFFAF3] px-3.5 py-2.5 text-left text-xs font-semibold text-[#249E5E] hover:bg-[#E3F6EA]"
                >
                  <span className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" /> Ask HR Assistant: “{searchQuery.trim()}”
                  </span>
                  <span>Ask →</span>
                </button>
              )}

              <div>
                <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5B6780]">
                  Sections
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {searchResults.modules.map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          navigate(m.id);
                          setSearchOpen(false);
                        }}
                        className="flex items-center gap-2 rounded px-2.5 py-2 text-xs font-medium text-[#1F1F1F] hover:bg-[#F5F7F8]"
                      >
                        <Icon className="h-3.5 w-3.5 text-[#5B6780]" />
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {searchResults.policies.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5B6780]">
                    Company Policies
                  </p>
                  {searchResults.policies.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        openPolicy(p.id);
                        setSearchOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-2 text-left text-xs hover:bg-[#F5F7F8]"
                    >
                      <span className="font-semibold text-[#1F1F1F]">{p.title}</span>
                      <span className="text-[11px] text-[#5B6780]">{p.category}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.requests.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5B6780]">
                    Requests
                  </p>
                  {searchResults.requests.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        navigate('requests');
                        setSearchOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-2 text-left text-xs hover:bg-[#F5F7F8]"
                    >
                      <span className="font-semibold text-[#1F1F1F]">
                        {r.id} • {r.title}
                      </span>
                      <span className="text-[11px] text-[#5B6780]">{r.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Clean Toast Banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 rounded border px-4 py-3 text-xs font-semibold shadow-md ${
            toast.type === 'success'
              ? 'border-[#0E811C]/30 bg-[#EDF7ED] text-[#0E811C]'
              : toast.type === 'error'
                ? 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#B91C1C]'
                : toast.type === 'warning'
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-[#249E5E]/30 bg-[#EFFAF3] text-[#249E5E]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};
