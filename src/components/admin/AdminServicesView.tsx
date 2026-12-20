import { useState, FormEvent } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, X, Save } from 'lucide-react';
import { ServiceItem } from '../../types';
import { saveService, reorderServices, deleteService } from '../../services/portfolioService';
import { LIMITS, slugifyDocId, formatErrorMessage } from '../../lib/validation';
import {
  FieldLabel,
  StringListEditor,
  ConfirmDialog,
  inputClass,
  textareaClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './AdminPrimitives';

interface AdminServicesViewProps {
  services: ServiceItem[];
  onSaved: () => Promise<void>;
  onDeleted: (id: string) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

function createEmptyService(sortOrder: number): ServiceItem {
  return {
    id: '',
    title: '',
    tagline: '',
    description: '',
    deliverables: [],
    turnaround: '2 - 4 Days',
    tools: [],
    recommendedFor: '',
    badge: '',
    sortOrder,
  };
}

export default function AdminServicesView({
  services,
  onSaved,
  onDeleted,
  onNotify,
}: AdminServicesViewProps) {
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ServiceItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const id = isNew ? slugifyDocId(editing.title, 'service') : editing.id;
      await saveService({ ...editing, id });
      await onSaved();
      setEditing(null);
      onNotify('success', isNew ? 'Service created.' : 'Service updated.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleting(true);
    try {
      await deleteService(target.id);
      onDeleted(target.id);
      setDeleteTarget(null);
      onNotify('success', `"${target.title}" deleted permanently.`);
      await onSaved();
    } catch (err) {
      onNotify('error', `Failed to delete service: ${formatErrorMessage(err)}`);
    } finally {
      setDeleting(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= services.length) return;
    const nextOrder = [...services];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);
    try {
      await reorderServices(nextOrder);
      await onSaved();
      onNotify('success', 'Service order updated.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-slate-400">
          {services.length} active offerings · synced with the contact form dropdown
        </p>
        <button
          type="button"
          onClick={() => {
            setEditing(createEmptyService(services.length));
            setIsNew(true);
          }}
          className={primaryBtnClass}
        >
          <Plus className="w-4 h-4" />
          <span>Add Service</span>
        </button>
      </div>

      <div className="rounded-xl bg-[#0F1420] border border-slate-800 divide-y divide-slate-800/80">
        {services.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-slate-400">
            No services added yet.
          </div>
        ) : (
          services.map((service, idx) => (
            <div
              key={service.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#131B2A] transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-white truncate">{service.title}</p>
                  {service.badge && (
                    <span className="text-xs text-[#38BDF8] shrink-0">· {service.badge}</span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1 truncate">
                  {service.turnaround || 'Flexible turnaround'}
                  <span aria-hidden="true"> · </span>
                  {service.deliverables.length} deliverables
                  <span aria-hidden="true"> · </span>
                  {service.tools.length} tools
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx <= 0}
                  onClick={() => handleMove(idx, -1)}
                  aria-label="Move up"
                  className="p-1.5 rounded text-slate-400 hover:text-white disabled:opacity-30"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx >= services.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  aria-label="Move down"
                  className="p-1.5 rounded text-slate-400 hover:text-white disabled:opacity-30"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing({
                      ...service,
                      deliverables: [...service.deliverables],
                      tools: [...service.tools],
                    });
                    setIsNew(false);
                  }}
                  aria-label={`Edit ${service.title}`}
                  className="p-1.5 rounded text-slate-300 hover:text-[#3B82F6]"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(service)}
                  aria-label={`Delete ${service.title}`}
                  className="p-1.5 rounded text-slate-400 hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-[120] flex justify-end bg-black/70">
          <div className="w-full max-w-xl h-full bg-[#0B0F17] border-l border-slate-800 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                {isNew ? 'Add Service' : 'Edit Service'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div>
                <FieldLabel hint={`${editing.title.length}/${LIMITS.service.title}`}>Title</FieldLabel>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.service.title}
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <FieldLabel>Tagline</FieldLabel>
                <input
                  type="text"
                  maxLength={LIMITS.service.tagline}
                  value={editing.tagline}
                  onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <FieldLabel hint={`${editing.description.length}/${LIMITS.service.description}`}>
                  Description
                </FieldLabel>
                <textarea
                  rows={4}
                  required
                  maxLength={LIMITS.service.description}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className={textareaClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel>Turnaround</FieldLabel>
                  <input
                    type="text"
                    maxLength={LIMITS.service.turnaround}
                    value={editing.turnaround}
                    onChange={(e) => setEditing({ ...editing, turnaround: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel>Highlight Label (optional)</FieldLabel>
                  <input
                    type="text"
                    maxLength={LIMITS.service.badge}
                    value={editing.badge || ''}
                    onChange={(e) => setEditing({ ...editing, badge: e.target.value })}
                    placeholder="e.g. Most Popular"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <FieldLabel>Recommended For</FieldLabel>
                <input
                  type="text"
                  maxLength={LIMITS.service.recommendedFor}
                  value={editing.recommendedFor}
                  onChange={(e) => setEditing({ ...editing, recommendedFor: e.target.value })}
                  className={inputClass}
                />
              </div>

              <StringListEditor
                label="Deliverables"
                items={editing.deliverables}
                maxItems={LIMITS.service.maxDeliverables}
                placeholder="Add deliverable..."
                onChange={(deliverables) => setEditing({ ...editing, deliverables })}
              />

              <StringListEditor
                label="Tools"
                items={editing.tools}
                maxItems={LIMITS.service.maxTools}
                placeholder="Add tool..."
                onChange={(tools) => setEditing({ ...editing, tools })}
              />

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2.5 sticky bottom-0 bg-[#0B0F17] py-4">
                <button type="button" onClick={() => setEditing(null)} className={secondaryBtnClass}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={primaryBtnClass}>
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Service'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete service?"
        description={`This will remove "${deleteTarget?.title ?? ''}" from your services and contact dropdown.`}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
