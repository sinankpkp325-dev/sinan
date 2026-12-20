import { ArrowUp, Instagram, MessageCircle, Mail } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

export default function Footer() {
  const { profile } = usePortfolio();
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="site-footer" className="bg-[#050505] border-t border-slate-800 text-slate-400 text-xs py-14 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-12 border-b border-slate-800/80 items-start">
          {/* Col 1: Brand & Tagline */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#0B101C] border border-slate-800 flex items-center justify-center text-white font-heading font-black text-base shadow-[0_0_12px_rgba(59,130,246,0.3)]">
                S
              </div>
              <span className="font-heading font-bold text-xl text-white tracking-tight">
                {profile.name.toUpperCase()}
              </span>
            </div>
            <p className="text-slate-300 font-medium text-sm">
              {profile.title}
            </p>
            <p className="text-xs text-slate-400 max-w-sm leading-relaxed font-light">
              Elevating brands through high-retention video editing, cinematic videography, Swiss poster layouts, and modern web applications.
            </p>
          </div>

          {/* Col 2: Navigation Links */}
          <div className="md:col-span-3 flex flex-col gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-slate-300 font-bold mb-1">
              Navigation
            </span>
            <a href="#about" className="hover:text-[#3B82F6] transition-colors py-0.5">About Muhammed Sinan</a>
            <a href="#services" className="hover:text-[#3B82F6] transition-colors py-0.5">Freelance Services</a>
            <a href="#portfolio" className="hover:text-[#3B82F6] transition-colors py-0.5">Selected Portfolio</a>
            <a href="#skills" className="hover:text-[#3B82F6] transition-colors py-0.5">Core Skills & Tools</a>
            <a href="#contact" className="hover:text-[#3B82F6] transition-colors py-0.5">Contact & Quotes</a>
          </div>

          {/* Col 3: Direct Channels */}
          <div className="md:col-span-4 flex flex-col gap-3">
            <span className="font-mono text-xs uppercase tracking-wider text-slate-300 font-bold mb-1">
              Connect Directly
            </span>
            <div className="flex flex-col gap-2">
              <a
                href={profile.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-[#3B82F6] transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#3B82F6]" />
                <span>Instagram: {profile.handle}</span>
              </a>

              <a
                href={profile.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-emerald-400 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>WhatsApp Direct Chat</span>
              </a>

              <a
                href={`mailto:${profile.email}`}
                className="flex items-center gap-2 hover:text-[#3B82F6] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#3B82F6]" />
                <span>{profile.email}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom copyright & Back to top */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-slate-500 text-xs font-light">
            © {new Date().getFullYear()} {profile.name}. All rights reserved. Crafted with ultra-dark aesthetics & electric blue precision.
          </p>

          <button
            onClick={scrollToTop}
            id="footer-back-to-top"
            aria-label="Back to top"
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#0B101C] hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors text-xs"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
