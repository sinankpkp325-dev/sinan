import { useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Film, Palette, Code, Terminal, Cpu, MessageCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import AnimatedCounter from './AnimatedCounter';

export default function About() {
  const { profile } = usePortfolio();
  const [activeTab, setActiveTab] = useState<'all' | 'gear' | 'post' | 'design' | 'code'>('all');

  const gearCategories = {
    gear: {
      title: 'Production & Camera Rig',
      icon: Camera,
      items: [
        { name: 'Sony FX3 Cinema Line', desc: '4K 120p 10-bit 4:2:2 DCI Master' },
        { name: 'Sony A7S III', desc: 'Low-light dual native ISO specialist' },
        { name: 'DJI Ronin RS3 Pro', desc: 'Automated 3-axis tracking gimbal' },
        { name: 'DJI Mavic 3 Cine', desc: 'Apple ProRes 4K aerial cinematography' },
        { name: 'Sigma 24-70 & 85mm Art', desc: 'Ultra-sharp cinema glass' },
        { name: 'Aputure 300D & Nanlite RGB', desc: 'High-CRI precision studio lighting' },
      ],
    },
    post: {
      title: 'Post-Production & Sound',
      icon: Film,
      items: [
        { name: 'DaVinci Resolve Studio', desc: 'Color science & Kodak film emulation' },
        { name: 'Adobe Premiere Pro', desc: 'Non-linear fast timeline editing' },
        { name: 'Adobe After Effects', desc: 'Kinetic typography & visual FX' },
        { name: 'Logic Pro & iZotope RX', desc: 'Granular audio cleanup & sound design' },
      ],
    },
    design: {
      title: 'Poster & Visual Design',
      icon: Palette,
      items: [
        { name: 'Figma', desc: 'Design systems, UI layouts, vector grids' },
        { name: 'Adobe Photoshop', desc: 'Photo manipulation & texture grading' },
        { name: 'Adobe Illustrator', desc: 'Custom vector typography & branding' },
        { name: 'Blender 3D', desc: '3D modeling, mockups & holographic depth' },
      ],
    },
    code: {
      title: 'Web & Engineering Stack',
      icon: Code,
      items: [
        { name: 'React 19 & Next.js 15', desc: 'Component architecture & SSR speed' },
        { name: 'TypeScript', desc: 'Type-safe robust web applications' },
        { name: 'Tailwind CSS', desc: 'Modern utility styling & design tokens' },
        { name: 'Framer Motion', desc: 'Fluid spring physics & micro-interactions' },
      ],
    },
  };

  return (
    <section id="about" className="py-28 relative bg-[#050505] border-t border-slate-800/80">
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
            <Terminal className="w-3.5 h-3.5" />
            <span>01 // ABOUT ME & CRAFT</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Behind The Lens & The Code
          </h2>
          <p className="mt-3 text-slate-400 max-w-2xl text-base sm:text-lg">
            Where futuristic graphic design, viral video psychology, and cutting-edge web development converge.
          </p>
        </motion.div>

        {/* Narrative Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-20">
          {/* Bio Story */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-7 flex flex-col gap-6"
          >
            <div className="glass-card p-6 sm:p-8 rounded-3xl border border-slate-800/80 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
              <h3 className="font-heading text-2xl sm:text-3xl font-bold text-white mb-4 flex flex-wrap items-center gap-3">
                <span>Hello, I'm {profile.name}</span>
                <span className="text-xs px-3 py-1 rounded-full bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/35 font-mono">
                  Creative Technologist
                </span>
              </h3>

              <div className="space-y-4 text-slate-300 leading-relaxed font-light whitespace-pre-line">
                <p>{profile.bio}</p>
              </div>

              {/* Core Creative Values */}
              <div className="mt-8 pt-6 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-[#090D17] border border-slate-800">
                  <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/15 text-[#3B82F6] flex items-center justify-center mb-2">
                    <Film className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-white text-sm">Visual Rhythm</h4>
                  <p className="text-xs text-slate-400 mt-1">Audio-visual sync engineered for viral retention.</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#090D17] border border-slate-800">
                  <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/15 text-[#3B82F6] flex items-center justify-center mb-2">
                    <Palette className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-white text-sm">Futuristic Design</h4>
                  <p className="text-xs text-slate-400 mt-1">Grid discipline, brutalist contrast, and neon aura.</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#090D17] border border-slate-800">
                  <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/15 text-[#3B82F6] flex items-center justify-center mb-2">
                    <Code className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-white text-sm">Modern Engineering</h4>
                  <p className="text-xs text-slate-400 mt-1">React, Next.js, and glassmorphic micro-interactions.</p>
                </div>
              </div>
            </div>

            {/* Quick Contact / Availability Bar */}
            <div className="glass-card p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
                <span className="text-sm font-medium text-slate-200">
                  Available for select freelance & agency commissions
                </span>
              </div>
              <a
                href={profile.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-xs font-mono font-semibold text-[#3B82F6] hover:text-blue-300 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>Quick WhatsApp Chat →</span>
              </a>
            </div>
          </motion.div>

          {/* Stats & Credibility Column */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-5 flex flex-col gap-6"
          >
            {/* Animated Stats Cards */}
            <div className="grid grid-cols-2 gap-4">
              {profile.stats.map((stat, index) => (
                <div
                  key={`${stat.label}-${index}`}
                  className="glass-card p-6 rounded-3xl border border-slate-800 hover:border-[#3B82F6]/40 transition-all group shadow-lg"
                >
                  <span className="text-3xl sm:text-4xl font-heading font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-[#3B82F6] group-hover:scale-105 transition-transform inline-block">
                    <AnimatedCounter
                      end={stat.rawNumber}
                      suffix={stat.suffix}
                      duration={1600 + index * 200}
                    />
                  </span>
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-400 mt-2">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Verified Profile Card */}
            <div className="glass-card p-6 rounded-3xl border border-slate-800 shadow-xl">
              <div className="flex items-center gap-4 mb-4">
                <div className="relative">
                  <img
                    src={profile.avatarUrl}
                    alt={`${profile.name} Portrait`}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-cover object-[50%_30%] filter brightness-[0.9] contrast-[1.08] saturate-[0.85] border-2 border-[#3B82F6] shadow-[0_0_18px_rgba(59,130,246,0.5)]"
                  />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-[#0D1424]" />
                </div>
                <div>
                  <h4 className="font-heading font-bold text-lg text-white">{profile.name}</h4>
                  <p className="text-xs font-mono text-[#3B82F6]">{profile.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{profile.location}</p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-300 pt-3 border-t border-slate-800">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-800/80">
                  <span className="text-slate-400">Instagram Handle</span>
                  <a
                    href={profile.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#3B82F6] hover:underline font-mono"
                  >
                    {profile.handle}
                  </a>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-800/80">
                  <span className="text-slate-400">Direct Email</span>
                  <span className="font-mono text-slate-200">{profile.email}</span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-400">Availability</span>
                  <span className="text-emerald-400 font-mono font-medium">{profile.availabilityStatus}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Gear & Creative Software Stack Showcase */}
        <div className="mt-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-slate-800 gap-4">
            <div>
              <span className="text-xs font-mono text-[#3B82F6] uppercase tracking-wider">
                HARDWARE & SOFTWARE ARSENAL
              </span>
              <h3 className="font-heading text-2xl sm:text-3xl font-bold text-white mt-1">
                Studio Gear & Tech Stack
              </h3>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1 rounded-2xl bg-[#0B0F19] border border-slate-800">
              {(
                [
                  { key: 'all', label: 'All Tech' },
                  { key: 'gear', label: 'Camera & Gear' },
                  { key: 'post', label: 'Post-Production' },
                  { key: 'design', label: 'Poster Design' },
                  { key: 'code', label: 'Web Stack' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    activeTab === tab.key
                      ? 'bg-[#3B82F6] text-white font-semibold shadow-[0_0_15px_rgba(59,130,246,0.45)]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Arsenal Items Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(gearCategories)
              .filter(([key]) => activeTab === 'all' || activeTab === key)
              .flatMap(([, category]) => category.items)
              .map((item, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl glass-card border border-slate-800/80 hover:border-[#3B82F6]/50 transition-all duration-200 group flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h5 className="font-bold text-sm text-white group-hover:text-[#3B82F6] transition-colors">
                      {item.name}
                    </h5>
                    <Cpu className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#3B82F6] transition-colors shrink-0" />
                  </div>
                  <p className="text-xs text-slate-400 mt-2 font-mono">{item.desc}</p>
                </div>
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}
