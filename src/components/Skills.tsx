import { useState } from 'react';
import { motion } from 'motion/react';
import { Video, Smartphone, Film, Palette, Globe, Check, ArrowRight, Zap, Sparkles } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

interface SkillsProps {
  onSelectCategory?: (category: 'all' | 'reels' | 'videos' | 'posters' | 'websites') => void;
}

export default function Skills({ onSelectCategory }: SkillsProps) {
  const { skills } = usePortfolio();
  const [activeSkillId, setActiveSkillId] = useState<string>('');

  const getSkillIcon = (id: string) => {
    switch (id) {
      case 'videography':
        return <Video className="w-6 h-6 text-[#3B82F6]" />;
      case 'reels':
        return <Smartphone className="w-6 h-6 text-[#3B82F6]" />;
      case 'editing':
        return <Film className="w-6 h-6 text-[#3B82F6]" />;
      case 'posters':
        return <Palette className="w-6 h-6 text-[#3B82F6]" />;
      case 'web':
        return <Globe className="w-6 h-6 text-[#3B82F6]" />;
      default:
        return <Sparkles className="w-6 h-6 text-[#3B82F6]" />;
    }
  };

  const getMappedCategory = (id: string): 'all' | 'reels' | 'videos' | 'posters' | 'websites' => {
    switch (id) {
      case 'videography':
      case 'editing':
        return 'videos';
      case 'reels':
        return 'reels';
      case 'posters':
        return 'posters';
      case 'web':
        return 'websites';
      default:
        return 'all';
    }
  };

  const currentSkill = skills.find((s) => s.id === activeSkillId) || skills[0];
  if (!currentSkill) return null;

  const handleJumpToProjects = (id: string) => {
    const category = getMappedCategory(id);
    if (onSelectCategory) {
      onSelectCategory(category);
    }
    const portfolioElem = document.getElementById('portfolio');
    if (portfolioElem) {
      portfolioElem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="skills" className="py-28 relative bg-[#050505] border-t border-slate-800/80">
      {/* Background neon ambient highlight */}
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-96 h-96 bg-[#3B82F6]/10 rounded-full blur-[140px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.6 }}
          className="flex flex-col items-center text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0D1424] border border-[#3B82F6]/30 text-xs font-mono text-[#3B82F6] mb-3">
            <Zap className="w-3.5 h-3.5" />
            <span>04 // CORE CAPABILITIES</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Specialized Skills & Arsenal
          </h2>
          <p className="mt-3 text-slate-400 max-w-2xl text-base sm:text-lg">
            Mastery across the complete visual production pipeline — from high-frame-rate cinematography to viral retention editing and scalable web applications.
          </p>
        </motion.div>

        {/* 5 Skills Interactive Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 mb-10">
          {skills.map((skill, index) => {
            const isActive = skill.id === currentSkill.id;
            return (
              <motion.button
                key={skill.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.4, delay: index * 0.07 }}
                whileHover={{ y: -4 }}
                onClick={() => setActiveSkillId(skill.id)}
                id={`skill-tab-${skill.id}`}
                className={`p-5 rounded-2xl text-left transition-all duration-300 flex flex-col justify-between relative overflow-hidden group shadow-lg ${
                  isActive
                    ? 'bg-[#0B101C] border-2 border-[#3B82F6] shadow-[0_0_30px_rgba(59,130,246,0.3)]'
                    : 'glass-card border border-slate-800 hover:border-slate-700 hover:bg-[#0D1322]/80'
                }`}
              >
                {isActive && (
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-[#3B82F6]/25 to-transparent pointer-events-none" />
                )}

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-[#050810] border border-slate-800 flex items-center justify-center group-hover:scale-105 transition-transform">
                      {getSkillIcon(skill.id)}
                    </div>
                    <span className="text-xs font-mono font-bold text-[#3B82F6]">
                      {skill.level}%
                    </span>
                  </div>

                  <h3 className="font-heading font-bold text-lg text-white mb-1">
                    {skill.name}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    {skill.badgeText}
                  </p>
                </div>

                {/* Animated Level Bar */}
                <div className="mt-6 pt-3 border-t border-slate-800">
                  <div className="w-full h-1.5 rounded-full bg-[#050810] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-[#3B82F6] transition-all duration-1000 shadow-[0_0_8px_rgba(59,130,246,0.5)]"
                      style={{ width: `${skill.level}%` }}
                    />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Selected Skill In-Depth Focus Panel */}
        <motion.div
          key={currentSkill.id}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="glass-card p-6 sm:p-10 rounded-3xl border border-slate-800 shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#3B82F6]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            {/* Details Left */}
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3 mb-3">
                <span className="px-3 py-1 rounded-full text-xs font-mono bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/30">
                  {currentSkill.experience} Experience
                </span>
                <span className="text-xs font-mono text-slate-400 uppercase">
                  {currentSkill.category}
                </span>
              </div>

              <h3 className="font-heading text-2xl sm:text-4xl font-bold text-white mb-4">
                {currentSkill.name}
              </h3>

              <p className="text-slate-300 text-base sm:text-lg leading-relaxed mb-6 font-light">
                {currentSkill.description}
              </p>

              {/* Highlights Checklist */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                {currentSkill.highlights.map((highlight, index) => (
                  <div key={index} className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3" />
                    </div>
                    <span className="text-sm text-slate-200">{highlight}</span>
                  </div>
                ))}
              </div>

              {/* Tools Chips */}
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2.5">
                  Industry Standard Tools Utilized:
                </p>
                <div className="flex flex-wrap gap-2">
                  {currentSkill.tools.map((tool, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-xl bg-[#090D17] border border-slate-800 text-xs font-medium text-slate-300 hover:text-white hover:border-[#3B82F6]/50 transition-colors"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Action Right */}
            <div className="lg:col-span-5 flex flex-col justify-center items-center lg:items-end">
              <div className="w-full max-w-sm p-6 rounded-3xl bg-[#080C16] border border-slate-800 flex flex-col items-center text-center shadow-xl">
                <div className="w-16 h-16 rounded-2xl bg-[#3B82F6]/15 border border-[#3B82F6]/40 flex items-center justify-center mb-4 text-[#3B82F6] shadow-[0_0_25px_rgba(59,130,246,0.3)]">
                  {getSkillIcon(currentSkill.id)}
                </div>

                <h4 className="font-heading font-bold text-lg text-white mb-1">
                  See {currentSkill.name} In Action
                </h4>
                <p className="text-xs text-slate-400 mb-6 font-light">
                  Explore client projects, case studies, and live deliverables demonstrating this skill.
                </p>

                <button
                  onClick={() => handleJumpToProjects(currentSkill.id)}
                  id="skills-jump-portfolio-btn"
                  className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#3B82F6] hover:bg-blue-400 text-white font-bold text-sm transition-all shadow-[0_0_20px_rgba(59,130,246,0.35)] active:scale-95"
                >
                  <span>View Matching Projects</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
