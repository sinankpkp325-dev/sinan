import { useState, useMemo, useRef, FormEvent } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  X,
  Save,
  ImageOff,
  Instagram,
  ExternalLink,
  Loader2,
  AlertCircle,
  Upload,
  Film,
} from 'lucide-react';
import { Project } from '../../types';
import {
  saveProject,
  reorderProjects,
  deleteProject,
  importInstagramReel,
  findDuplicateInstagramProject,
} from '../../services/portfolioService';
import { deleteMediaAssetByUrl, extractMediaAssetId } from '../../services/mediaUploadService';
import {
  LIMITS,
  slugifyDocId,
  formatErrorMessage,
  parseInstagramReelUrl,
  isSafeInstagramExternalUrl,
  isSafeExternalUrl,
} from '../../lib/validation';
import {
  FieldLabel,
  ImageUploadField,
  VideoUploadField,
  StringListEditor,
  ConfirmDialog,
  inputClass,
  textareaClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './AdminPrimitives';

interface AdminProjectsViewProps {
  projects: Project[];
  onSaved: () => Promise<void>;
  onDeleted: (id: string) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const CATEGORY_LABELS: Record<Project['category'], string> = {
  reels: 'Reels',
  videos: 'Videos',
  posters: 'Posters',
  websites: 'Websites',
};

const DEFAULT_ASPECT_FOR_CATEGORY: Record<Project['category'], Project['aspectRatio']> = {
  reels: '9:16',
  videos: '16:9',
  posters: '3:4',
  websites: '16:10',
};

function createEmptyProject(sortOrder: number, category: Project['category'] = 'reels'): Project {
  return {
    id: '',
    title: '',
    category,
    subtitle: '',
    description: '',
    fullStory: '',
    thumbnail: '',
    videoUrl: '',
    aspectRatio: DEFAULT_ASPECT_FOR_CATEGORY[category],
    tags: [],
    tools: [],
    metrics: '',
    client: '',
    year: String(new Date().getFullYear()),
    liveUrl: '',
    githubUrl: '',
    beforeGradeImage: '',
    afterGradeImage: '',
    audioTrack: '',
    instagramUrl: '',
    instagramShortcode: '',
    sortOrder,
  };
}

function deriveReelTitle(caption: string, authorName: string): string {
  const cleaned = caption
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  if (cleaned) {
    const truncated = cleaned.length > 68 ? `${cleaned.slice(0, 65).trim()}...` : cleaned;
    return truncated;
  }
  return authorName ? `Instagram Reel by ${authorName}` : 'Instagram Reel';
}

function collectMediaUrls(project: Project | null): string[] {
  if (!project) return [];
  return [
    project.thumbnail,
    project.videoUrl,
    project.beforeGradeImage,
    project.afterGradeImage,
  ].filter((url): url is string => Boolean(url && extractMediaAssetId(url)));
}

export default function AdminProjectsView({
  projects,
  onSaved,
  onDeleted,
  onNotify,
}: AdminProjectsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | Project['category']>('all');
  const [editing, setEditing] = useState<Project | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeUploads, setActiveUploads] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [failedThumbIds, setFailedThumbIds] = useState<Set<string>>(new Set());

  const [reelUrlInput, setReelUrlInput] = useState('');
  const [importingReel, setImportingReel] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const originalMediaUrlsRef = useRef<string[]>([]);
  const sessionUploadedUrlsRef = useRef<Set<string>>(new Set());

  const handleUploadingChange = (busy: boolean) => {
    setActiveUploads((prev) => Math.max(0, prev + (busy ? 1 : -1)));
  };

  const trackUploadedUrl = (url: string) => {
    if (extractMediaAssetId(url)) {
      sessionUploadedUrlsRef.current.add(url);
    }
  };

  const cleanupUnusedSessionUploads = (keepUrls: Set<string>) => {
    sessionUploadedUrlsRef.current.forEach((url) => {
      if (!keepUrls.has(url)) {
        void deleteMediaAssetByUrl(url);
      }
    });
    sessionUploadedUrlsRef.current.clear();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      const catMatch = categoryFilter === 'all' || p.category === categoryFilter;
      const textMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.client || '').toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [projects, search, categoryFilter]);

  const handleOpenNew = (category?: Project['category'], prefill?: Partial<Project>) => {
    const targetCategory = category ?? (categoryFilter === 'all' ? 'reels' : categoryFilter);
    const base = createEmptyProject(projects.length, targetCategory);
    originalMediaUrlsRef.current = [];
    sessionUploadedUrlsRef.current.clear();
    setEditing({ ...base, ...prefill });
    setIsNew(true);
  };

  const handleOpenManualReelFallback = () => {
    const parsed = parseInstagramReelUrl(reelUrlInput.trim());
    setImportError(null);
    handleOpenNew('reels', {
      aspectRatio: '9:16',
      instagramUrl: parsed ? parsed.canonicalUrl : '',
      instagramShortcode: parsed ? parsed.shortcode : '',
      tags: ['Reels'],
    });
  };

  const handleOpenEdit = (project: Project) => {
    originalMediaUrlsRef.current = collectMediaUrls(project);
    sessionUploadedUrlsRef.current.clear();
    setEditing({
      ...project,
      tags: [...project.tags],
      tools: [...project.tools],
    });
    setIsNew(false);
  };

  const handleCloseDrawer = () => {
    if (saving || activeUploads > 0) return;
    cleanupUnusedSessionUploads(new Set());
    originalMediaUrlsRef.current = [];
    setEditing(null);
  };

  const handleImportReel = async (e: FormEvent) => {
    e.preventDefault();
    setImportError(null);

    const raw = reelUrlInput.trim();
    const parsed = parseInstagramReelUrl(raw);
    if (!parsed) {
      const msg =
        'Please paste a valid Instagram Reel URL (e.g. https://www.instagram.com/reel/...). Stories and profile links are not supported.';
      setImportError(msg);
      onNotify('error', msg);
      return;
    }

    const existingDuplicate = findDuplicateInstagramProject(projects, parsed.canonicalUrl);
    if (existingDuplicate) {
      const msg = `This Instagram Reel is already in your portfolio ("${existingDuplicate.title}").`;
      setImportError(msg);
      onNotify('error', msg);
      return;
    }

    setImportingReel(true);
    try {
      const fetched = await importInstagramReel(parsed.canonicalUrl);

      const postFetchDuplicate = findDuplicateInstagramProject(projects, fetched.instagramUrl);
      if (postFetchDuplicate) {
        const msg = `This Instagram Reel is already in your portfolio ("${postFetchDuplicate.title}").`;
        setImportError(msg);
        onNotify('error', msg);
        return;
      }

      const caption = fetched.caption.trim();
      const title = deriveReelTitle(caption, fetched.authorName);
      const description =
        caption.length > 0
          ? caption.slice(0, LIMITS.project.description)
          : 'Published on Instagram. Click to watch the original Reel.';

      const newReel: Project = {
        id: `ig-reel-${fetched.shortcode.toLowerCase()}`,
        title,
        category: 'reels',
        subtitle: fetched.authorName ? `Instagram Reel · ${fetched.authorName}` : 'Instagram Reel',
        description,
        fullStory: caption.length > LIMITS.project.description ? caption : '',
        thumbnail: fetched.thumbnail,
        videoUrl: fetched.videoUrl,
        aspectRatio: '9:16',
        tags: ['Reels', 'Instagram'],
        tools: ['Instagram'],
        metrics: '',
        client: fetched.authorName || 'Instagram',
        year: String(new Date().getFullYear()),
        liveUrl: '',
        githubUrl: '',
        beforeGradeImage: '',
        afterGradeImage: '',
        audioTrack: '',
        instagramUrl: fetched.instagramUrl,
        instagramShortcode: fetched.shortcode,
        sortOrder: projects.length,
      };

      await saveProject(newReel);
      await onSaved();
      setReelUrlInput('');
      setCategoryFilter((prev) => (prev === 'all' || prev === 'reels' ? prev : 'reels'));
      const missingThumbNote = !fetched.thumbnail
        ? ' (Instagram embed preview will display automatically; you can also upload a custom cover image via Edit.)'
        : '';
      onNotify('success', `Imported "${title}" to Reels.${missingThumbNote}`);
    } catch (err) {
      const msg = formatErrorMessage(err);
      setImportError(msg);
      onNotify('error', msg);
    } finally {
      setImportingReel(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || activeUploads > 0) return;

    let normalizedInstagramUrl = '';
    let normalizedShortcode = '';
    if (editing.instagramUrl && editing.instagramUrl.trim().length > 0) {
      const parsed = parseInstagramReelUrl(editing.instagramUrl);
      if (!parsed) {
        onNotify('error', 'Please enter a valid Instagram Reel or post URL, or leave it empty.');
        return;
      }
      const dup = findDuplicateInstagramProject(projects, parsed.canonicalUrl, editing.id);
      if (dup) {
        onNotify('error', `Another project ("${dup.title}") already uses this Instagram URL.`);
        return;
      }
      normalizedInstagramUrl = parsed.canonicalUrl;
      normalizedShortcode = parsed.shortcode;
    }

    const trimmedLiveUrl = (editing.liveUrl || '').trim();
    if (trimmedLiveUrl && !isSafeExternalUrl(trimmedLiveUrl)) {
      onNotify('error', 'Live Website URL must start with https:// or http://');
      return;
    }

    const trimmedGithubUrl = (editing.githubUrl || '').trim();
    if (trimmedGithubUrl && !isSafeExternalUrl(trimmedGithubUrl)) {
      onNotify('error', 'GitHub URL must start with https:// or http://');
      return;
    }

    if (editing.category === 'posters' && !editing.thumbnail.trim()) {
      onNotify('error', 'Please upload a poster image or paste an image URL.');
      return;
    }
    if (
      (editing.category === 'reels' || editing.category === 'videos') &&
      !editing.videoUrl?.trim() &&
      !editing.thumbnail.trim() &&
      !normalizedInstagramUrl
    ) {
      onNotify('error', 'Please upload a video, add a cover image, or link a public Instagram Reel.');
      return;
    }
    if (editing.category === 'websites' && !editing.thumbnail.trim() && !trimmedLiveUrl) {
      onNotify('error', 'Please upload a website thumbnail or add a Live Website URL.');
      return;
    }

    setSaving(true);
    try {
      const id = isNew ? slugifyDocId(editing.title, 'project') : editing.id;
      const projectToSave: Project = {
        ...editing,
        id,
        liveUrl: trimmedLiveUrl,
        githubUrl: trimmedGithubUrl,
        instagramUrl: normalizedInstagramUrl,
        instagramShortcode: normalizedShortcode,
      };
      await saveProject(projectToSave);

      // Clean up any replaced or abandoned uploaded media assets
      const keptUrls = new Set(collectMediaUrls(projectToSave));
      cleanupUnusedSessionUploads(keptUrls);
      originalMediaUrlsRef.current.forEach((oldUrl) => {
        if (!keptUrls.has(oldUrl)) {
          void deleteMediaAssetByUrl(oldUrl);
        }
      });
      originalMediaUrlsRef.current = [];

      await onSaved();
      setEditing(null);
      onNotify('success', isNew ? 'Project added to portfolio.' : 'Project changes published.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const mediaToDelete = collectMediaUrls(target);
    setDeleting(true);
    try {
      await deleteProject(target.id);
      mediaToDelete.forEach((url) => {
        void deleteMediaAssetByUrl(url);
      });
      onDeleted(target.id);
      setDeleteTarget(null);
      onNotify('success', `"${target.title}" deleted permanently.`);
      await onSaved();
    } catch (err) {
      onNotify('error', `Failed to delete project: ${formatErrorMessage(err)}`);
    } finally {
      setDeleting(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= projects.length) return;
    const nextOrder = [...projects];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);
    try {
      await reorderProjects(nextOrder);
      await onSaved();
      onNotify('success', 'Project order updated.');
    } catch (err) {
      onNotify('error', formatErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      {/* Add Instagram Reel by URL */}
      <section className="rounded-xl bg-[#0F1420] border border-slate-800 p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[#3B82F6] flex items-center justify-center shrink-0">
              <Instagram className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white">Add Instagram Reel by URL</h2>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                Paste a public Instagram Reel link to import it automatically. For private or non-embeddable Reels, upload the original video manually.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenManualReelFallback}
            className={`${secondaryBtnClass} text-xs py-1.5 px-3`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Reel Video</span>
          </button>
        </div>

        <form onSubmit={handleImportReel} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="url"
            value={reelUrlInput}
            onChange={(e) => {
              setReelUrlInput(e.target.value);
              if (importError) setImportError(null);
            }}
            placeholder="https://www.instagram.com/reel/..."
            disabled={importingReel}
            aria-label="Instagram Reel URL"
            className={`${inputClass} flex-1 font-mono text-xs`}
          />
          <button
            type="submit"
            disabled={importingReel || !reelUrlInput.trim()}
            className={primaryBtnClass}
          >
            {importingReel ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Instagram className="w-4 h-4" />
            )}
            <span>{importingReel ? 'Importing...' : 'Import Reel'}</span>
          </button>
        </form>

        {importError && (
          <div className="mt-3 rounded-lg bg-red-950/30 border border-red-500/30 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2 text-xs text-red-200 min-w-0">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{importError}</span>
            </div>
            <button
              type="button"
              onClick={handleOpenManualReelFallback}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-blue-400 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Original Video Instead</span>
            </button>
          </div>
        )}
      </section>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0F17] border border-slate-800 overflow-x-auto">
          {(['all', 'reels', 'videos', 'posters', 'websites'] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'bg-[#3B82F6] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat === 'all' ? 'All' : CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 lg:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className={`${inputClass} pl-9`}
            />
          </div>
          <button type="button" onClick={() => handleOpenNew()} className={primaryBtnClass}>
            <Plus className="w-4 h-4" />
            <span>
              {categoryFilter === 'all' ? 'Add Project' : `Add ${CATEGORY_LABELS[categoryFilter].slice(0, -1)}`}
            </span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-[#0F1420] border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 font-medium">
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Year</th>
                <th className="py-3 px-4 text-right">Order & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 px-4 text-center text-slate-400 text-sm">
                    {projects.length === 0
                      ? 'No projects added yet. Import a public Instagram Reel or click "Add Project" to upload your work.'
                      : 'No projects match your current filter.'}
                  </td>
                </tr>
              ) : (
                filtered.map((project) => {
                  const realIdx = projects.findIndex((p) => p.id === project.id);
                  const showThumb = Boolean(project.thumbnail) && !failedThumbIds.has(project.id);
                  return (
                    <tr key={project.id} className="hover:bg-[#131B2A] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <div className="w-12 h-8 rounded bg-[#050505] border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center text-slate-600">
                            {showThumb ? (
                              <img
                                src={project.thumbnail}
                                alt={project.title}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedThumbIds((prev) => new Set(prev).add(project.id))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : project.videoUrl ? (
                              <Film className="w-3.5 h-3.5 text-[#3B82F6]" />
                            ) : (
                              <ImageOff className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-white font-medium truncate max-w-[280px]">
                              {project.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate max-w-[280px]">
                              {project.subtitle || project.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap">
                        {CATEGORY_LABELS[project.category]}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-400 whitespace-nowrap">
                        {project.client || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap">
                        {project.year || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {isSafeInstagramExternalUrl(project.instagramUrl) && (
                            <a
                              href={project.instagramUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${project.title} on Instagram`}
                              className="p-1.5 rounded text-slate-400 hover:text-[#38BDF8]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={deleting || realIdx <= 0}
                            onClick={() => handleMove(realIdx, -1)}
                            aria-label="Move up"
                            className="p-1.5 rounded text-slate-400 hover:text-white disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deleting || realIdx >= projects.length - 1}
                            onClick={() => handleMove(realIdx, 1)}
                            aria-label="Move down"
                            className="p-1.5 rounded text-slate-400 hover:text-white disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => handleOpenEdit(project)}
                            aria-label={`Edit ${project.title}`}
                            className="p-1.5 rounded text-slate-300 hover:text-[#3B82F6] disabled:opacity-30"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => setDeleteTarget(project)}
                            aria-label={`Delete ${project.title}`}
                            className="p-1.5 rounded text-slate-400 hover:text-red-400 disabled:opacity-30"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-Over Editor Drawer */}
      {editing && (
        <div className="fixed inset-0 z-[120] flex justify-end bg-black/70">
          <div className="w-full max-w-2xl h-full bg-[#0B0F17] border-l border-slate-800 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                {isNew ? `Add ${CATEGORY_LABELS[editing.category].slice(0, -1)}` : 'Edit Project'}
              </h3>
              <button
                type="button"
                disabled={saving || activeUploads > 0}
                onClick={handleCloseDrawer}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white disabled:opacity-40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel hint={`${editing.title.length}/${LIMITS.project.title}`}>
                    Title
                  </FieldLabel>
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.project.title}
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel>Category</FieldLabel>
                  <select
                    value={editing.category}
                    onChange={(e) => {
                      const nextCategory = e.target.value as Project['category'];
                      setEditing({
                        ...editing,
                        category: nextCategory,
                        aspectRatio: isNew ? DEFAULT_ASPECT_FOR_CATEGORY[nextCategory] : editing.aspectRatio,
                      });
                    }}
                    className={inputClass}
                  >
                    <option value="reels">Reels</option>
                    <option value="videos">Videos</option>
                    <option value="posters">Posters</option>
                    <option value="websites">Websites</option>
                  </select>
                </div>
              </div>

              {/* Category-tailored Media Uploads & URLs */}
              {editing.category === 'reels' && (
                <div className="space-y-4">
                  <VideoUploadField
                    label="Reel Video (Upload or Direct URL)"
                    value={editing.videoUrl || ''}
                    onChange={(videoUrl) => setEditing((prev) => (prev ? { ...prev, videoUrl } : prev))}
                    onUploaded={trackUploadedUrl}
                    onPosterExtracted={(posterUrl) => {
                      trackUploadedUrl(posterUrl);
                      setEditing((prev) =>
                        prev && !prev.thumbnail.trim() ? { ...prev, thumbnail: posterUrl } : prev
                      );
                    }}
                    onUploadingChange={handleUploadingChange}
                    onNotify={onNotify}
                    helperText="Upload the original MP4/WebM/MOV (up to 16 MB) if Instagram blocks embedding. A cover frame is extracted automatically."
                    maxLength={LIMITS.project.videoUrl}
                  />
                  <ImageUploadField
                    label="Reel Cover Thumbnail"
                    value={editing.thumbnail}
                    onChange={(thumbnail) => setEditing((prev) => (prev ? { ...prev, thumbnail } : prev))}
                    onUploaded={trackUploadedUrl}
                    onUploadingChange={handleUploadingChange}
                    onNotify={onNotify}
                    aspectClass="aspect-[9/14]"
                    helperText="JPG, PNG, or WebP — auto-filled when uploading a video, or upload your own custom cover."
                    maxLength={LIMITS.project.thumbnail}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <FieldLabel>Instagram Reel URL (optional)</FieldLabel>
                      <input
                        type="text"
                        maxLength={LIMITS.project.instagramUrl}
                        value={editing.instagramUrl || ''}
                        onChange={(e) => setEditing({ ...editing, instagramUrl: e.target.value })}
                        placeholder="https://www.instagram.com/reel/..."
                        className={`${inputClass} font-mono text-xs`}
                      />
                    </div>
                    <div>
                      <FieldLabel>Audio Track (optional)</FieldLabel>
                      <input
                        type="text"
                        maxLength={LIMITS.project.audioTrack}
                        value={editing.audioTrack || ''}
                        onChange={(e) => setEditing({ ...editing, audioTrack: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              )}

              {editing.category === 'videos' && (
                <div className="space-y-4">
                  <VideoUploadField
                    label="Video File (Upload or Direct URL)"
                    value={editing.videoUrl || ''}
                    onChange={(videoUrl) => setEditing((prev) => (prev ? { ...prev, videoUrl } : prev))}
                    onUploaded={trackUploadedUrl}
                    onPosterExtracted={(posterUrl) => {
                      trackUploadedUrl(posterUrl);
                      setEditing((prev) =>
                        prev && !prev.thumbnail.trim() ? { ...prev, thumbnail: posterUrl } : prev
                      );
                    }}
                    onUploadingChange={handleUploadingChange}
                    onNotify={onNotify}
                    maxLength={LIMITS.project.videoUrl}
                  />
                  <ImageUploadField
                    label="Video Cover Thumbnail"
                    value={editing.thumbnail}
                    onChange={(thumbnail) => setEditing((prev) => (prev ? { ...prev, thumbnail } : prev))}
                    onUploaded={trackUploadedUrl}
                    onUploadingChange={handleUploadingChange}
                    onNotify={onNotify}
                    aspectClass="aspect-video"
                    helperText="JPG, PNG, or WebP — auto-extracted from uploaded video or upload a custom frame."
                    maxLength={LIMITS.project.thumbnail}
                  />
                  <div>
                    <FieldLabel>Audio Track (optional)</FieldLabel>
                    <input
                      type="text"
                      maxLength={LIMITS.project.audioTrack}
                      value={editing.audioTrack || ''}
                      onChange={(e) => setEditing({ ...editing, audioTrack: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {editing.category === 'posters' && (
                <ImageUploadField
                  label="Poster Image"
                  required
                  value={editing.thumbnail}
                  onChange={(thumbnail) => setEditing((prev) => (prev ? { ...prev, thumbnail } : prev))}
                  onUploaded={trackUploadedUrl}
                  onUploadingChange={handleUploadingChange}
                  onNotify={onNotify}
                  aspectClass="aspect-[3/4]"
                  helperText="Upload a JPG, PNG, or WebP poster directly (automatically optimized) or paste an image URL."
                  maxLength={LIMITS.project.thumbnail}
                />
              )}

              {editing.category === 'websites' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <FieldLabel>Live Website URL</FieldLabel>
                      <input
                        type="url"
                        maxLength={LIMITS.project.liveUrl}
                        value={editing.liveUrl || ''}
                        onChange={(e) => setEditing({ ...editing, liveUrl: e.target.value })}
                        placeholder="https://example.com"
                        className={`${inputClass} font-mono text-xs`}
                      />
                    </div>
                    <div>
                      <FieldLabel>GitHub URL (optional)</FieldLabel>
                      <input
                        type="url"
                        maxLength={LIMITS.project.githubUrl}
                        value={editing.githubUrl || ''}
                        onChange={(e) => setEditing({ ...editing, githubUrl: e.target.value })}
                        placeholder="https://github.com/..."
                        className={`${inputClass} font-mono text-xs`}
                      />
                    </div>
                  </div>
                  <ImageUploadField
                    label="Website Thumbnail Screenshot"
                    value={editing.thumbnail}
                    onChange={(thumbnail) => setEditing((prev) => (prev ? { ...prev, thumbnail } : prev))}
                    onUploaded={trackUploadedUrl}
                    onUploadingChange={handleUploadingChange}
                    onNotify={onNotify}
                    aspectClass="aspect-[16/10]"
                    helperText="Upload a JPG, PNG, or WebP screenshot of the website or paste an image URL."
                    maxLength={LIMITS.project.thumbnail}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <FieldLabel>Client</FieldLabel>
                  <input
                    type="text"
                    maxLength={LIMITS.project.client}
                    value={editing.client || ''}
                    onChange={(e) => setEditing({ ...editing, client: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel>Year</FieldLabel>
                  <input
                    type="text"
                    maxLength={LIMITS.project.year}
                    value={editing.year || ''}
                    onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <FieldLabel>Aspect Ratio</FieldLabel>
                  <select
                    value={editing.aspectRatio || DEFAULT_ASPECT_FOR_CATEGORY[editing.category]}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        aspectRatio: e.target.value as Project['aspectRatio'],
                      })
                    }
                    className={`${inputClass} font-mono`}
                  >
                    <option value="9:16">9:16</option>
                    <option value="16:9">16:9</option>
                    <option value="3:4">3:4</option>
                    <option value="16:10">16:10</option>
                  </select>
                </div>
              </div>

              <div>
                <FieldLabel>Subtitle</FieldLabel>
                <input
                  type="text"
                  maxLength={LIMITS.project.subtitle}
                  value={editing.subtitle}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <FieldLabel hint={`${editing.description.length}/${LIMITS.project.description}`}>
                  Short Description
                </FieldLabel>
                <textarea
                  rows={3}
                  required
                  maxLength={LIMITS.project.description}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder="Describe this project for visitors..."
                  className={textareaClass}
                />
              </div>

              <div>
                <FieldLabel hint={`${(editing.fullStory || '').length}/${LIMITS.project.fullStory}`}>
                  Full Case Study Story
                </FieldLabel>
                <textarea
                  rows={4}
                  maxLength={LIMITS.project.fullStory}
                  value={editing.fullStory || ''}
                  onChange={(e) => setEditing({ ...editing, fullStory: e.target.value })}
                  className={textareaClass}
                />
              </div>

              <div>
                <FieldLabel>Metrics / Outcome</FieldLabel>
                <input
                  type="text"
                  maxLength={LIMITS.project.metrics}
                  value={editing.metrics || ''}
                  onChange={(e) => setEditing({ ...editing, metrics: e.target.value })}
                  placeholder="e.g. 1.8M Views · 92% Avg Retention"
                  className={inputClass}
                />
              </div>

              {editing.category === 'videos' && (
                <div className="space-y-4">
                  <ImageUploadField
                    label="Before Color Grade Image (optional)"
                    value={editing.beforeGradeImage || ''}
                    onChange={(beforeGradeImage) =>
                      setEditing((prev) => (prev ? { ...prev, beforeGradeImage } : prev))
                    }
                    onUploaded={trackUploadedUrl}
                    onUploadingChange={handleUploadingChange}
                    onNotify={onNotify}
                    maxLength={LIMITS.project.beforeGradeImage}
                  />

                  <ImageUploadField
                    label="After Color Grade Image (optional)"
                    value={editing.afterGradeImage || ''}
                    onChange={(afterGradeImage) =>
                      setEditing((prev) => (prev ? { ...prev, afterGradeImage } : prev))
                    }
                    onUploaded={trackUploadedUrl}
                    onUploadingChange={handleUploadingChange}
                    onNotify={onNotify}
                    maxLength={LIMITS.project.afterGradeImage}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StringListEditor
                  label="Tags"
                  items={editing.tags}
                  maxItems={LIMITS.project.maxTags}
                  placeholder="Add tag..."
                  onChange={(tags) => setEditing({ ...editing, tags })}
                />
                <StringListEditor
                  label="Tools Used"
                  items={editing.tools}
                  maxItems={LIMITS.project.maxTools}
                  placeholder="Add tool..."
                  onChange={(tools) => setEditing({ ...editing, tools })}
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2.5 sticky bottom-0 bg-[#0B0F17] py-4">
                <button
                  type="button"
                  disabled={saving || activeUploads > 0}
                  onClick={handleCloseDrawer}
                  className={`${secondaryBtnClass} disabled:opacity-50`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || activeUploads > 0}
                  className={primaryBtnClass}
                >
                  {saving || activeUploads > 0 ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>
                    {activeUploads > 0 ? 'Uploading Media...' : saving ? 'Saving...' : 'Save Project'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={`This will permanently delete "${deleteTarget?.title ?? ''}" and any uploaded media from the database, removing it from your live portfolio.`}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
