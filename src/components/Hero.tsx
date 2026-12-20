import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  MessageCircle,
  Instagram,
  Mail,
  ArrowRight,
  Play,
  Download,
  Flame,
  CheckCircle2,
  Video,
  Palette,
  Code2,
  Layers,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

interface HeroProps {
  onOpenVideoModal?: (videoUrl: string, title: string) => void;
}

export default function Hero({ onOpenVideoModal }: HeroProps) {
  const { profile } = usePortfolio();
  const [imgFailed, setImgFailed] = useState(false);

  const nameParts = profile.name.trim().split(' ');
  const firstName = nameParts.slice(0, -1).join(' ') || profile.name;
  const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';

  // Stagger animation container
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 28 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.7,
        ease: [0.16, 1, 0.3, 1],
      },
    },
  };

  const handleOpenReel = () => {
    if (onOpenVideoModal) {
      onOpenVideoModal(
        'https://vjs.zencdn.net/v/oceans.mp4',
        'Muhammed Sinan — 2026 Master Showreel'
      );
    }
  };

  return (
    <section
      id="hero"
      className="relative min-h-screen pt-32 pb-20 flex items-center justify-center overflow-hidden"
    >
      {/* Cinematic Electric Blue Ambient Light Flares */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-[#3B82F6]/14 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute top-1/4 right-5 w-[420px] h-[420px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-5 w-[380px] h-[380px] bg-cyan-500/10 rounded-full blur-[110px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center"
        >
          {/* Left Column: Text Reveal & CTAs */}
          <div className="lg:col-span-7 flex flex-col items-start text-left z-10">
            {/* Status Badge */}
            <motion.div variants={itemVariants}>
              <div
                id="hero-badge"
                className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#0D1424]/80 border border-[#3B82F6]/30 backdrop-blur-xl mb-6 shadow-[0_0_20px_rgba(59,130,246,0.25)] hover:border-[#3B82F6]/60 transition-colors"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#3B82F6] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#3B82F6]" />
                </span>
                <span className="text-xs font-mono font-medium tracking-wide text-blue-200">
                  {profile.availability}
                </span>
                <span className="text-[11px] font-mono text-slate-400 border-l border-slate-700 pl-2">
                  2026 Season
                </span>
              </div>
            </motion.div>

            {/* Name Heading with Reveal */}
            <motion.div variants={itemVariants} className="mb-3">
              <h1
                id="hero-name"
                className="font-heading text-5xl sm:text-7xl lg:text-8xl font-extrabold tracking-tight text-white leading-none"
              >
                {firstName}{' '}
                {lastName && (
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-100 to-[#3B82F6] block sm:inline">
                    {lastName}
                  </span>
                )}
                <span className="text-[#3B82F6] inline-block animate-pulse ml-1">.</span>
              </h1>
            </motion.div>

            {/* Official Title requested */}
            <motion.div variants={itemVariants} className="mb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-950/40 border border-[#3B82F6]/25">
                <Sparkles className="w-4 h-4 text-[#3B82F6]" />
                <h2
                  id="hero-title"
                  className="text-base sm:text-xl font-medium tracking-wide text-blue-100 font-mono"
                >
                  {profile.title}
                </h2>
              </div>
            </motion.div>

            {/* Short Introduction Paragraph */}
            <motion.p
              variants={itemVariants}
              className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mb-8 font-light"
            >
              {profile.tagline}
            </motion.p>

            {/* Skill / Capability Chips */}
            <motion.div variants={itemVariants} className="flex flex-wrap gap-2.5 mb-9">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0D1424]/80 border border-slate-800 text-xs font-medium text-slate-200 hover:border-[#3B82F6]/50 transition-colors">
                <Palette className="w-3.5 h-3.5 text-[#3B82F6]" /> Graphic Design & Posters
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0D1424]/80 border border-slate-800 text-xs font-medium text-slate-200 hover:border-[#3B82F6]/50 transition-colors">
                <Video className="w-3.5 h-3.5 text-[#3B82F6]" /> Cinematic Video Editing
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0D1424]/80 border border-slate-800 text-xs font-medium text-slate-200 hover:border-[#3B82F6]/50 transition-colors">
                <Flame className="w-3.5 h-3.5 text-amber-400" /> Viral 9:16 Reels
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0D1424]/80 border border-slate-800 text-xs font-medium text-slate-200 hover:border-[#3B82F6]/50 transition-colors">
                <Code2 className="w-3.5 h-3.5 text-[#3B82F6]" /> Full-Stack Web Dev
              </span>
            </motion.div>

            {/* Animated CTA Buttons */}
            <motion.div
              variants={itemVariants}
              className="flex flex-wrap items-center gap-4 w-full sm:w-auto"
            >
              <motion.a
                whileHover={{ scale: 1.03, boxShadow: '0 0 35px rgba(59, 130, 246, 0.65)' }}
                whileTap={{ scale: 0.97 }}
                href="#portfolio"
                id="hero-explore-work-btn"
                className="group relative flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-[#3B82F6] text-white font-bold text-base transition-all duration-200 shadow-[0_0_25px_rgba(59,130,246,0.45)] w-full sm:w-auto"
              >
                <span>Explore Portfolio</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </motion.a>

              <motion.button
                whileHover={{ scale: 1.03, borderColor: 'rgba(59, 130, 246, 0.6)' }}
                whileTap={{ scale: 0.97 }}
                onClick={handleOpenReel}
                id="hero-watch-reel-btn"
                className="flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-[#0F1420]/90 hover:bg-[#151D2F] text-slate-200 font-medium text-base border border-slate-700/80 transition-all duration-200 w-full sm:w-auto hover:text-white"
              >
                <div className="w-6 h-6 rounded-full bg-[#3B82F6]/20 flex items-center justify-center text-[#3B82F6]">
                  <Play className="w-3 h-3 fill-current ml-0.5" />
                </div>
                <span>Watch Showreel</span>
              </motion.button>

              <motion.a
                whileHover={{ scale: 1.03, borderColor: 'rgba(59, 130, 246, 0.6)' }}
                whileTap={{ scale: 0.97 }}
                href={profile.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                id="hero-whatsapp-btn"
                className="flex items-center justify-center gap-2 px-5 py-4 rounded-xl bg-slate-900/60 hover:bg-slate-800 text-slate-300 hover:text-emerald-400 font-medium text-base border border-slate-800 transition-colors w-full sm:w-auto"
              >
                <MessageCircle className="w-5 h-5 text-emerald-400" />
                <span>Quick WhatsApp</span>
              </motion.a>
            </motion.div>

            {/* Social / Direct Contacts strip */}
            <motion.div
              variants={itemVariants}
              className="flex items-center gap-6 mt-10 pt-6 border-t border-slate-800/80 w-full"
            >
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Connect:
              </span>
              <a
                href={profile.instagram}
                target="_blank"
                rel="noopener noreferrer"
                id="hero-instagram-link"
                className="group flex items-center gap-1.5 text-sm text-slate-300 hover:text-[#3B82F6] transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#3B82F6] group-hover:scale-110 transition-transform" />
                <span className="font-mono text-xs">{profile.handle}</span>
              </a>

              <a
                href={`mailto:${profile.email}`}
                id="hero-email-link"
                className="group flex items-center gap-1.5 text-sm text-slate-300 hover:text-[#3B82F6] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#3B82F6] group-hover:scale-110 transition-transform" />
                <span className="font-mono text-xs">{profile.email}</span>
              </a>
            </motion.div>
          </div>

          {/* Right Column: Large Professional Profile Image with Glowing Border & Floating Effect */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            {/* Multi-layered Neon Electric Blue Ambient Backdrop Halo */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#3B82F6]/35 via-indigo-600/25 to-cyan-400/30 blur-[70px] -z-10 scale-105 animate-pulse-glow" />
            <div className="absolute -inset-4 rounded-3xl bg-[#3B82F6]/15 blur-2xl -z-10" />

            {/* Floating Profile Image Wrapper */}
            <motion.div
              animate={{
                y: [-8, 8, -8],
                rotate: [-0.5, 0.5, -0.5],
              }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="relative group w-full max-w-[420px]"
            >
              {/* Electric Blue Multi-Layer Neon Glowing Border Ring with Soft Outer Aura */}
              <div 
                id="hero-portrait-container"
                className="relative rounded-3xl p-[3px] bg-gradient-to-b from-[#3B82F6] via-blue-500/40 to-[#3B82F6]/80 shadow-[0_0_50px_rgba(59,130,246,0.5)] group-hover:shadow-[0_0_70px_rgba(59,130,246,0.75)] transition-shadow duration-500"
              >
                <div className="relative rounded-[22px] overflow-hidden bg-[#0A0E17]">
                  {/* Portrait Image */}
                  {imgFailed ? (
                    <div className="w-full aspect-square bg-gradient-to-br from-[#0F1420] via-[#0B101C] to-[#172554] flex items-center justify-center">
                      <span className="font-heading text-6xl font-bold text-[#3B82F6]">
                        {profile.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  ) : (
                    <img
                      id="hero-profile-image"
                      src={profile.avatarUrl}
                      alt={`${profile.name} - ${profile.title}`}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full aspect-square object-cover object-[50%_35%] filter brightness-[0.88] contrast-[1.08] saturate-[0.82] transition-transform duration-700 group-hover:scale-105"
                    />
                  )}

                  {/* Subtle Cinematic Cool Blue Color-Grade Wash */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-[#0B1F4D]/45 via-transparent to-[#3B82F6]/20 mix-blend-color pointer-events-none" />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/25 via-transparent to-[#050505]/90 pointer-events-none" />

                  {/* High-End Glassmorphic Vignette Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/80 via-transparent to-transparent pointer-events-none" />

                  {/* Subtle Inner Blue Rim Lighting Reflection */}
                  <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-[22px] pointer-events-none" />

                  {/* Profile Bottom Badge Details */}
                  <div className="absolute bottom-4 left-4 right-4 p-3 rounded-xl bg-[#0D1424]/90 backdrop-blur-md border border-[#3B82F6]/30 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] animate-ping" />
                      <div>
                        <p className="text-xs font-bold text-white tracking-wide">{profile.name}</p>
                        <p className="text-[10px] font-mono text-blue-300">Verified Pro Creative</p>
                      </div>
                    </div>
                    <button
                      onClick={handleOpenReel}
                      aria-label="Play showreel demo"
                      className="px-2.5 py-1 rounded-lg bg-[#3B82F6] text-white text-xs font-mono font-medium flex items-center gap-1 hover:bg-blue-400 transition-colors shadow-[0_0_15px_rgba(59,130,246,0.5)]"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Reel</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Floating Orbiting Widget 1: Viral Stats */}
              <motion.div
                animate={{ y: [6, -6, 6] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -top-5 -left-6 hidden sm:flex items-center gap-3 px-4 py-3 rounded-2xl glass-card border border-[#3B82F6]/40 shadow-2xl backdrop-blur-xl"
              >
                <div className="w-9 h-9 rounded-xl bg-[#3B82F6]/20 border border-[#3B82F6]/40 flex items-center justify-center text-[#3B82F6]">
                  <Flame className="w-5 h-5 text-[#3B82F6]" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">12M+ Views</p>
                  <p className="text-[10px] font-mono text-slate-400">Viral Short-Form</p>
                </div>
              </motion.div>

              {/* Floating Orbiting Widget 2: Production Hardware */}
              <motion.div
                animate={{ y: [-6, 6, -6] }}
                transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -bottom-5 -right-6 hidden sm:flex items-center gap-3 px-4 py-3 rounded-2xl glass-card border border-[#3B82F6]/40 shadow-2xl backdrop-blur-xl"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">4K 10-Bit Color</p>
                  <p className="text-[10px] font-mono text-slate-400">DaVinci & Sony Cinema</p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* Scroll Indicator */}
        <div className="flex justify-center mt-16">
          <a
            href="#about"
            aria-label="Scroll to About Section"
            className="flex flex-col items-center gap-2 text-slate-500 hover:text-[#3B82F6] transition-colors"
          >
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
              Explore Portfolio
            </span>
            <div className="w-5 h-8 rounded-full border border-slate-700 flex items-start justify-center p-1">
              <span className="w-1.5 h-2 rounded-full bg-[#3B82F6] animate-pulse" />
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}
