import { useState, useRef, ReactNode, ChangeEvent } from 'react';
import { X, Plus, CheckCircle2, AlertCircle, ImageOff, Upload, Film, Loader2 } from 'lucide-react';
import { MessageStatus } from '../../types';
import { uploadImageFile, uploadVideoFile } from '../../services/mediaUploadService';
import { formatErrorMessage } from '../../lib/validation';

export const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg bg-[#050505] border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#3B82F6] transition-colors';

export const textareaClass =
  'w-full px-3.5 py-2.5 rounded-lg bg-[#050505] border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#3B82F6] transition-colors resize-y';

export const primaryBtnClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-blue-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0';

export const secondaryBtnClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0F1420] hover:bg-slate-800 border border-slate-800 text-slate-200 text-sm font-medium transition-colors whitespace-nowrap shrink-0';

export const dangerBtnClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-600/15 hover:bg-red-600/25 border border-red-500/30 text-red-300 text-sm font-medium transition-colors whitespace-nowrap shrink-0';

export function FieldLabel({
  children,
  hint,
}: {
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2 mb-1.5">
      <label className="text-xs font-medium text-slate-300">{children}</label>
      {hint && <span className="text-[11px] text-slate-500 font-mono tabular-nums">{hint}</span>}
    </div>
  );
}

export function ToastNotice({
  notice,
  onDismiss,
}: {
  notice: { type: 'success' | 'error'; text: string } | null;
  onDismiss: () => void;
}) {
  if (!notice) return null;
  const isSuccess = notice.type === 'success';
  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-[120] max-w-sm flex items-start gap-3 px-4 py-3 rounded-xl border bg-[#0F1420] shadow-xl ${
        isSuccess ? 'border-emerald-500/40 text-emerald-200' : 'border-red-500/40 text-red-200'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
      ) : (
        <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
      )}
      <p className="text-xs leading-relaxed flex-1">{notice.text}</p>
      <button
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-slate-400 hover:text-white shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-md rounded-xl bg-[#0F1420] border border-slate-800 p-6">
        <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
        <p className="text-sm text-slate-400 leading-relaxed mb-6">{description}</p>
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className={`${secondaryBtnClass} disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {busy ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ImagePreviewInput({
  label,
  value,
  onChange,
  placeholder,
  aspectClass = 'aspect-video',
  maxLength = 1000,
  hint,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  aspectClass?: string;
  maxLength?: number;
  hint?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPreview = value.trim().length > 0 && failedUrl !== value;

  return (
    <div>
      <FieldLabel hint={hint || `${value.length}/${maxLength}`}>{label}</FieldLabel>
      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <input
          type="text"
          value={value}
          maxLength={maxLength}
          onChange={(e) => {
            setFailedUrl(null);
            onChange(e.target.value);
          }}
          placeholder={placeholder || 'https://...'}
          className={`${inputClass} flex-1 font-mono text-xs`}
        />
        <div
          className={`w-24 shrink-0 ${aspectClass} rounded-lg bg-[#050505] border border-slate-800 overflow-hidden flex items-center justify-center text-slate-600`}
        >
          {showPreview ? (
            <img
              src={value}
              alt={`${label} preview`}
              referrerPolicy="no-referrer"
              onError={() => setFailedUrl(value)}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageOff className="w-4 h-4" />
          )}
        </div>
      </div>
    </div>
  );
}

export function ImageUploadField({
  label,
  value,
  onChange,
  onUploaded,
  onUploadingChange,
  onNotify,
  placeholder,
  aspectClass = 'aspect-video',
  maxLength = 1000,
  helperText,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  onUploaded?: (url: string) => void;
  onUploadingChange?: (busy: boolean) => void;
  onNotify?: (type: 'success' | 'error', text: string) => void;
  placeholder?: string;
  aspectClass?: string;
  maxLength?: number;
  helperText?: string;
  required?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const showPreview = value.trim().length > 0 && failedUrl !== value;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploading(true);
    setProgress(5);
    onUploadingChange?.(true);

    try {
      const result = await uploadImageFile(file, (pct) => setProgress(pct));
      setFailedUrl(null);
      onChange(result.url);
      onUploaded?.(result.url);
      onNotify?.('success', `Uploaded "${file.name}" permanently.`);
    } catch (err) {
      const msg = formatErrorMessage(err);
      setUploadError(msg);
      onNotify?.('error', msg);
    } finally {
      setUploading(false);
      setProgress(0);
      onUploadingChange?.(false);
    }
  };

  return (
    <div className="rounded-xl bg-[#070B14] border border-slate-800/90 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <label className="text-xs font-medium text-slate-200 block">
            {label}
            {required && <span className="text-[#3B82F6] ml-1">*</span>}
          </label>
          {helperText && <p className="text-[11px] text-slate-500 mt-0.5">{helperText}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 border border-[#3B82F6]/40 text-[#93C5FD] text-xs font-medium transition-colors disabled:opacity-50"
          >
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <span>{uploading ? `Uploading ${progress}%` : 'Upload Image'}</span>
          </button>
          {value.trim().length > 0 && !uploading && (
            <button
              type="button"
              onClick={() => {
                setFailedUrl(null);
                onChange('');
              }}
              aria-label={`Clear ${label}`}
              className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-red-400 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {uploading && (
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-[#3B82F6] transition-all duration-200"
            style={{ width: `${Math.max(8, progress)}%` }}
          />
        </div>
      )}

      {uploadError && (
        <p className="text-xs text-red-300 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-400" />
          <span>{uploadError}</span>
        </p>
      )}

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <input
          type="text"
          value={value}
          maxLength={maxLength}
          onChange={(e) => {
            setFailedUrl(null);
            onChange(e.target.value);
          }}
          placeholder={placeholder || 'Or paste image URL (https://...)'}
          className={`${inputClass} flex-1 font-mono text-xs`}
        />
        <div
          className={`w-24 shrink-0 ${aspectClass} rounded-lg bg-[#050505] border border-slate-800 overflow-hidden flex items-center justify-center text-slate-600`}
        >
          {showPreview ? (
            <img
              src={value}
              alt={`${label} preview`}
              referrerPolicy="no-referrer"
              onError={() => setFailedUrl(value)}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageOff className="w-4 h-4" />
          )}
        </div>
      </div>
    </div>
  );
}

export function VideoUploadField({
  label,
  value,
  onChange,
  onUploaded,
  onPosterExtracted,
  onUploadingChange,
  onNotify,
  placeholder,
  maxLength = 1000,
  helperText,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  onUploaded?: (url: string) => void;
  onPosterExtracted?: (posterUrl: string) => void;
  onUploadingChange?: (busy: boolean) => void;
  onNotify?: (type: 'success' | 'error', text: string) => void;
  placeholder?: string;
  maxLength?: number;
  helperText?: string;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const showPreview = value.trim().length > 0 && failedUrl !== value;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploading(true);
    setProgress(5);
    onUploadingChange?.(true);

    try {
      const result = await uploadVideoFile(file, (pct) => setProgress(pct));
      setFailedUrl(null);
      onChange(result.url);
      onUploaded?.(result.url);
      if (result.posterUrl) {
        onPosterExtracted?.(result.posterUrl);
      }
      onNotify?.(
        'success',
        result.posterUrl
          ? `Uploaded "${file.name}" and extracted a cover frame.`
          : `Uploaded "${file.name}" permanently.`
      );
    } catch (err) {
      const msg = formatErrorMessage(err);
      setUploadError(msg);
      onNotify?.('error', msg);
    } finally {
      setUploading(false);
      setProgress(0);
      onUploadingChange?.(false);
    }
  };

  return (
    <div className="rounded-xl bg-[#070B14] border border-slate-800/90 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <label className="text-xs font-medium text-slate-200 block">{label}</label>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {helperText || 'MP4, WebM, or MOV up to 16 MB — saved permanently.'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 border border-[#3B82F6]/40 text-[#93C5FD] text-xs font-medium transition-colors disabled:opacity-50"
          >
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <span>{uploading ? `Uploading ${progress}%` : 'Upload Video'}</span>
          </button>
          {value.trim().length > 0 && !uploading && (
            <button
              type="button"
              onClick={() => {
                setFailedUrl(null);
                onChange('');
              }}
              aria-label={`Clear ${label}`}
              className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-red-400 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {uploading && (
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-[#3B82F6] transition-all duration-200"
            style={{ width: `${Math.max(8, progress)}%` }}
          />
        </div>
      )}

      {uploadError && (
        <p className="text-xs text-red-300 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-400" />
          <span>{uploadError}</span>
        </p>
      )}

      <input
        type="text"
        value={value}
        maxLength={maxLength}
        onChange={(e) => {
          setFailedUrl(null);
          onChange(e.target.value);
        }}
        placeholder={placeholder || 'Or paste direct video URL (https://.../video.mp4)'}
        className={`${inputClass} font-mono text-xs`}
      />

      {showPreview ? (
        <div className="rounded-lg bg-[#050505] border border-slate-800 overflow-hidden max-w-sm">
          <video
            src={value}
            controls
            preload="metadata"
            onError={() => setFailedUrl(value)}
            className="w-full max-h-48 object-contain bg-black"
          />
        </div>
      ) : value.trim().length > 0 ? (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Film className="w-3.5 h-3.5 text-slate-500" />
          <span>Video preview unavailable in editor (URL saved).</span>
        </div>
      ) : null}
    </div>
  );
}

export function StringListEditor({
  label,
  items,
  maxItems,
  placeholder,
  onChange,
}: {
  label: string;
  items: string[];
  maxItems: number;
  placeholder?: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed || items.length >= maxItems) return;
    onChange([...items, trimmed]);
    setDraft('');
  };

  const handleRemove = (index: number) => {
    onChange(items.filter((_, idx) => idx !== index));
  };

  return (
    <div>
      <FieldLabel hint={`${items.length}/${maxItems}`}>{label}</FieldLabel>
      <div className="flex gap-2 mb-2.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder || 'Add an item and press Enter'}
          className={`${inputClass} flex-1`}
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!draft.trim() || items.length >= maxItems}
          className={secondaryBtnClass}
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </div>
      {items.length > 0 && (
        <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-[#050505]">
          {items.map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-slate-200"
            >
              <span className="truncate">{item}</span>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove ${item}`}
                className="text-slate-500 hover:text-red-400 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export const MESSAGE_STATUS_META: Record<
  MessageStatus,
  { label: string; textClass: string; dotClass: string }
> = {
  new: { label: 'New', textClass: 'text-[#38BDF8]', dotClass: 'bg-[#38BDF8]' },
  in_review: { label: 'In Review', textClass: 'text-amber-400', dotClass: 'bg-amber-400' },
  replied: { label: 'Replied', textClass: 'text-emerald-400', dotClass: 'bg-emerald-400' },
  archived: { label: 'Archived', textClass: 'text-slate-400', dotClass: 'bg-slate-500' },
};
