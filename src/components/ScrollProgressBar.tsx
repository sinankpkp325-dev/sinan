import { motion, useScroll, useSpring } from 'motion/react';

export default function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <div
      id="scroll-progress-container"
      className="fixed top-0 left-0 right-0 z-[100] h-[2.5px] pointer-events-none bg-slate-900/30"
    >
      <motion.div
        id="scroll-progress-bar"
        className="h-full bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#38BDF8] origin-left shadow-[0_0_10px_rgba(59,130,246,0.85)]"
        style={{ scaleX }}
      />
    </div>
  );
}
