import { motion } from 'motion/react';
import { Check, Clock, ArrowRight, Sparkles } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

interface ServicesProps {
  onSelectService: (serviceName: string) => void;
}

export default function Services({ onSelectService }: ServicesProps) {
  const { services } = usePortfolio();
  const handleBookService = (title: string) => {
    onSelectService(title);
    const contactElem = document.getElementById('contact');
    if (contactElem) {
      contactElem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="services" className="py-28 relative bg-[#050505] border-t border-slate-800/80">
      {/* Background glow orb */}
      <div className="absolute top-1/3 right-1/4 w-[480px] h-[480px] bg-[#3B82F6]/10 rounded-full blur-[140px] pointer-events-none -z-10" />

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
            <span>02 // SERVICES & CAPABILITIES</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            High-Impact Creative Solutions
          </h2>
          <p className="mt-3 text-slate-400 max-w-2xl text-base sm:text-lg">
            Structured deliverables tailored for creators, consumer brands, agencies, and tech founders looking to command attention.
          </p>
        </motion.div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {services.map((service, index) => (
            <motion.div
              key={service.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: index * 0.08 }}
              whileHover={{ y: -6 }}
              id={`service-card-${service.id}`}
              className="glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 hover:border-[#3B82F6]/60 transition-all duration-300 flex flex-col justify-between group relative overflow-hidden shadow-xl"
            >
              {service.badge && (
                <div className="absolute top-4 right-4 px-3 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#3B82F6] text-white shadow-[0_0_15px_rgba(59,130,246,0.6)]">
                  {service.badge}
                </div>
              )}

              <div>
                <h3 className="font-heading text-xl sm:text-2xl font-bold text-white group-hover:text-[#3B82F6] transition-colors mb-2">
                  {service.title}
                </h3>
                <p className="text-xs font-mono text-[#3B82F6] mb-4">
                  {service.tagline}
                </p>
                <p className="text-sm text-slate-300 mb-6 leading-relaxed font-light">
                  {service.description}
                </p>

                {/* Deliverables Checklist */}
                <div className="space-y-2.5 mb-6 pt-4 border-t border-slate-800">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block mb-2">
                    Key Deliverables:
                  </span>
                  {service.deliverables.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <div className="w-4 h-4 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-2.5 h-2.5" />
                      </div>
                      <span className="text-xs text-slate-200">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-6 border-t border-slate-800">
                {/* Meta details */}
                <div className="flex items-center justify-between text-xs text-slate-400 font-mono mb-4">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>{service.turnaround}</span>
                  </div>
                  <span className="text-slate-300">Fast Turnaround</span>
                </div>

                {/* CTA */}
                <button
                  onClick={() => handleBookService(service.title)}
                  id={`book-service-btn-${service.id}`}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0F1420] hover:bg-[#3B82F6] text-slate-200 hover:text-white text-xs font-bold border border-slate-700 hover:border-[#3B82F6] transition-all duration-200 group-hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] active:scale-95"
                >
                  <span>Request This Service</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Custom Bundles Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="glass-card rounded-3xl p-8 border border-slate-800 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xl"
        >
          <div>
            <span className="text-xs font-mono text-[#3B82F6] uppercase tracking-wider">
              FULL-SPECTRUM COLLABORATIONS
            </span>
            <h4 className="font-heading text-xl sm:text-2xl font-bold text-white mt-1">
              Need an Integrated Package? (Graphic Design + Viral Reels + Web App)
            </h4>
            <p className="text-sm text-slate-300 max-w-2xl mt-1 font-light">
              Save time and maintain creative cohesion across visual identities, high-retention video assets, and web engineering with an integrated retainer or end-to-end launch package.
            </p>
          </div>

          <button
            onClick={() => handleBookService('Custom Multi-Discipline Package')}
            className="px-7 py-4 rounded-xl bg-[#3B82F6] hover:bg-blue-400 text-white font-bold text-sm whitespace-nowrap transition-all shadow-[0_0_25px_rgba(59,130,246,0.4)] active:scale-95"
          >
            Custom Package Inquiry →
          </button>
        </motion.div>
      </div>
    </section>
  );
}
