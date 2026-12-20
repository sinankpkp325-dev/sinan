import { useState, MouseEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Pause, 
  Sparkles, 
  ExternalLink, 
  Eye, 
  Smartphone, 
  Monitor, 
  Layers, 
  Film, 
  Palette, 
  Globe,
  Instagram 
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { Project, Category } from '../types';
import { getInstagramEmbedUrl, isSafeInstagramExternalUrl } from '../lib/validation';
import ColorGradingSlider from './ColorGradingSlider';

interface PortfolioProps {
  selectedCategory: Category;
  onSelectCategory: (cat: Category) => void;
  onOpenProject: (project: Project) => void;
}

export default function Portfolio({
  selectedCategory,
  onSelectCategory,
  onOpenProject,
}: PortfolioProps) {
  const { projects } = usePortfolio();
  const [playingReelId, setPlayingReelId] = useState<string | null>(null);
  const [failedReelIds, setFailedReelIds] = useState<Set<string>>(new Set());
  const [failedThumbIds, setFailedThumbIds] = useState<Set<string>>(new Set());
  const [activeGradeComparisonId, setActiveGradeComparisonId] = useState<string | null>(null);
  const [websiteDeviceView, setWebsiteDeviceView] = useState<'desktop' | 'mobile'>('desktop');
  const [searchQuery, setSearchQuery] = useState('');

  const handleReelError = (id: string) => {
    setFailedReelIds((prev) => new Set(prev).add(id));
  };

  const handleThumbError = (id: string) => {
    setFailedThumbIds((prev) => new Set(prev).add(id));
  };

  const categories: { label: string; value: Category; icon: any }[] = [
    { label: 'All Works', value: 'all', icon: Layers },
    { label: 'Viral Reels', value: 'reels', icon: Smartphone },
    { label: 'Edited Videos', value: 'videos', icon: Film },
    { label: 'Poster Design', value: 'posters', icon: Palette },
    { label: 'Websites', value: 'websites', icon: Globe },
  ];

  const filteredProjects = projects.filter((p) => {
    const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesSearch =
      searchQuery === '' ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())) ||
      p.tools.some((tl) => tl.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const gradableProjects = projects.filter((p) => p.beforeGradeImage && p.afterGradeImage);
  const activeGradeProject =
    gradableProjects.find((p) => p.id === activeGradeComparisonId) || gradableProjects[0];

  const toggleReelPlay = (id: string, e: MouseEvent) => {
    e.stopPropagation();
    setPlayingReelId(playingReelId === id ? null : id);
  };

  return (
    <section id="portfolio" className="py-28 relative bg-[#050505] border-t border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col items-center text-center mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0D1424] border border-[#3B82F6]/30 text-xs font-mono text-[#3B82F6] mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>03 // PORTFOLIO SHOWCASE</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Selected Works & Creative Direction
          </h2>
          <p className="mt-3 text-slate-400 max-w-2xl text-base sm:text-lg">
            A curated showcase of viral reels, commercial video edits, typographic posters, and modern interactive web experiences.
          </p>
        </div>

        {/* Category Filter Tabs & Search Bar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-10">
          {/* Animated Tabs with layoutId pill */}
          <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#0C101A] border border-slate-800 backdrop-blur-md w-full md:w-auto overflow-x-auto">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isActive = selectedCategory === cat.value;
              const count =
                cat.value === 'all'
                  ? projects.length
                  : projects.filter((p) => p.category === cat.value).length;

              return (
                <button
                  key={cat.value}
                  onClick={() => onSelectCategory(cat.value)}
                  id={`portfolio-filter-${cat.value}`}
                  className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors duration-200 whitespace-nowrap ${
                    isActive ? 'text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeCategoryTabPill"
                      className="absolute inset-0 rounded-xl bg-[#3B82F6] shadow-[0_0_18px_rgba(59,130,246,0.45)]"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    <span>{cat.label}</span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] rounded-md font-mono ${
                        isActive ? 'bg-blue-950/70 text-blue-100' : 'bg-slate-900 text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Search Input */}
          <div className="w-full md:w-64">
            <input
              type="text"
              placeholder="Search by tool, tag, title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              id="portfolio-search-input"
              className="w-full px-4 py-2 rounded-xl bg-[#0C101A] border border-slate-800 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#3B82F6] transition-colors"
            />
          </div>
        </div>

        {/* Featured Video Color Grading Comparison (Smooth Animated Fold) */}
        <AnimatePresence>
          {(selectedCategory === 'all' || selectedCategory === 'videos') && !searchQuery && activeGradeProject && (
            <motion.div
              layout
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: 'auto', marginBottom: 48 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="glass-card p-6 sm:p-8 rounded-3xl border border-slate-700/70">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <span className="text-xs font-mono text-[#38BDF8] uppercase tracking-wider">
                      INTERACTIVE POST-PRODUCTION LAB
                    </span>
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-white mt-1">
                      DaVinci Resolve Color Grading Before & After
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Slide horizontally to observe how flat S-Log3 footage is sculpted into rich cinematic contrast and Kodak film tonality.
                    </p>
                  </div>

                  {/* Toggle which video comparison */}
                  <div className="flex flex-wrap items-center gap-2">
                    {gradableProjects.slice(0, 3).map((gp) => (
                      <button
                        key={gp.id}
                        onClick={() => setActiveGradeComparisonId(gp.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                          activeGradeProject.id === gp.id
                            ? 'bg-[#3B82F6] text-white font-bold'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {gp.title.split(':')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <ColorGradingSlider
                  title={activeGradeProject.title}
                  subtitle={activeGradeProject.subtitle}
                  beforeImage={activeGradeProject.beforeGradeImage!}
                  afterImage={activeGradeProject.afterGradeImage!}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Category Controls & Active Stats Bar */}
        <motion.div layout className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">
              Showing <span className="text-[#3B82F6] font-bold">{filteredProjects.length}</span> {selectedCategory === 'all' ? 'projects across all disciplines' : `${selectedCategory} deliverables`}
            </span>
          </div>

          {/* Viewport Frame Mode Switch when Websites are active */}
          {(selectedCategory === 'websites' || selectedCategory === 'all') && (
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#0C101A] border border-slate-800 self-start sm:self-auto">
              <button
                onClick={() => setWebsiteDeviceView('desktop')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                  websiteDeviceView === 'desktop'
                    ? 'bg-[#3B82F6] text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop View</span>
              </button>
              <button
                onClick={() => setWebsiteDeviceView('mobile')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                  websiteDeviceView === 'mobile'
                    ? 'bg-[#3B82F6] text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile View</span>
              </button>
            </div>
          )}
        </motion.div>

        {/* Dynamic Animated Cards Grid using Framer Motion layout */}
        <motion.div
          layout
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project) => {
              const isPlaying = playingReelId === project.id;

              return (
                <motion.div
                  layout
                  layoutId={project.id}
                  key={project.id}
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  transition={{
                    duration: 0.35,
                    ease: [0.16, 1, 0.3, 1],
                    layout: {
                      type: 'spring',
                      stiffness: 350,
                      damping: 32,
                    },
                  }}
                  id={`project-card-${project.id}`}
                  onClick={() => onOpenProject(project)}
                  className="glass-card rounded-3xl p-5 border border-slate-800 hover:border-[#3B82F6]/60 transition-colors duration-300 group cursor-pointer flex flex-col justify-between shadow-xl"
                >
                  {/* Category Card Type 1: REELS */}
                  {project.category === 'reels' && (() => {
                    const igEmbedUrl = getInstagramEmbedUrl(project.instagramShortcode, project.instagramUrl);
                    const hasValidIgLink = isSafeInstagramExternalUrl(project.instagramUrl);
                    const showThumb = Boolean(project.thumbnail) && !failedThumbIds.has(project.id);
                    const showDirectVideo = isPlaying && Boolean(project.videoUrl) && !failedReelIds.has(project.id);

                    return (
                    <>
                      <div>
                        {/* 9:14 Aspect Reel Preview */}
                        <div className="relative aspect-[9/14] w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 mb-4">
                          {showDirectVideo ? (
                            <video
                              src={project.videoUrl}
                              poster={showThumb ? project.thumbnail : undefined}
                              autoPlay
                              loop
                              muted
                              playsInline
                              preload="metadata"
                              onError={() => handleReelError(project.id)}
                              className="w-full h-full object-cover"
                            />
                          ) : showThumb ? (
                            <img
                              src={project.thumbnail}
                              alt={project.title}
                              referrerPolicy="no-referrer"
                              onError={() => handleThumbError(project.id)}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : igEmbedUrl ? (
                            <iframe
                              src={igEmbedUrl}
                              title={project.title}
                              loading="lazy"
                              allow="encrypted-media"
                              sandbox="allow-scripts allow-same-origin allow-popups"
                              className="w-full h-full border-0 bg-[#050505]"
                            />
                          ) : project.videoUrl && !failedReelIds.has(project.id) ? (
                            <video
                              src={project.videoUrl}
                              muted
                              playsInline
                              preload="metadata"
                              onError={() => handleReelError(project.id)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-[#090D17] flex flex-col items-center justify-center p-6 text-center">
                              <Instagram className="w-8 h-8 text-[#3B82F6] mb-3" />
                              <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                                {project.description}
                              </p>
                            </div>
                          )}

                          {/* Reel Top Bar Overlay */}
                          <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-black/70 backdrop-blur-md text-[#3B82F6] border border-[#3B82F6]/40">
                              {hasValidIgLink ? 'INSTAGRAM REEL' : '9:16 REEL'}
                            </span>
                            <div className="flex items-center gap-1.5 pointer-events-auto">
                              {hasValidIgLink && (
                                <a
                                  href={project.instagramUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  aria-label={`Watch ${project.title} on Instagram`}
                                  className="w-8 h-8 rounded-full bg-slate-900/80 backdrop-blur-md border border-slate-700 text-white flex items-center justify-center hover:bg-[#3B82F6] hover:text-white transition-colors"
                                >
                                  <Instagram className="w-3.5 h-3.5" />
                                </a>
                              )}
                              {project.videoUrl && (
                                <button
                                  onClick={(e) => toggleReelPlay(project.id, e)}
                                  id={`reel-play-btn-${project.id}`}
                                  aria-label="Toggle reel preview"
                                  className="w-8 h-8 rounded-full bg-slate-900/80 backdrop-blur-md border border-slate-700 text-white flex items-center justify-center hover:bg-[#3B82F6] hover:text-white transition-colors"
                                >
                                  {isPlaying ? (
                                    <Pause className="w-3.5 h-3.5 fill-current" />
                                  ) : (
                                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Reel Bottom Metrics Overlay (only on image/video previews so embed UI stays unobstructed) */}
                          {(showThumb || showDirectVideo) && (
                            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent z-10 pointer-events-none">
                              <p className="text-xs font-bold text-white line-clamp-1 mb-1">
                                {project.title}
                              </p>
                              <p className="text-[11px] font-mono text-[#3B82F6] flex items-center gap-1.5">
                                {project.metrics ? (
                                  <>
                                    <Eye className="w-3 h-3" />
                                    <span>{project.metrics}</span>
                                  </>
                                ) : hasValidIgLink ? (
                                  <>
                                    <ExternalLink className="w-3 h-3" />
                                    <span>Watch on Instagram</span>
                                  </>
                                ) : null}
                              </p>
                            </div>
                          )}
                        </div>

                        <h4 className="font-heading font-bold text-base text-white group-hover:text-[#3B82F6] transition-colors mb-1 line-clamp-1">
                          {project.title}
                        </h4>
                        <p className="text-xs text-slate-400 line-clamp-2 mb-3">
                          {project.description}
                        </p>
                      </div>

                      {/* Metadata & Tag Row */}
                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {project.tags.slice(0, 2).map((t, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                        {hasValidIgLink ? (
                          <a
                            href={project.instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-xs font-semibold text-[#3B82F6] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
                          >
                            <span>Watch Reel</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-xs font-semibold text-[#3B82F6] flex items-center gap-1 group-hover:translate-x-1 transition-transform whitespace-nowrap shrink-0">
                            Details →
                          </span>
                        )}
                      </div>
                    </>
                    );
                  })()}

                  {/* Category Card Type 2: VIDEOS */}
                  {project.category === 'videos' && (
                    <>
                      <div>
                        {/* 16:9 Media Preview */}
                        <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-950 mb-4 border border-slate-800">
                          {project.thumbnail && !failedThumbIds.has(project.id) ? (
                            <img
                              src={project.thumbnail}
                              alt={project.title}
                              referrerPolicy="no-referrer"
                              onError={() => handleThumbError(project.id)}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : project.videoUrl && !failedReelIds.has(project.id) ? (
                            <video
                              src={project.videoUrl}
                              muted
                              playsInline
                              preload="metadata"
                              onError={() => handleReelError(project.id)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-[#090D17] flex items-center justify-center text-slate-600">
                              <Film className="w-8 h-8" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                            <div className="w-12 h-12 rounded-2xl bg-[#090D17]/90 backdrop-blur-md border border-[#3B82F6]/50 text-[#3B82F6] flex items-center justify-center group-hover:scale-110 group-hover:bg-[#3B82F6] group-hover:text-white transition-all shadow-xl">
                              <Play className="w-5 h-5 fill-current ml-0.5" />
                            </div>
                          </div>

                          <div className="absolute top-3 left-3">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-black/70 backdrop-blur-md text-[#3B82F6] border border-[#3B82F6]/40">
                              CINEMATIC VIDEO
                            </span>
                          </div>

                          {project.metrics && (
                            <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded bg-black/70 backdrop-blur-md text-[10px] font-mono text-white border border-slate-700">
                              {project.metrics}
                            </div>
                          )}
                        </div>

                        <h4 className="font-heading font-bold text-lg text-white group-hover:text-[#3B82F6] transition-colors mb-1 line-clamp-1">
                          {project.title}
                        </h4>
                        <p className="text-xs text-slate-400 line-clamp-2 mb-3">
                          {project.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                        <div className="flex gap-1.5">
                          {project.tools.slice(0, 2).map((tl, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono"
                            >
                              {tl}
                            </span>
                          ))}
                        </div>
                        <span className="text-xs text-[#3B82F6] font-mono">
                          {project.client || 'Commercial'}
                        </span>
                      </div>
                    </>
                  )}

                  {/* Category Card Type 3: POSTERS */}
                  {project.category === 'posters' && (
                    <>
                      <div>
                        {/* 3:4 Aspect Poster Frame */}
                        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 mb-4">
                          {project.thumbnail && !failedThumbIds.has(project.id) ? (
                            <img
                              src={project.thumbnail}
                              alt={project.title}
                              referrerPolicy="no-referrer"
                              onError={() => handleThumbError(project.id)}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full bg-[#090D17] flex items-center justify-center text-slate-600">
                              <Palette className="w-8 h-8" />
                            </div>
                          )}
                          <div className="absolute top-3 left-3 z-10">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-black/70 backdrop-blur-md text-[#3B82F6] border border-[#3B82F6]/40">
                              POSTER DESIGN
                            </span>
                          </div>
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end">
                            <p className="text-xs font-mono text-[#3B82F6]">{project.subtitle}</p>
                            <p className="text-xs text-white font-semibold mt-1">Click to expand print details</p>
                          </div>
                        </div>

                        <h4 className="font-heading font-bold text-base text-white group-hover:text-[#3B82F6] transition-colors mb-1 line-clamp-1">
                          {project.title}
                        </h4>
                        <p className="text-xs text-slate-400 font-mono mb-2">
                          {project.client} • {project.year}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                        <div className="flex gap-1.5">
                          {project.tools.slice(0, 2).map((tl, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono"
                            >
                              {tl}
                            </span>
                          ))}
                        </div>
                        <span className="text-xs text-[#3B82F6] font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                          View Poster →
                        </span>
                      </div>
                    </>
                  )}

                  {/* Category Card Type 4: WEBSITES */}
                  {project.category === 'websites' && (
                    <>
                      <div>
                        {/* Mockup Frame based on state */}
                        <div
                          className={`relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 mb-4 transition-all duration-300 ${
                            websiteDeviceView === 'mobile'
                              ? 'max-w-[220px] mx-auto aspect-[9/16]'
                              : 'w-full aspect-[16/10]'
                          }`}
                        >
                          {/* Browser header bar */}
                          <div className="px-3 py-1.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 rounded-full bg-red-500/80" />
                              <div className="w-2 h-2 rounded-full bg-amber-500/80" />
                              <div className="w-2 h-2 rounded-full bg-emerald-500/80" />
                            </div>
                            <span className="text-[9px] font-mono text-slate-400 truncate max-w-[120px]">
                              {project.title}
                            </span>
                          </div>

                          {project.thumbnail && !failedThumbIds.has(project.id) ? (
                            <img
                              src={project.thumbnail}
                              alt={project.title}
                              referrerPolicy="no-referrer"
                              onError={() => handleThumbError(project.id)}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full bg-[#090D17] flex flex-col items-center justify-center text-slate-500 gap-2 p-4">
                              <Globe className="w-8 h-8 text-[#3B82F6]/70" />
                              <span className="text-[11px] font-mono text-slate-400 truncate max-w-full">
                                {project.liveUrl || project.title}
                              </span>
                            </div>
                          )}

                          <div className="absolute top-8 left-3 z-10">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-black/70 backdrop-blur-md text-[#3B82F6] border border-[#3B82F6]/40">
                              WEB APP
                            </span>
                          </div>

                          <div className="absolute inset-0 bg-black/40 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                            <span className="px-3 py-1.5 rounded-xl bg-slate-900/90 backdrop-blur-md text-xs font-bold text-white border border-[#3B82F6]/40 flex items-center gap-1.5">
                              <span>Inspect Project</span>
                              <ExternalLink className="w-3 h-3 text-[#3B82F6]" />
                            </span>
                          </div>
                        </div>

                        <h4 className="font-heading font-bold text-lg text-white group-hover:text-[#3B82F6] transition-colors mb-1 line-clamp-1">
                          {project.title}
                        </h4>
                        <p className="text-xs text-slate-400 line-clamp-2 mb-3">
                          {project.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {project.tags.slice(0, 3).map((tg, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono"
                            >
                              {tg}
                            </span>
                          ))}
                        </div>
                        {project.metrics && (
                          <span className="text-[10px] font-mono text-emerald-400">
                            {project.metrics}
                          </span>
                        )}
                      </div>
                    </>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {/* Empty Search / Filter State */}
        {filteredProjects.length === 0 && (
          <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="py-16 text-center glass-card rounded-3xl border border-slate-800 my-8"
          >
            <p className="text-slate-300 font-semibold text-base mb-1">No projects found</p>
            <p className="text-slate-400 text-xs mb-6">
              {searchQuery
                ? `There are no deliverables matching "${searchQuery}".`
                : 'No projects are currently available in this category.'}
            </p>
            {(searchQuery || selectedCategory !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  onSelectCategory('all');
                }}
                className="px-5 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-blue-400 text-white text-xs font-bold transition-all shadow-[0_0_20px_rgba(59,130,246,0.35)]"
              >
                Reset Filters
              </button>
            )}
          </motion.div>
        )}
      </div>
    </section>
  );
}
