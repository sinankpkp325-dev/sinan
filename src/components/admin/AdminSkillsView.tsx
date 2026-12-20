import { useState, FormEvent } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, X, Save } from 'lucide-react';
import { SkillItem } from '../../types';
import { saveSkill, reorderSkills, deleteSkill } from '../../services/portfolioService';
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

interface AdminSkillsViewProps {
  skills: SkillItem[];
  onSaved: () => Promise<void>;
  onDeleted: (id: string) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

function createEmptySkill(sortOrder: number): SkillItem {
  return {
    id: '',
    name: '',
    category: 'editing',
    level: 90,
    experience: '3+ Years',
    description: '',
    tools: [],
    highlights: [],
    badgeText: '',
    sortOrder,
  };
}

export default function AdminSkillsView({
  skills,
  onSaved,
  onDeleted,
  onNotify,
}: AdminSkillsViewProps) {
  const [editing, setEditing] = useState<SkillItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SkillItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const id = isNew ? slugifyDocId(editing.name, 'skill') : editing.id;
      await saveSkill({ ...editing, id });
      await onSaved();
      setEditing(null);
      onNotify('success', isNew ? 'Skill created.' : 'Skill updated.');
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
      await deleteSkill(target.id);
      onDeleted(target.id);
      setDeleteTarget(null);
      onNotify('success', `"${target.name}" deleted permanently.`);
      await onSaved();
    } catch (err) {
      onNotify('error', `Failed to delete skill: ${formatErrorMessage(err)}`);
    } finally {
      setDeleting(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= skills.length) return;
    const nextOrder = [...skills];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);
    try {
      await reorderSkills(nextOrder);
      await onSaved();
      onNotify('success', 'Skill order updated.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-slate-400">{skills.length} capabilities listed</p>
        <button
          type="button"
          onClick={() => {
            setEditing(createEmptySkill(skills.length));
            setIsNew(true);
          }}
          className={primaryBtnClass}
        >
          <Plus className="w-4 h-4" />
          <span>Add Skill</span>
        </button>
      </div>

      <div className="rounded-xl bg-[#0F1420] border border-slate-800 divide-y divide-slate-800/80">
        {skills.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-slate-400">No skills added yet.</div>
        ) : (
          skills.map((skill, idx) => (
            <div
              key={skill.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#131B2A] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{skill.name}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {skill.badgeText || skill.category}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">{skill.level}%</span>
                  <span aria-hidden="true"> · </span>
                  {skill.experience}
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
                  disabled={idx >= skills.length - 1}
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
                      ...skill,
                      tools: [...skill.tools],
                      highlights: [...skill.highlights],
                    });
                    setIsNew(false);
                  }}
                  aria-label={`Edit ${skill.name}`}
                  className="p-1.5 rounded text-slate-300 hover:text-[#3B82F6]"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(skill)}
                  aria-label={`Delete ${skill.name}`}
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
                {isNew ? 'Add Skill' : 'Edit Skill'}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel hint={`${editing.name.length}/${LIMITS.skill.name}`}>Name</FieldLabel>
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.skill.name}
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel>Category</FieldLabel>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({ ...editing, category: e.target.value as SkillItem['category'] })
                    }
                    className={inputClass}
                  >
                    <option value="videography">Videography</option>
                    <option value="reels">Reels</option>
                    <option value="editing">Editing</option>
                    <option value="posters">Posters</option>
                    <option value="web">Web</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel hint={`${editing.level}%`}>Proficiency Level</FieldLabel>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={editing.level}
                    onChange={(e) => setEditing({ ...editing, level: Number(e.target.value) })}
                    className="w-full accent-[#3B82F6] mt-2"
                  />
                </div>
                <div>
                  <FieldLabel>Experience</FieldLabel>
                  <input
                    type="text"
                    maxLength={LIMITS.skill.experience}
                    value={editing.experience}
                    onChange={(e) => setEditing({ ...editing, experience: e.target.value })}
                    placeholder="e.g. 4+ Years"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <FieldLabel>Discipline Label</FieldLabel>
                <input
                  type="text"
                  maxLength={LIMITS.skill.badgeText}
                  value={editing.badgeText}
                  onChange={(e) => setEditing({ ...editing, badgeText: e.target.value })}
                  placeholder="e.g. Post-Production"
                  className={inputClass}
                />
              </div>

              <div>
                <FieldLabel hint={`${editing.description.length}/${LIMITS.skill.description}`}>
                  Description
                </FieldLabel>
                <textarea
                  rows={3}
                  required
                  maxLength={LIMITS.skill.description}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className={textareaClass}
                />
              </div>

              <StringListEditor
                label="Highlights"
                items={editing.highlights}
                maxItems={LIMITS.skill.maxHighlights}
                placeholder="Add highlight..."
                onChange={(highlights) => setEditing({ ...editing, highlights })}
              />

              <StringListEditor
                label="Tools"
                items={editing.tools}
                maxItems={LIMITS.skill.maxTools}
                placeholder="Add tool..."
                onChange={(tools) => setEditing({ ...editing, tools })}
              />

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2.5 sticky bottom-0 bg-[#0B0F17] py-4">
                <button type="button" onClick={() => setEditing(null)} className={secondaryBtnClass}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={primaryBtnClass}>
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Skill'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete skill?"
        description={`This will remove "${deleteTarget?.name ?? ''}" from your Skills section.`}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
