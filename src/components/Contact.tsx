import { useState, FormEvent } from 'react';
import { motion } from 'motion/react';
import { 
  Instagram, 
  MessageCircle, 
  Mail, 
  Copy, 
  Check, 
  Send, 
  ArrowUpRight, 
  Sparkles, 
  Clock, 
  CheckCircle2,
  ChevronDown
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { submitContactMessage } from '../services/portfolioService';
import { formatErrorMessage } from '../lib/validation';

interface ContactProps {
  preselectedService?: string;
}

export default function Contact({ preselectedService }: ContactProps) {
  const { profile, services, faqs } = usePortfolio();
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    service: preselectedService || services[0]?.title || 'Viral Reel & Short-Form Content',
    budget: '$500 - $1,500',
    message: '',
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  // Update service if prop changes
  if (preselectedService && formData.service !== preselectedService && !formData.name) {
    setFormData((prev) => ({ ...prev, service: preselectedService }));
  }

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(profile.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      await submitContactMessage({
        name: formData.name,
        email: formData.email,
        service: formData.service,
        budget: formData.budget,
        message: formData.message,
      });
      setIsSubmitted(true);
    } catch (err) {
      setSubmitError(formatErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const generateWhatsAppUrl = () => {
    const cleanPhone = (profile.whatsappNumber || '').replace(/[^\d]/g, '');
    const text = encodeURIComponent(
      `Hi ${profile.name}! My name is ${formData.name || 'there'}.\n` +
      `I'm interested in: ${formData.service}.\n` +
      `Estimated budget: ${formData.budget}.\n` +
      `Project details: ${formData.message || 'I would like to discuss an upcoming project.'}`
    );
    return cleanPhone ? `https://wa.me/${cleanPhone}?text=${text}` : `https://wa.me/?text=${text}`;
  };

  return (
    <section id="contact" className="py-28 relative bg-[#050505] border-t border-slate-800/80">
      {/* Glow highlight */}
      <div className="absolute bottom-10 left-1/3 w-[500px] h-[500px] bg-[#3B82F6]/10 rounded-full blur-[160px] pointer-events-none -z-10" />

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
            <span>05 // INITIATE COLLABORATION</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Let's Create Something Cinematic
          </h2>
          <p className="mt-3 text-slate-400 max-w-2xl text-base sm:text-lg">
            Have viral reels to produce, graphic posters to craft, or a modern web application to build? Let's connect directly.
          </p>
        </motion.div>

        {/* 3 Main Direct Channels Required by User */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {/* 1. Instagram */}
          <motion.a
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.05 }}
            whileHover={{ y: -6 }}
            href={profile.instagram}
            target="_blank"
            rel="noopener noreferrer"
            id="contact-instagram-card"
            className="glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 hover:border-[#3B82F6] transition-all duration-300 group flex flex-col justify-between hover:shadow-[0_0_30px_rgba(59,130,246,0.25)]"
          >
            <div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-600 to-amber-500 flex items-center justify-center text-white mb-6 shadow-lg group-hover:scale-105 transition-transform">
                <Instagram className="w-7 h-7" />
              </div>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Official Instagram
              </span>
              <h3 className="font-heading font-bold text-xl text-white mt-1 group-hover:text-[#3B82F6] transition-colors">
                {profile.handle}
              </h3>
              <p className="text-xs text-slate-400 mt-2 font-light">
                Follow behind-the-scenes, daily video cuts, color grading breakdowns, and DM directly.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs font-bold text-[#3B82F6]">
              <span>Visit Instagram Profile</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </div>
          </motion.a>

          {/* 2. WhatsApp Button / Card */}
          <motion.a
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.15 }}
            whileHover={{ y: -6 }}
            href={profile.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            id="contact-whatsapp-card"
            className="glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 hover:border-emerald-400 transition-all duration-300 group flex flex-col justify-between hover:shadow-[0_0_30px_rgba(52,211,153,0.25)]"
          >
            <div>
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mb-6 shadow-lg group-hover:scale-105 transition-transform">
                <MessageCircle className="w-7 h-7" />
              </div>
              <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                Instant Messaging
              </span>
              <h3 className="font-heading font-bold text-xl text-white mt-1 group-hover:text-emerald-400 transition-colors">
                WhatsApp Direct
              </h3>
              <p className="text-xs text-slate-400 mt-2 font-light">
                Fastest channel for project quotes, brief reviews, quick turnarounds, and voice notes.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs font-bold text-emerald-400">
              <span>Start WhatsApp Chat</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </div>
          </motion.a>

          {/* 3. Email Contact Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.25 }}
            whileHover={{ y: -6 }}
            id="contact-email-card"
            className="glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 hover:border-[#3B82F6] transition-all duration-300 group flex flex-col justify-between hover:shadow-[0_0_30px_rgba(59,130,246,0.25)]"
          >
            <div>
              <div className="w-14 h-14 rounded-2xl bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-[#3B82F6] flex items-center justify-center mb-6 shadow-lg group-hover:scale-105 transition-transform">
                <Mail className="w-7 h-7" />
              </div>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Direct Email
              </span>
              <h3 className="font-heading font-bold text-lg text-white mt-1 break-all">
                {profile.email}
              </h3>
              <p className="text-xs text-slate-400 mt-2 font-light">
                Send formal project briefs, agency NDAs, contracts, or Google Drive asset folders.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800 flex items-center gap-2">
              <button
                onClick={handleCopyEmail}
                id="contact-copy-email-btn"
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#090D17] hover:bg-slate-800 text-xs font-medium text-slate-200 border border-slate-800 transition-colors"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-semibold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>Copy Address</span>
                  </>
                )}
              </button>

              <a
                href={`mailto:${profile.email}`}
                id="contact-mailto-btn"
                className="p-2.5 rounded-xl bg-[#3B82F6] hover:bg-blue-400 text-white transition-colors"
                aria-label="Open mail client"
              >
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </motion.div>
        </div>

        {/* Interactive Inquiry Form & Fast Booking Console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-20">
          {/* Left: Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 glass-card p-6 sm:p-10 rounded-3xl border border-slate-800 shadow-2xl"
          >
            <h3 className="font-heading text-2xl font-bold text-white mb-2">
              Send a Project Inquiry
            </h3>
            <p className="text-xs text-slate-400 mb-8 font-light">
              Fill out this quick form. You can submit directly or forward directly to WhatsApp with one click!
            </p>

            {isSubmitted ? (
              <div className="p-8 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-center animate-in fade-in">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                <h4 className="font-heading font-bold text-xl text-white mb-1">
                  Inquiry Received!
                </h4>
                <p className="text-xs text-slate-300 mb-6 font-light">
                  Thank you, {formData.name || 'Friend'}. I will review your project requirements for "{formData.service}" and respond within 12 hours.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={generateWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-all shadow-lg"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Also Send to WhatsApp Directly</span>
                  </a>
                  <button
                    onClick={() => {
                      setIsSubmitted(false);
                      setFormData({
                        name: '',
                        email: '',
                        service: services[0]?.title || 'Viral Reel & Short-Form Content',
                        budget: '$500 - $1,500',
                        message: '',
                      });
                    }}
                    className="px-4 py-3 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-medium border border-slate-700"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex Morgan"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      id="contact-input-name"
                      className="w-full px-4 py-3 rounded-xl bg-[#090D17] border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#3B82F6] transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Your Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="alex@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      id="contact-input-email"
                      className="w-full px-4 py-3 rounded-xl bg-[#090D17] border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#3B82F6] transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Primary Service Needed
                    </label>
                    <select
                      value={formData.service}
                      onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                      id="contact-select-service"
                      className="w-full px-4 py-3 rounded-xl bg-[#090D17] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#3B82F6] transition-colors"
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.title}>
                          {s.title}
                        </option>
                      ))}
                      <option value="Custom Multi-Discipline Package">Custom Multi-Discipline Package</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Estimated Budget (USD)
                    </label>
                    <select
                      value={formData.budget}
                      onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                      id="contact-select-budget"
                      className="w-full px-4 py-3 rounded-xl bg-[#090D17] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#3B82F6] transition-colors"
                    >
                      <option value="< $500">&lt; $500 (Quick Reel / Poster)</option>
                      <option value="$500 - $1,500">$500 - $1,500 (Small Campaign)</option>
                      <option value="$1,500 - $3,500">$1,500 - $3,500 (Production Shoot / Web)</option>
                      <option value="$3,500+">$3,500+ (Comprehensive Brand Suite)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Project Details & Scope
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe your vision, references, timeline, deliverables, or links to raw footage/briefs..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    id="contact-input-message"
                    className="w-full px-4 py-3 rounded-xl bg-[#090D17] border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#3B82F6] transition-colors resize-none"
                  />
                </div>

                {submitError && (
                  <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200">
                    {submitError}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    id="contact-submit-btn"
                    className="w-full sm:flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#3B82F6] hover:bg-blue-400 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm transition-all shadow-[0_0_20px_rgba(59,130,246,0.35)] active:scale-95"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSubmitting ? 'Sending Inquiry...' : 'Submit Inquiry'}</span>
                  </button>

                  <a
                    href={generateWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    id="contact-instant-whatsapp-btn"
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 font-bold text-sm border border-emerald-500/40 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Send via WhatsApp</span>
                  </a>
                </div>
              </form>
            )}
          </motion.div>

          {/* Right: Availability & Work Process */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5 flex flex-col gap-6"
          >
            <div className="glass-card p-6 sm:p-8 rounded-3xl border border-slate-800">
              <h4 className="font-heading font-bold text-lg text-white mb-4 flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#3B82F6]" />
                <span>Working Availability</span>
              </h4>

              <div className="space-y-3 text-xs text-slate-300">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-slate-400">Current Status</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    {profile.availabilityStatus}
                  </span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-slate-400">Timezone</span>
                  <span className="font-mono text-slate-200">{profile.timezone}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-slate-400">Response Speed</span>
                  <span className="text-[#3B82F6] font-bold">{profile.responseSpeed}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Collaboration Style</span>
                  <span className="text-slate-200">{profile.collaborationStyle}</span>
                </div>
              </div>
            </div>

            {/* Client Guarantee Pill */}
            <div className="glass-card p-6 rounded-3xl border border-slate-800 flex items-start gap-4">
              <div className="w-10 h-10 rounded-2xl bg-[#3B82F6]/15 text-[#3B82F6] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h5 className="font-bold text-sm text-white mb-1">
                  100% Quality & Refinement Guarantee
                </h5>
                <p className="text-xs text-slate-400 leading-relaxed font-light">
                  Every project includes structured revision rounds until visual pacing, sound design, color grades, and digital layouts align seamlessly with your standards.
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Section FAQ Accordion */}
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <h4 className="font-heading font-bold text-2xl text-white">
              Frequently Asked Questions
            </h4>
            <p className="text-xs text-slate-400 mt-1 font-light">
              Everything you need to know about rates, turnaround timelines, and deliverables.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={faq.id}
                  className="glass-card rounded-2xl border border-slate-800 overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between text-left text-sm font-semibold text-white hover:text-[#3B82F6] transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#3B82F6] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-4 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-800/80 pt-3 animate-in fade-in font-light">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
