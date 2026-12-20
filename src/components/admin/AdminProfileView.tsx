import { useState, useEffect, FormEvent } from 'react';
import { Save, RotateCcw, Plus, Trash2 } from 'lucide-react';
import { SiteProfile, StatItem } from '../../types';
import { saveProfile } from '../../services/portfolioService';
import { LIMITS, formatErrorMessage, EMAIL_PATTERN } from '../../lib/validation';
import {
  FieldLabel,
  ImagePreviewInput,
  inputClass,
  textareaClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './AdminPrimitives';

interface AdminProfileViewProps {
  profile: SiteProfile;
  onSaved: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export default function AdminProfileView({ profile, onSaved, onNotify }: AdminProfileViewProps) {
  const [form, setForm] = useState<SiteProfile>(profile);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const updateStat = (index: number, patch: Partial<StatItem>) => {
    const nextStats = form.stats.map((s, idx) => (idx === index ? { ...s, ...patch } : s));
    setForm({ ...form, stats: nextStats });
  };

  const addStat = () => {
    if (form.stats.length >= LIMITS.profile.maxStats) return;
    setForm({
      ...form,
      stats: [...form.stats, { value: '10+', rawNumber: 10, suffix: '+', label: 'New Metric' }],
    });
  };

  const removeStat = (index: number) => {
    setForm({ ...form, stats: form.stats.filter((_, idx) => idx !== index) });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      onNotify('error', 'Please enter a valid contact email address.');
      return;
    }
    setSaving(true);
    try {
      await saveProfile(form);
      await onSaved();
      onNotify('success', 'Profile, media, and contact details published.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
      {/* Identity & Copy */}
      <section className="rounded-xl bg-[#0F1420] border border-slate-800 p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-white">Identity & Copy</h3>
          <p className="text-xs text-slate-400 mt-1">
            Displayed across the Hero, About, Navigation Bar, and Footer.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel hint={`${form.name.length}/${LIMITS.profile.name}`}>Full Name</FieldLabel>
            <input
              type="text"
              required
              maxLength={LIMITS.profile.name}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel hint={`${form.handle.length}/${LIMITS.profile.handle}`}>Social Handle</FieldLabel>
            <input
              type="text"
              required
              maxLength={LIMITS.profile.handle}
              value={form.handle}
              onChange={(e) => setForm({ ...form, handle: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <FieldLabel hint={`${form.title.length}/${LIMITS.profile.title}`}>Role Title</FieldLabel>
          <input
            type="text"
            required
            maxLength={LIMITS.profile.title}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <FieldLabel hint={`${form.tagline.length}/${LIMITS.profile.tagline}`}>Hero Tagline</FieldLabel>
          <textarea
            rows={2}
            required
            maxLength={LIMITS.profile.tagline}
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className={textareaClass}
          />
        </div>

        <div>
          <FieldLabel hint={`${form.bio.length}/${LIMITS.profile.bio}`}>About Bio</FieldLabel>
          <textarea
            rows={5}
            required
            maxLength={LIMITS.profile.bio}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className={textareaClass}
          />
        </div>
      </section>

      {/* Hero Portrait & Availability */}
      <section className="rounded-xl bg-[#0F1420] border border-slate-800 p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-white">Portrait & Availability</h3>
          <p className="text-xs text-slate-400 mt-1">
            Paste a public image URL to replace your Hero and About portrait. Leave blank to keep the built-in studio portrait.
          </p>
        </div>

        <ImagePreviewInput
          label="Portrait Image URL"
          value={form.avatarUrl.startsWith('data:') ? '' : form.avatarUrl}
          onChange={(avatarUrl) => setForm({ ...form, avatarUrl })}
          placeholder="Leave blank for built-in studio portrait, or paste https://..."
          aspectClass="aspect-square"
          maxLength={LIMITS.profile.avatarUrl}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel>Hero Availability Label</FieldLabel>
            <input
              type="text"
              required
              maxLength={LIMITS.profile.availability}
              value={form.availability}
              onChange={(e) => setForm({ ...form, availability: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel>Current Status Text</FieldLabel>
            <input
              type="text"
              maxLength={LIMITS.profile.availabilityStatus}
              value={form.availabilityStatus}
              onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel>Location</FieldLabel>
            <input
              type="text"
              required
              maxLength={LIMITS.profile.location}
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel>Timezone</FieldLabel>
            <input
              type="text"
              maxLength={LIMITS.profile.timezone}
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel>Response Speed</FieldLabel>
            <input
              type="text"
              maxLength={LIMITS.profile.responseSpeed}
              value={form.responseSpeed}
              onChange={(e) => setForm({ ...form, responseSpeed: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel>Collaboration Tools</FieldLabel>
            <input
              type="text"
              maxLength={LIMITS.profile.collaborationStyle}
              value={form.collaborationStyle}
              onChange={(e) => setForm({ ...form, collaborationStyle: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Contact Channels */}
      <section className="rounded-xl bg-[#0F1420] border border-slate-800 p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-white">Direct Contact Channels</h3>
          <p className="text-xs text-slate-400 mt-1">
            Links used across Contact cards, Navbar CTA, Hero, and Footer.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel>Email Address</FieldLabel>
            <input
              type="email"
              required
              maxLength={LIMITS.profile.email}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel>Instagram URL</FieldLabel>
            <input
              type="text"
              maxLength={LIMITS.profile.instagram}
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel>WhatsApp Number</FieldLabel>
            <input
              type="text"
              maxLength={LIMITS.profile.whatsappNumber}
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              placeholder="+919999999999"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <FieldLabel>WhatsApp Direct Link</FieldLabel>
            <input
              type="text"
              maxLength={LIMITS.profile.whatsappUrl}
              value={form.whatsappUrl}
              onChange={(e) => setForm({ ...form, whatsappUrl: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Headline Stats */}
      <section className="rounded-xl bg-[#0F1420] border border-slate-800 p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">Headline Stats</h3>
            <p className="text-xs text-slate-400 mt-1">
              Animated metric cards displayed in the About section ({form.stats.length}/{LIMITS.profile.maxStats}).
            </p>
          </div>
          <button
            type="button"
            disabled={form.stats.length >= LIMITS.profile.maxStats}
            onClick={addStat}
            className={secondaryBtnClass}
          >
            <Plus className="w-4 h-4" />
            <span>Add Stat</span>
          </button>
        </div>

        <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-[#050505]">
          {form.stats.map((stat, idx) => (
            <div key={idx} className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <FieldLabel>Number</FieldLabel>
                <input
                  type="number"
                  value={stat.rawNumber}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    updateStat(idx, {
                      rawNumber: Number.isFinite(num) ? num : 0,
                      value: `${Number.isFinite(num) ? num : 0}${stat.suffix}`,
                    });
                  }}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel>Suffix</FieldLabel>
                <input
                  type="text"
                  maxLength={16}
                  value={stat.suffix}
                  onChange={(e) =>
                    updateStat(idx, {
                      suffix: e.target.value,
                      value: `${stat.rawNumber}${e.target.value}`,
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div className="sm:col-span-6">
                <FieldLabel>Label</FieldLabel>
                <input
                  type="text"
                  maxLength={80}
                  value={stat.label}
                  onChange={(e) => updateStat(idx, { label: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeStat(idx)}
                  aria-label="Remove stat"
                  className="p-2.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Action Footer */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => setForm(profile)}
          className={secondaryBtnClass}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset</span>
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>
    </form>
  );
}
