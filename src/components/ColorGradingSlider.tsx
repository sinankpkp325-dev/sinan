import { useState, useRef, MouseEvent, TouchEvent } from 'react';
import { Sliders, Sparkles } from 'lucide-react';

interface ColorGradingSliderProps {
  beforeImage: string;
  afterImage: string;
  title: string;
  subtitle?: string;
}

export default function ColorGradingSlider({
  beforeImage,
  afterImage,
  title,
  subtitle,
}: ColorGradingSliderProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    handleMove(e.clientX);
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      handleMove(e.touches[0].clientX);
    }
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#38BDF8]" />
          <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
            {title}
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          Drag slider to compare grade
        </span>
      </div>

      <div
        ref={containerRef}
        onMouseDown={() => setIsDragging(true)}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
        className="relative w-full aspect-video rounded-2xl overflow-hidden cursor-ew-resize select-none border border-slate-700/80 shadow-2xl bg-slate-950"
      >
        {/* "After" / Fully Color Graded Image (Full background) */}
        <img
          src={afterImage}
          alt="After color grade"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* "Before" / Flat Log Image (Clipped) */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ width: `${sliderPosition}%` }}
        >
          <img
            src={beforeImage}
            alt="Before color grade (Raw Log)"
            className="absolute inset-0 w-full h-full object-cover max-w-none pointer-events-none"
            style={{
              width: containerRef.current ? `${containerRef.current.clientWidth}px` : '100%',
              filter: 'contrast(85%) saturate(55%)',
            }}
          />
        </div>

        {/* Divider Bar & Handle */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-[#38BDF8] pointer-events-none"
          style={{ left: `${sliderPosition}%` }}
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[#0F172A] border-2 border-[#38BDF8] text-[#38BDF8] flex items-center justify-center shadow-[0_0_15px_#38BDF8]">
            <Sliders className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Badges */}
        <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-slate-900/80 backdrop-blur-md border border-slate-700 text-[10px] font-mono uppercase tracking-wider text-slate-300 pointer-events-none">
          Flat S-Log3 (Raw)
        </div>
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-slate-900/80 backdrop-blur-md border border-[#38BDF8]/40 text-[10px] font-mono uppercase tracking-wider text-[#38BDF8] pointer-events-none flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          DaVinci Resolve Grade
        </div>

        {subtitle && (
          <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-slate-950/80 backdrop-blur-md text-xs text-white border border-slate-800">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
