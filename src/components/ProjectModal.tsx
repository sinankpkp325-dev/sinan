import { useEffect, useState } from 'react';
import { X, ExternalLink, Github, Sparkles, Instagram } from 'lucide-react';
import { Project } from '../types';
import { getInstagramEmbedUrl, isSafeInstagramExternalUrl, isSafeExternalUrl } from '../lib/validation';

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
}

export default function ProjectModal({ project, onClose }: ProjectModalProps) {
  const [hasVideoError, setHasVideoError] = useState(false);

  useEffect(() => {
    setHasVideoError(false);
  }, [project?.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!project) return null;

  const igEmbedUrl = getInstagramEmbedUrl(project.instagramShortcode, project.instagramUrl);
  const hasValidIgLink = isSafeInstagramExternalUrl(project.instagramUrl);

  return (
    <div
      id="project-detail-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 bg-black/90 backdrop-blur-2xl animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl glass-card border border-slate-800 bg-[#080C16]/98 p-6 sm:p-8 shadow-2xl text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          id="modal-close-btn"
          aria-label="Close modal"
          className="absolute top-5 right-5 p-2.5 rounded-full bg-[#0E1526] text-slate-400 hover:text-white hover:bg-slate-800 transition-colors z-20 border border-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Media Preview (Video / Instagram Embed / Poster / Web) */}
        <div className="mb-6 rounded-2xl overflow-hidden bg-[#03060B] border border-slate-800 relative">
          {project.videoUrl && !hasVideoError ? (
            <div className={`w-full flex items-center justify-center ${project.aspectRatio === '9:16' ? 'max-w-xs mx-auto aspect-[9/16]' : 'aspect-video'}`}>
              <video
                src={project.videoUrl}
                poster={project.thumbnail || undefined}
                controls
                autoPlay
                playsInline
                preload="metadata"
                onError={() => setHasVideoError(true)}
                className="w-full h-full object-cover rounded-xl"
              >
                Your browser does not support the video tag.
              </video>
            </div>
          ) : igEmbedUrl ? (
            <div className="w-full max-w-[380px] mx-auto aspect-[9/14] bg-[#050505]">
              <iframe
                src={igEmbedUrl}
                title={project.title}
                loading="lazy"
                allow="encrypted-media"
                sandbox="allow-scripts allow-same-origin allow-popups"
                className="w-full h-full border-0 rounded-xl bg-[#050505]"
              />
            </div>
          ) : project.thumbnail ? (
            <div className={`w-full flex items-center justify-center ${project.aspectRatio === '3:4' ? 'max-w-md mx-auto aspect-[3/4]' : 'aspect-video'}`}>
              <img
                src={project.thumbnail}
                alt={project.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
          ) : (
            <div className="w-full py-16 flex flex-col items-center justify-center text-center px-6">
              <Instagram className="w-8 h-8 text-[#3B82F6] mb-3" />
              <p className="text-sm text-slate-300">Preview unavailable. Watch this Reel directly on Instagram.</p>
            </div>
          )}
        </div>

        {/* Category & Tag Row */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/30 uppercase">
            {project.category}
          </span>
          {project.year && (
            <span className="px-2.5 py-1 rounded-full text-xs font-mono text-slate-400 bg-[#0E1526] border border-slate-800">
              {project.year}
            </span>
          )}
          {project.client && (
            <span className="px-2.5 py-1 rounded-full text-xs font-mono text-slate-300 bg-[#0E1526] border border-slate-800">
              Client: {project.client}
            </span>
          )}
        </div>

        {/* Title & Subtitle */}
        <h3 className="font-heading text-2xl sm:text-4xl font-extrabold text-white mb-2">
          {project.title}
        </h3>
        <p className="text-slate-400 text-base sm:text-lg mb-6 font-light">
          {project.subtitle}
        </p>

        {/* Key Metrics Callout if applicable */}
        {project.metrics && (
          <div className="mb-6 p-4 rounded-2xl bg-[#0B1222] border border-[#3B82F6]/30 flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#3B82F6] shrink-0" />
            <p className="text-sm font-semibold text-[#3B82F6] font-mono">
              {project.metrics}
            </p>
          </div>
        )}

        {/* Story & Execution */}
        <div className="space-y-4 text-slate-300 leading-relaxed mb-8 font-light">
          <p>{project.description}</p>
          {project.fullStory && (
            <div className="p-5 rounded-2xl bg-[#070B14] border border-slate-800">
              <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2 font-bold">
                Project Execution & Narrative
              </h4>
              <p className="text-sm text-slate-300 leading-relaxed">{project.fullStory}</p>
            </div>
          )}
        </div>

        {/* Tools & Tags */}
        <div className="pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400 block mb-2">
              Tools & Software
            </span>
            <div className="flex flex-wrap gap-1.5">
              {project.tools.map((tool, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-[#0E1526] text-xs text-slate-300 border border-slate-800 font-mono"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>

          {/* External Links */}
          <div className="flex flex-wrap items-center gap-3">
            {hasValidIgLink && (
              <a
                href={project.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-blue-400 text-white text-xs font-bold transition-all shadow-[0_0_20px_rgba(59,130,246,0.4)]"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>Watch on Instagram</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {isSafeExternalUrl(project.liveUrl) && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-blue-400 text-white text-xs font-bold transition-all shadow-[0_0_20px_rgba(59,130,246,0.4)]"
              >
                <span>Visit Live Experience</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {isSafeExternalUrl(project.githubUrl) && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0E1526] hover:bg-slate-800 text-white text-xs font-semibold border border-slate-800 transition-colors"
              >
                <Github className="w-3.5 h-3.5" />
                <span>Source Code</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
