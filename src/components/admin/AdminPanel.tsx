import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Inbox,
  UserCircle2,
  FolderKanban,
  Briefcase,
  Sparkles,
  MessageSquareQuote,
  RefreshCw,
  ExternalLink,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  CloudUpload,
  Lock,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { fetchMessages, syncDefaultsToCloud } from '../../services/portfolioService';
import { formatErrorMessage } from '../../lib/validation';
import { ContactMessage } from '../../types';
import { ADMIN_EMAIL } from '../../lib/firebase';
import firebaseConfig from '../../../firebase-applet-config.json';
import AdminMessagesView from './AdminMessagesView';
import AdminProfileView from './AdminProfileView';
import AdminProjectsView from './AdminProjectsView';
import AdminServicesView from './AdminServicesView';
import AdminSkillsView from './AdminSkillsView';
import AdminTestimonialsFaqsView from './AdminTestimonialsFaqsView';
import {
  ToastNotice,
  MESSAGE_STATUS_META,
  primaryBtnClass,
  secondaryBtnClass,
} from './AdminPrimitives';

type AdminTab =
  | 'overview'
  | 'messages'
  | 'profile'
  | 'projects'
  | 'services'
  | 'skills'
  | 'reviews';

interface AdminPanelProps {
  onExit: () => void;
}

const TAB_TITLES: Record<AdminTab, string> = {
  overview: 'Overview',
  messages: 'Messages Inbox',
  profile: 'Profile & Media',
  projects: 'Portfolio Projects',
  services: 'Services',
  skills: 'Skills & Arsenal',
  reviews: 'Testimonials & FAQs',
};

export default function AdminPanel({ onExit }: AdminPanelProps) {
  const {
    profile,
    projects,
    services,
    skills,
    testimonials,
    faqs,
    hasCloudData,
    loadingContent,
    refreshContent,
    removeProjectLocal,
    removeServiceLocal,
    removeSkillLocal,
    removeTestimonialLocal,
    removeFaqLocal,
    user,
    authReady,
    isAdmin,
    signInAdmin,
    signOutAdmin,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [selectedInboxId, setSelectedInboxId] = useState<string | null>(null);
  const [syncingDefaults, setSyncingDefaults] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const loadInbox = useCallback(async () => {
    if (!authReady || !isAdmin) return;
    setLoadingMessages(true);
    try {
      const list = await fetchMessages();
      setMessages(list);
    } catch (err) {
      notify('error', formatErrorMessage(err));
    } finally {
      setLoadingMessages(false);
    }
  }, [authReady, isAdmin, notify]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadInbox();
    }
  }, [authReady, isAdmin, loadInbox]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setUnauthorizedDomain(null);
    setCopiedDomain(false);
    try {
      await signInAdmin();
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('auth/unauthorized-domain') && typeof window !== 'undefined') {
        setUnauthorizedDomain(window.location.hostname);
      }
      notify('error', formatErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleCopyDomain = async () => {
    if (!unauthorizedDomain) return;
    try {
      await navigator.clipboard.writeText(unauthorizedDomain);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      notify('error', 'Could not copy automatically. Please copy the domain text manually.');
    }
  };

  const handleRefreshAll = async () => {
    await Promise.all([refreshContent(), loadInbox()]);
    notify('success', 'Synced latest content and messages from cloud.');
  };

  const missingCloudSections = [
    !hasCloudData.profile && 'Profile',
    !hasCloudData.services && 'Services',
    !hasCloudData.skills && 'Skills',
    !hasCloudData.testimonials && 'Testimonials',
    !hasCloudData.faqs && 'FAQs',
  ].filter(Boolean) as string[];

  const handleSyncDefaults = async () => {
    setSyncingDefaults(true);
    try {
      await syncDefaultsToCloud(hasCloudData);
      await refreshContent();
      notify('success', 'Current portfolio content synced to Firestore.');
    } catch (err) {
      notify('error', formatErrorMessage(err));
    } finally {
      setSyncingDefaults(false);
    }
  };

  const unreadCount = messages.filter((m) => m.status === 'new').length;

  // Loading auth state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#050505] text-slate-300 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm">
          <RefreshCw className="w-4 h-4 animate-spin text-[#3B82F6]" />
          <span>Checking authentication...</span>
        </div>
      </div>
    );
  }

  // Signed-out Gate
  if (!user) {
    return (
      <div className="min-h-screen bg-[#050505] text-[#F8FAFC] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl bg-[#0F1420] border border-slate-800 p-8">
          <div className="w-11 h-11 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[#3B82F6] flex items-center justify-center mb-5">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-white mb-2">Admin Studio</h1>
          <p className="text-sm text-slate-400 leading-relaxed mb-6">
            Sign in with your verified Google account to edit portfolio content and manage client inquiries.
          </p>
          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className={`${primaryBtnClass} w-full py-2.5`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}</span>
          </button>

          {unauthorizedDomain && (
            <div className="mt-4 rounded-xl bg-amber-950/30 border border-amber-500/35 p-4 text-left space-y-3">
              <div className="flex items-start gap-2 text-xs text-amber-200">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-semibold text-amber-100">Domain not authorized for Google Sign-In</p>
                  <p className="text-amber-200/80 mt-1 leading-relaxed">
                    Add this domain under Firebase Console → Authentication → Settings → Authorized domains, then click Sign in again.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-[#050505] border border-slate-800 px-3 py-2">
                <code className="text-[11px] font-mono text-slate-200 truncate flex-1">
                  {unauthorizedDomain}
                </code>
                <button
                  type="button"
                  onClick={handleCopyDomain}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3B82F6] hover:text-blue-300 shrink-0"
                >
                  {copiedDomain ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedDomain ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <a
                href={`https://console.firebase.google.com/project/${encodeURIComponent(firebaseConfig.projectId)}/authentication/settings`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:underline"
              >
                <span>Open Firebase Auth Settings</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={onExit}
            className={`${secondaryBtnClass} w-full mt-3 py-2.5`}
          >
            <ExternalLink className="w-4 h-4" />
            <span>Back to Portfolio</span>
          </button>
          <ToastNotice notice={notice} onDismiss={() => setNotice(null)} />
        </div>
      </div>
    );
  }

  // Signed in, but not authorized admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#050505] text-[#F8FAFC] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl bg-[#0F1420] border border-slate-800 p-8">
          <h1 className="font-heading text-2xl font-bold text-white mb-2">Access Restricted</h1>
          <p className="text-sm text-slate-400 leading-relaxed mb-4">
            You are signed in as <span className="text-white font-medium">{user.email}</span>, which does not have admin access for this portfolio.
          </p>
          <p className="text-xs text-slate-500 mb-6">
            Please sign in with the verified owner account ({ADMIN_EMAIL}).
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={async () => {
                await signOutAdmin();
                await handleSignIn();
              }}
              className={`${primaryBtnClass} w-full py-2.5`}
            >
              Switch Google Account
            </button>
            <button
              type="button"
              onClick={async () => {
                await signOutAdmin();
                onExit();
              }}
              className={`${secondaryBtnClass} w-full py-2.5`}
            >
              Sign Out & Return
            </button>
          </div>
          <ToastNotice notice={notice} onDismiss={() => setNotice(null)} />
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'messages', label: 'Messages', icon: Inbox, count: unreadCount > 0 ? unreadCount : undefined },
    { id: 'profile', label: 'Profile & Media', icon: UserCircle2 },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'services', label: 'Services', icon: Briefcase },
    { id: 'skills', label: 'Skills', icon: Sparkles },
    { id: 'reviews', label: 'Reviews & FAQs', icon: MessageSquareQuote },
  ];

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileSidebarOpen(false);
    if (tab !== 'messages') {
      setSelectedInboxId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#F8FAFC] flex font-body">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar (248px) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[248px] shrink-0 bg-[#0B0F17] border-r border-slate-800 flex flex-col transition-transform duration-200 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-slate-800 flex items-center justify-between">
          <div className="min-w-0">
            <span className="font-heading font-bold text-base text-white block truncate">
              {profile.name}
            </span>
            <span className="text-[11px] text-slate-500 block">Portfolio Admin</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#162033] text-white'
                    : 'text-slate-400 hover:text-white hover:bg-[#111827]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#3B82F6]' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span className="font-mono tabular-nums text-xs text-[#38BDF8] shrink-0">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="text-xs min-w-0">
            <p className="text-slate-300 font-medium truncate">{user.displayName || 'Admin'}</p>
            <p className="text-slate-500 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await signOutAdmin();
              onExit();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-800 hover:bg-slate-800/70 text-xs font-medium text-slate-300 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Breadcrumb + at most 2 actions) */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-[#050505]/95 backdrop-blur border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">Admin</span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-semibold text-white truncate">{TAB_TITLES[activeTab]}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRefreshAll}
              className={secondaryBtnClass}
            >
              <RefreshCw className={`w-4 h-4 ${loadingMessages ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button type="button" onClick={onExit} className={primaryBtnClass}>
              <ExternalLink className="w-4 h-4" />
              <span>View Live Site</span>
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Explicit Cloud Sync Callout (only shown if any section isn't saved to cloud yet) */}
              {!loadingContent && missingCloudSections.length > 0 && (
                <div className="rounded-xl bg-[#0F1420] border border-[#3B82F6]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Initialize Cloud Content</h2>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Not yet stored in Firestore: {missingCloudSections.join(', ')}. Sync your existing portfolio content once so every edit publishes cleanly.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={syncingDefaults}
                    onClick={handleSyncDefaults}
                    className={primaryBtnClass}
                  >
                    <CloudUpload className="w-4 h-4" />
                    <span>{syncingDefaults ? 'Syncing...' : 'Sync Content to Cloud'}</span>
                  </button>
                </div>
              )}

              {/* Summary Metrics Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Unread Messages', value: unreadCount, action: () => selectTab('messages') },
                  { label: 'Portfolio Projects', value: projects.length, action: () => selectTab('projects') },
                  { label: 'Active Services', value: services.length, action: () => selectTab('services') },
                  { label: 'Reviews & FAQs', value: testimonials.length + faqs.length, action: () => selectTab('reviews') },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={stat.action}
                    className="text-left rounded-xl bg-[#0F1420] border border-slate-800 hover:border-slate-700 p-5 transition-colors"
                  >
                    <p className="text-xs text-slate-400 mb-2">{stat.label}</p>
                    <p className="font-mono tabular-nums text-3xl font-bold text-white">
                      {stat.value}
                    </p>
                  </button>
                ))}
              </div>

              {/* Recent Inquiries */}
              <section className="rounded-xl bg-[#0F1420] border border-slate-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-white">Recent Inquiries</h2>
                  <button
                    type="button"
                    onClick={() => selectTab('messages')}
                    className="text-xs font-medium text-[#3B82F6] hover:underline whitespace-nowrap"
                  >
                    Open Inbox
                  </button>
                </div>

                {loadingMessages ? (
                  <div className="p-5 space-y-3 animate-pulse">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-4 w-2/3 bg-slate-800 rounded" />
                    ))}
                  </div>
                ) : messages.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-slate-400">
                    No messages yet. Inquiries submitted through the portfolio contact form will appear here.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/80">
                    {messages.slice(0, 5).map((msg) => {
                      const meta = MESSAGE_STATUS_META[msg.status] || MESSAGE_STATUS_META.new;
                      return (
                        <button
                          key={msg.id}
                          type="button"
                          onClick={() => {
                            setSelectedInboxId(msg.id);
                            setActiveTab('messages');
                          }}
                          className="w-full text-left px-5 py-3.5 hover:bg-[#131B2A] transition-colors flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-sm">
                              <span className="font-medium text-white truncate">{msg.name}</span>
                              <span className={`text-xs shrink-0 ${meta.textClass}`}>· {meta.label}</span>
                            </div>
                            <p className="text-xs text-slate-400 truncate mt-0.5">
                              {msg.service} · {msg.budget}
                            </p>
                          </div>
                          <span className="text-xs text-[#3B82F6] shrink-0">View</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Quick Edit Links */}
              <section className="rounded-xl bg-[#0F1420] border border-slate-800 p-5">
                <h2 className="text-sm font-semibold text-white mb-4">Quick Edit Sections</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Profile & Portrait', desc: 'Name, bio, stats, contacts', tab: 'profile' as AdminTab },
                    { label: 'Portfolio Projects', desc: 'Reels, videos, posters, web', tab: 'projects' as AdminTab },
                    { label: 'Services & Offerings', desc: 'Deliverables & turnaround', tab: 'services' as AdminTab },
                    { label: 'Skills & Reviews', desc: 'Arsenal, quotes, FAQs', tab: 'skills' as AdminTab },
                  ].map((card) => (
                    <button
                      key={card.label}
                      type="button"
                      onClick={() => selectTab(card.tab)}
                      className="text-left p-4 rounded-lg bg-[#050505] border border-slate-800 hover:border-[#3B82F6]/50 transition-colors"
                    >
                      <p className="text-sm font-medium text-white">{card.label}</p>
                      <p className="text-xs text-slate-500 mt-1">{card.desc}</p>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'messages' && (
            <AdminMessagesView
              messages={messages}
              loading={loadingMessages}
              ownerName={profile.name}
              initialSelectedId={selectedInboxId}
              onMessagesChange={setMessages}
              onNotify={notify}
            />
          )}

          {activeTab === 'profile' && (
            <AdminProfileView
              profile={profile}
              onSaved={refreshContent}
              onNotify={notify}
            />
          )}

          {activeTab === 'projects' && (
            <AdminProjectsView
              projects={projects}
              onSaved={refreshContent}
              onDeleted={removeProjectLocal}
              onNotify={notify}
            />
          )}

          {activeTab === 'services' && (
            <AdminServicesView
              services={services}
              onSaved={refreshContent}
              onDeleted={removeServiceLocal}
              onNotify={notify}
            />
          )}

          {activeTab === 'skills' && (
            <AdminSkillsView
              skills={skills}
              onSaved={refreshContent}
              onDeleted={removeSkillLocal}
              onNotify={notify}
            />
          )}

          {activeTab === 'reviews' && (
            <AdminTestimonialsFaqsView
              testimonials={testimonials}
              faqs={faqs}
              onSaved={refreshContent}
              onTestimonialDeleted={removeTestimonialLocal}
              onFaqDeleted={removeFaqLocal}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <ToastNotice notice={notice} onDismiss={() => setNotice(null)} />
    </div>
  );
}
