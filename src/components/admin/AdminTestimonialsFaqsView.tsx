import { useState, FormEvent } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, X, Save, Star } from 'lucide-react';
import { Testimonial, FaqItem } from '../../types';
import {
  saveTestimonial,
  deleteTestimonial,
  saveFaq,
  reorderFaqs,
  deleteFaq,
} from '../../services/portfolioService';
import { LIMITS, slugifyDocId, formatErrorMessage } from '../../lib/validation';
import {
  FieldLabel,
  ImagePreviewInput,
  ConfirmDialog,
  inputClass,
  textareaClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './AdminPrimitives';

interface AdminTestimonialsFaqsViewProps {
  testimonials: Testimonial[];
  faqs: FaqItem[];
  onSaved: () => Promise<void>;
  onTestimonialDeleted: (id: string) => void;
  onFaqDeleted: (id: string) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export default function AdminTestimonialsFaqsView({
  testimonials,
  faqs,
  onSaved,
  onTestimonialDeleted,
  onFaqDeleted,
  onNotify,
}: AdminTestimonialsFaqsViewProps) {
  const [tab, setTab] = useState<'testimonials' | 'faqs'>('testimonials');

  const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
  const [isNewTestimonial, setIsNewTestimonial] = useState(false);
  const [deleteTestimonialTarget, setDeleteTestimonialTarget] = useState<Testimonial | null>(null);

  const [editingFaq, setEditingFaq] = useState<FaqItem | null>(null);
  const [isNewFaq, setIsNewFaq] = useState(false);
  const [deleteFaqTarget, setDeleteFaqTarget] = useState<FaqItem | null>(null);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSaveTestimonial = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial) return;
    setSaving(true);
    try {
      const id = isNewTestimonial
        ? slugifyDocId(editingTestimonial.name, 'review')
        : editingTestimonial.id;
      await saveTestimonial({ ...editingTestimonial, id });
      await onSaved();
      setEditingTestimonial(null);
      onNotify('success', isNewTestimonial ? 'Testimonial added.' : 'Testimonial updated.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTestimonial = async () => {
    if (!deleteTestimonialTarget) return;
    const target = deleteTestimonialTarget;
    setDeleting(true);
    try {
      await deleteTestimonial(target.id);
      onTestimonialDeleted(target.id);
      setDeleteTestimonialTarget(null);
      onNotify('success', 'Testimonial deleted permanently.');
      await onSaved();
    } catch (err) {
      onNotify('error', `Failed to delete testimonial: ${formatErrorMessage(err)}`);
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveFaq = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingFaq) return;
    setSaving(true);
    try {
      const id = isNewFaq ? slugifyDocId(editingFaq.q, 'faq') : editingFaq.id;
      await saveFaq({ ...editingFaq, id });
      await onSaved();
      setEditingFaq(null);
      onNotify('success', isNewFaq ? 'FAQ added.' : 'FAQ updated.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFaq = async () => {
    if (!deleteFaqTarget) return;
    const target = deleteFaqTarget;
    setDeleting(true);
    try {
      await deleteFaq(target.id);
      onFaqDeleted(target.id);
      setDeleteFaqTarget(null);
      onNotify('success', 'FAQ deleted permanently.');
      await onSaved();
    } catch (err) {
      onNotify('error', `Failed to delete FAQ: ${formatErrorMessage(err)}`);
    } finally {
      setDeleting(false);
    }
  };

  const moveFaq = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= faqs.length) return;
    const nextOrder = [...faqs];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);
    try {
      await reorderFaqs(nextOrder);
      await onSaved();
      onNotify('success', 'FAQ order updated.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0F17] border border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setTab('testimonials')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === 'testimonials' ? 'bg-[#3B82F6] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Testimonials ({testimonials.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('faqs')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === 'faqs' ? 'bg-[#3B82F6] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            FAQs ({faqs.length})
          </button>
        </div>

        {tab === 'testimonials' ? (
          <button
            type="button"
            onClick={() => {
              setEditingTestimonial({
                id: '',
                name: '',
                role: '',
                company: '',
                avatar: '',
                quote: '',
                rating: 5,
                projectType: '',
                sortOrder: testimonials.length,
              });
              setIsNewTestimonial(true);
            }}
            className={primaryBtnClass}
          >
            <Plus className="w-4 h-4" />
            <span>Add Testimonial</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setEditingFaq({ id: '', q: '', a: '', sortOrder: faqs.length });
              setIsNewFaq(true);
            }}
            className={primaryBtnClass}
          >
            <Plus className="w-4 h-4" />
            <span>Add FAQ</span>
          </button>
        )}
      </div>

      {/* Testimonials List */}
      {tab === 'testimonials' && (
        <div className="rounded-xl bg-[#0F1420] border border-slate-800 divide-y divide-slate-800/80">
          {testimonials.length === 0 ? (
            <div className="py-12 px-4 text-center text-sm text-slate-400">
              No testimonials added yet.
            </div>
          ) : (
            testimonials.map((t) => (
              <div
                key={t.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#131B2A] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-white truncate">{t.name}</p>
                    <span className="text-xs text-slate-400 truncate">
                      · {t.role}, {t.company}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs text-amber-400 font-mono tabular-nums shrink-0">
                      <Star className="w-3 h-3 fill-current" />
                      {t.rating}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-1">"{t.quote}"</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTestimonial({ ...t });
                      setIsNewTestimonial(false);
                    }}
                    aria-label={`Edit ${t.name}`}
                    className="p-1.5 rounded text-slate-300 hover:text-[#3B82F6]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTestimonialTarget(t)}
                    aria-label={`Delete ${t.name}`}
                    className="p-1.5 rounded text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* FAQs List */}
      {tab === 'faqs' && (
        <div className="rounded-xl bg-[#0F1420] border border-slate-800 divide-y divide-slate-800/80">
          {faqs.length === 0 ? (
            <div className="py-12 px-4 text-center text-sm text-slate-400">No FAQs added yet.</div>
          ) : (
            faqs.map((faq, idx) => (
              <div
                key={faq.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#131B2A] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white">{faq.q}</p>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-1">{faq.a}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx <= 0}
                    onClick={() => moveFaq(idx, -1)}
                    aria-label="Move up"
                    className="p-1.5 rounded text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx >= faqs.length - 1}
                    onClick={() => moveFaq(idx, 1)}
                    aria-label="Move down"
                    className="p-1.5 rounded text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFaq({ ...faq });
                      setIsNewFaq(false);
                    }}
                    aria-label="Edit FAQ"
                    className="p-1.5 rounded text-slate-300 hover:text-[#3B82F6]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteFaqTarget(faq)}
                    aria-label="Delete FAQ"
                    className="p-1.5 rounded text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Testimonial Drawer */}
      {editingTestimonial && (
        <div className="fixed inset-0 z-[120] flex justify-end bg-black/70">
          <div className="w-full max-w-xl h-full bg-[#0B0F17] border-l border-slate-800 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                {isNewTestimonial ? 'Add Testimonial' : 'Edit Testimonial'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTestimonial(null)}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveTestimonial} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel>Client Name</FieldLabel>
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.testimonial.name}
                    value={editingTestimonial.name}
                    onChange={(e) =>
                      setEditingTestimonial({ ...editingTestimonial, name: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel>Role</FieldLabel>
                  <input
                    type="text"
                    maxLength={LIMITS.testimonial.role}
                    value={editingTestimonial.role}
                    onChange={(e) =>
                      setEditingTestimonial({ ...editingTestimonial, role: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel>Company</FieldLabel>
                  <input
                    type="text"
                    maxLength={LIMITS.testimonial.company}
                    value={editingTestimonial.company}
                    onChange={(e) =>
                      setEditingTestimonial({ ...editingTestimonial, company: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel>Project Type</FieldLabel>
                  <input
                    type="text"
                    maxLength={LIMITS.testimonial.projectType}
                    value={editingTestimonial.projectType}
                    onChange={(e) =>
                      setEditingTestimonial({ ...editingTestimonial, projectType: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <FieldLabel>Rating (1–5)</FieldLabel>
                <select
                  value={editingTestimonial.rating}
                  onChange={(e) =>
                    setEditingTestimonial({ ...editingTestimonial, rating: Number(e.target.value) })
                  }
                  className={`${inputClass} w-32 font-mono`}
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Stars
                    </option>
                  ))}
                </select>
              </div>

              <ImagePreviewInput
                label="Avatar Image URL"
                value={editingTestimonial.avatar}
                onChange={(avatar) => setEditingTestimonial({ ...editingTestimonial, avatar })}
                aspectClass="aspect-square"
                maxLength={LIMITS.testimonial.avatar}
              />

              <div>
                <FieldLabel hint={`${editingTestimonial.quote.length}/${LIMITS.testimonial.quote}`}>
                  Quote
                </FieldLabel>
                <textarea
                  rows={4}
                  required
                  maxLength={LIMITS.testimonial.quote}
                  value={editingTestimonial.quote}
                  onChange={(e) =>
                    setEditingTestimonial({ ...editingTestimonial, quote: e.target.value })
                  }
                  className={textareaClass}
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2.5 sticky bottom-0 bg-[#0B0F17] py-4">
                <button
                  type="button"
                  onClick={() => setEditingTestimonial(null)}
                  className={secondaryBtnClass}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={primaryBtnClass}>
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Testimonial'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FAQ Drawer */}
      {editingFaq && (
        <div className="fixed inset-0 z-[120] flex justify-end bg-black/70">
          <div className="w-full max-w-xl h-full bg-[#0B0F17] border-l border-slate-800 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                {isNewFaq ? 'Add FAQ' : 'Edit FAQ'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingFaq(null)}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveFaq} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div>
                <FieldLabel hint={`${editingFaq.q.length}/${LIMITS.faq.q}`}>Question</FieldLabel>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.faq.q}
                  value={editingFaq.q}
                  onChange={(e) => setEditingFaq({ ...editingFaq, q: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel hint={`${editingFaq.a.length}/${LIMITS.faq.a}`}>Answer</FieldLabel>
                <textarea
                  rows={6}
                  required
                  maxLength={LIMITS.faq.a}
                  value={editingFaq.a}
                  onChange={(e) => setEditingFaq({ ...editingFaq, a: e.target.value })}
                  className={textareaClass}
                />
              </div>
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingFaq(null)}
                  className={secondaryBtnClass}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={primaryBtnClass}>
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save FAQ'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTestimonialTarget)}
        title="Delete testimonial?"
        description={`This will remove the review from ${deleteTestimonialTarget?.name ?? ''}.`}
        busy={deleting}
        onConfirm={handleDeleteTestimonial}
        onCancel={() => setDeleteTestimonialTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteFaqTarget)}
        title="Delete FAQ?"
        description={`This will remove "${deleteFaqTarget?.q ?? ''}" from your FAQ section.`}
        busy={deleting}
        onConfirm={handleDeleteFaq}
        onCancel={() => setDeleteFaqTarget(null)}
      />
    </div>
  );
}
