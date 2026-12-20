import { motion } from 'motion/react';
import { Star, MessageSquareQuote, Sparkles } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

export default function Testimonials() {
  const { testimonials } = usePortfolio();
  return (
    <section id="testimonials" className="py-28 relative bg-[#050505] border-t border-slate-800/80">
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
            <Sparkles className="w-3.5 h-3.5" />
            <span>ENDORSEMENTS // REVIEWS</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Trusted by Brands & Creative Teams
          </h2>
          <p className="mt-3 text-slate-400 max-w-2xl text-base sm:text-lg">
            Real feedback from collaborators across streetwear labels, commercial campaigns, sound stages, and digital agencies.
          </p>
        </motion.div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, index) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -6 }}
              className="glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 hover:border-[#3B82F6]/50 transition-all duration-300 flex flex-col justify-between hover:shadow-[0_0_25px_rgba(59,130,246,0.15)]"
            >
              <div>
                {/* Rating stars & quote icon */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex gap-1 text-amber-400">
                    {[...Array(t.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <MessageSquareQuote className="w-6 h-6 text-[#3B82F6]/60" />
                </div>

                <p className="text-sm text-slate-200 leading-relaxed italic mb-6 font-light">
                  "{t.quote}"
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={t.avatar}
                    alt={t.name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-700"
                  />
                  <div>
                    <h4 className="font-bold text-sm text-white">{t.name}</h4>
                    <p className="text-xs text-slate-400">
                      {t.role}, <span className="text-[#3B82F6]">{t.company}</span>
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-[#0E1526] text-slate-400 border border-slate-800">
                  {t.projectType}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
