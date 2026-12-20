import { useState, useMemo } from 'react';
import {
  Search,
  Mail,
  MessageCircle,
  Trash2,
  Save,
  ArrowLeft,
  Inbox,
  Check,
} from 'lucide-react';
import { ContactMessage, MessageStatus } from '../../types';
import { updateMessage, deleteMessage } from '../../services/portfolioService';
import { formatErrorMessage, LIMITS } from '../../lib/validation';
import {
  MESSAGE_STATUS_META,
  ConfirmDialog,
  FieldLabel,
  inputClass,
  textareaClass,
  primaryBtnClass,
  secondaryBtnClass,
  dangerBtnClass,
} from './AdminPrimitives';

interface AdminMessagesViewProps {
  messages: ContactMessage[];
  loading: boolean;
  ownerName: string;
  initialSelectedId?: string | null;
  onMessagesChange: (next: ContactMessage[]) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const FILTER_OPTIONS: { value: 'all' | MessageStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'in_review', label: 'In Review' },
  { value: 'replied', label: 'Replied' },
  { value: 'archived', label: 'Archived' },
];

function formatDate(date: Date | null | undefined): string {
  if (!date) return 'Just now';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export default function AdminMessagesView({
  messages,
  loading,
  ownerName,
  initialSelectedId,
  onMessagesChange,
  onNotify,
}: AdminMessagesViewProps) {
  const [filter, setFilter] = useState<'all' | MessageStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);
  const [draftStatus, setDraftStatus] = useState<MessageStatus>('new');
  const [draftNotes, setDraftNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((msg) => {
      const matchesStatus = filter === 'all' || msg.status === filter;
      const matchesSearch =
        !q ||
        msg.name.toLowerCase().includes(q) ||
        msg.email.toLowerCase().includes(q) ||
        msg.service.toLowerCase().includes(q) ||
        msg.message.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [messages, filter, search]);

  const selectedMessage = messages.find((m) => m.id === selectedId) ?? null;

  const handleSelect = (msg: ContactMessage) => {
    setSelectedId(msg.id);
    setDraftStatus(msg.status);
    setDraftNotes(msg.adminNotes);
  };

  const hasUnsavedChanges =
    selectedMessage !== null &&
    (draftStatus !== selectedMessage.status || draftNotes !== selectedMessage.adminNotes);

  const handleSave = async () => {
    if (!selectedMessage) return;
    setSaving(true);
    try {
      await updateMessage(selectedMessage.id, {
        status: draftStatus,
        adminNotes: draftNotes,
      });
      const updated = messages.map((m) =>
        m.id === selectedMessage.id
          ? { ...m, status: draftStatus, adminNotes: draftNotes, updatedAt: new Date() }
          : m
      );
      onMessagesChange(updated);
      onNotify('success', 'Message status and notes saved.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (status: MessageStatus) => {
    if (!selectedMessage) return;
    setDraftStatus(status);
    setSaving(true);
    try {
      await updateMessage(selectedMessage.id, {
        status,
        adminNotes: draftNotes,
      });
      const updated = messages.map((m) =>
        m.id === selectedMessage.id
          ? { ...m, status, adminNotes: draftNotes, updatedAt: new Date() }
          : m
      );
      onMessagesChange(updated);
      onNotify('success', `Marked as ${MESSAGE_STATUS_META[status].label}.`);
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedMessage) return;
    setDeleting(true);
    try {
      await deleteMessage(selectedMessage.id);
      const remaining = messages.filter((m) => m.id !== selectedMessage.id);
      onMessagesChange(remaining);
      setSelectedId(null);
      setConfirmDeleteOpen(false);
      onNotify('success', 'Inquiry deleted.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  const getCount = (status: 'all' | MessageStatus) =>
    status === 'all' ? messages.length : messages.filter((m) => m.status === status).length;

  const mailtoUrl = selectedMessage
    ? `mailto:${selectedMessage.email}?subject=${encodeURIComponent(
        `Re: ${selectedMessage.service} inquiry`
      )}&body=${encodeURIComponent(
        `Hi ${selectedMessage.name},\n\nThanks for reaching out about ${selectedMessage.service}. ` +
          `I reviewed your project details and would love to discuss next steps.\n\nBest,\n${ownerName}`
      )}`
    : '#';

  const whatsappReplyUrl = selectedMessage
    ? `https://wa.me/?text=${encodeURIComponent(
        `Hi ${selectedMessage.name}, this is ${ownerName} following up on your ${selectedMessage.service} inquiry.`
      )}`
    : '#';

  return (
    <div className="space-y-5">
      {/* Toolbar: Search + Segmented Status Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0F17] border border-slate-800 overflow-x-auto">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFilter(opt.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>{opt.label}</span>
                <span className={`font-mono tabular-nums text-[11px] ${active ? 'text-blue-100' : 'text-slate-500'}`}>
                  {getCount(opt.value)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sender, service, message..."
            className={`${inputClass} pl-9`}
          />
        </div>
      </div>

      {/* Split Pane Inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-slate-800 rounded-xl bg-[#0F1420] overflow-hidden min-h-[540px]">
        {/* Left List */}
        <div
          className={`lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col ${
            selectedMessage ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>{filtered.length} inquiries</span>
            <span className="font-mono tabular-nums">{getCount('new')} new</span>
          </div>

          <div className="flex-1 divide-y divide-slate-800/80 overflow-y-auto max-h-[600px]">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="px-4 py-4 space-y-2 animate-pulse">
                  <div className="h-3.5 w-1/3 bg-slate-800 rounded" />
                  <div className="h-3 w-2/3 bg-slate-800/70 rounded" />
                  <div className="h-2.5 w-1/2 bg-slate-800/50 rounded" />
                </div>
              ))
            ) : filtered.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <Inbox className="w-8 h-8 text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-300 mb-1">
                  {messages.length === 0 ? 'No client messages yet' : 'No matching inquiries'}
                </p>
                <p className="text-xs text-slate-500 mb-4">
                  {messages.length === 0
                    ? 'Submissions from your portfolio contact form will appear here automatically.'
                    : 'Try clearing your search term or switching status tabs.'}
                </p>
                {(search || filter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setFilter('all');
                    }}
                    className={secondaryBtnClass}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              filtered.map((msg) => {
                const isSelected = msg.id === selectedId;
                const meta = MESSAGE_STATUS_META[msg.status] || MESSAGE_STATUS_META.new;
                return (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => handleSelect(msg)}
                    className={`w-full text-left px-4 py-3.5 transition-colors ${
                      isSelected ? 'bg-[#162033]' : 'hover:bg-[#131B2A]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-medium text-white truncate">{msg.name}</span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                        {formatDate(msg.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs mb-1.5 min-w-0">
                      <span className={`font-medium shrink-0 ${meta.textClass}`}>{meta.label}</span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-slate-400 truncate">{msg.service}</span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {msg.message}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Detail Panel */}
        <div
          className={`lg:col-span-7 flex flex-col ${
            selectedMessage ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!selectedMessage ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-16">
              <Mail className="w-8 h-8 text-slate-600 mb-3" />
              <p className="text-sm font-medium text-slate-300 mb-1">Select a message</p>
              <p className="text-xs text-slate-500">
                Choose an inquiry from the left list to read details, update its status, add private notes, or reply.
              </p>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              {/* Detail Header */}
              <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="lg:hidden inline-flex items-center gap-1.5 text-xs text-[#3B82F6] mb-2"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to list</span>
                  </button>
                  <h3 className="text-lg font-semibold text-white truncate">{selectedMessage.name}</h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
                    <button
                      type="button"
                      onClick={() => handleCopyEmail(selectedMessage.email)}
                      className="text-[#38BDF8] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{selectedMessage.email}</span>
                      {copiedEmail && <Check className="w-3 h-3 text-emerald-400" />}
                    </button>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatDate(selectedMessage.createdAt)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className={dangerBtnClass}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              </div>

              {/* Detail Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {/* Project Metadata Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-slate-800/80 text-sm">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Requested Service</p>
                    <p className="text-slate-100 font-medium">{selectedMessage.service}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Estimated Budget</p>
                    <p className="text-slate-100 font-mono tabular-nums">{selectedMessage.budget}</p>
                  </div>
                </div>

                {/* Inquiry Text */}
                <div>
                  <p className="text-xs text-slate-500 mb-2">Project Brief</p>
                  <div className="p-4 rounded-lg bg-[#050505] border border-slate-800 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {selectedMessage.message}
                  </div>
                </div>

                {/* Quick Reply Actions */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={mailtoUrl}
                    className={primaryBtnClass}
                  >
                    <Mail className="w-4 h-4" />
                    <span>Reply via Email</span>
                  </a>
                  <a
                    href={whatsappReplyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={secondaryBtnClass}
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-400" />
                    <span>Follow up on WhatsApp</span>
                  </a>
                </div>

                {/* Status & Private Notes */}
                <div className="pt-5 border-t border-slate-800/80 space-y-4">
                  <div>
                    <FieldLabel>Status</FieldLabel>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['new', 'in_review', 'replied', 'archived'] as MessageStatus[]).map((st) => {
                        const meta = MESSAGE_STATUS_META[st];
                        const active = draftStatus === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            disabled={saving}
                            onClick={() => handleQuickStatus(st)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-[#162033] border-[#3B82F6] text-white'
                                : 'bg-[#050505] border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {meta.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <FieldLabel hint={`${draftNotes.length}/${LIMITS.message.adminNotes}`}>
                      Private Admin Notes
                    </FieldLabel>
                    <textarea
                      rows={4}
                      maxLength={LIMITS.message.adminNotes}
                      value={draftNotes}
                      onChange={(e) => setDraftNotes(e.target.value)}
                      placeholder="Add internal notes, quote estimates, deadlines, or call follow-ups (never shown publicly)..."
                      className={textareaClass}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      {hasUnsavedChanges ? 'You have unsaved changes' : 'All changes saved'}
                    </span>
                    <button
                      type="button"
                      disabled={saving || !hasUnsavedChanges}
                      onClick={handleSave}
                      className={primaryBtnClass}
                    >
                      <Save className="w-4 h-4" />
                      <span>{saving ? 'Saving...' : 'Save Notes'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete inquiry?"
        description={`This will permanently remove the message from ${selectedMessage?.name ?? 'this sender'} from your inbox.`}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
