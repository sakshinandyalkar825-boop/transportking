import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  MapPin,
  Zap,
} from 'lucide-react';

interface HeroProps {
  onSearchTrucks?: (searchParams: any) => void;
  onOpenPartner: () => void;
  onOpenBooking: () => void;
  isVisible?: boolean;
}

// Dynamic Rotating Texts with labels for clean slide & indicator animation
const PUNCHLINES = [
  { text: 'Find Verified Loads.', label: 'Verified Loads' },
  { text: 'Direct Driver Connect.', label: 'Driver Connect' },
  { text: 'Fast Pan-India Dispatch.', label: 'Fast Dispatch' },
];

export const Hero: React.FC<HeroProps> = ({
  onOpenPartner,
  onOpenBooking,
  isVisible = true,
}) => {
  const [punchlineIndex, setPunchlineIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Ensure video always plays immediately when visible without displaying any fallback image
  useEffect(() => {
    if (isVisible && videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, [isVisible]);

  // Clean, Full-Text Slide Animation (3.5s display, snappy 220ms smooth transition)
  useEffect(() => {
    const intervalTimer = setInterval(() => {
      // Trigger smooth exit
      setIsTransitioning(true);
      setTimeout(() => {
        setPunchlineIndex((prev) => (prev + 1) % PUNCHLINES.length);
        // Trigger smooth entrance
        setIsTransitioning(false);
      }, 220);
    }, 3500);

    return () => clearInterval(intervalTimer);
  }, []);

  // Allow clicking indicator pills to jump directly to specific punchline
  const handleSelectPunchline = (idx: number) => {
    if (idx === punchlineIndex || isTransitioning) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setPunchlineIndex(idx);
      setIsTransitioning(false);
    }, 180);
  };

  return (
    <section
      id="hero"
      className="relative pt-8 pb-12 sm:py-12 md:py-14 lg:py-10 min-h-[470px] sm:min-h-[540px] md:min-h-[600px] lg:min-h-[calc(100vh-80px)] flex flex-col justify-center items-center bg-slate-950 border-b border-slate-900 scroll-mt-20 overflow-hidden"
    >
      {/* =========================================================================
          CRYSTAL-CLEAR, HIGH-DEFINITION VIDEO (RESPONSIVE FULL-BLEED ON ALL RATIOS)
          ========================================================================= */}
      <div className="absolute inset-0 z-0 bg-slate-950 overflow-hidden">
        <div className="relative w-full h-full">
          <video
            ref={videoRef}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="w-full h-full object-cover object-[58%_center] sm:object-center lg:scale-[1.06] lg:origin-top-left"
            style={{
              filter: 'contrast(1.06) brightness(1.03) saturate(1.08)',
            }}
          >
            <source src="/videos/hero-truck.mp4?v=4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>

          {/* Soft mobile & tablet edge blending for crisp text contrast */}
          <div className="lg:hidden absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/35 to-slate-950/85 pointer-events-none" />
        </div>

        {/* Minimal feathering at the very top edge behind navbar and bottom border */}
        <div className="hidden lg:block absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-black/40 to-transparent pointer-events-none" />
        <div className="hidden lg:block absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
      </div>

      {/* =========================================================================
          HERO CONTENT DIRECTLY ON VIDEO
          ========================================================================= */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 w-full text-center my-auto">
        {/* Subtle Ambient Contrast Halo for Crystal-Clear Text Visibility on any Video Frame */}
        <div className="absolute inset-x-2 sm:inset-x-8 -top-6 -bottom-6 bg-slate-950/45 blur-3xl rounded-full pointer-events-none -z-10" />

        {/* Bold, Elegant Typography with Coordinated Animations on Both Lines */}
        <h1 className="text-3xl sm:text-5xl md:text-7xl font-black text-white tracking-tight leading-[1.15] sm:leading-[1.1] drop-shadow-[0_4px_24px_rgba(0,0,0,0.98)] select-none">
          {/* Top Line: Book Trucks with Continuous Radiant Shine Sweep & Gentle Float */}
          <span className="block mb-1 sm:mb-2 animate-float-gentle">
            <span className="animate-shine-sweep inline-block drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
              Book Trucks
            </span>
            <span className="text-emerald-400 inline-block animate-pulse ml-0.5 drop-shadow-[0_0_16px_#34d399]">
              .
            </span>
          </span>

          {/* Bottom Line: Clean, Complete, Crystal-Clear Rotating Punchline with Smooth Slide & Fade */}
          <span className="relative inline-flex items-center justify-center min-h-[1.25em] w-full overflow-hidden py-0.5">
            <span
              className={`inline-block text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-200 to-emerald-300 drop-shadow-[0_2px_16px_rgba(16,185,129,0.6)] transition-all duration-250 ease-out transform ${
                isTransitioning
                  ? 'opacity-20 -translate-y-3 scale-98'
                  : 'opacity-100 translate-y-0 scale-100'
              }`}
            >
              {PUNCHLINES[punchlineIndex].text}
            </span>
          </span>
        </h1>

        {/* Dynamic Interactive Punchline Indicator Badges */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-1.5 sm:gap-2 mt-3 sm:mt-4 mb-2 w-full">
          {PUNCHLINES.map((item, idx) => (
            <button
              key={idx}
              onClick={() => handleSelectPunchline(idx)}
              className={`px-2 min-[375px]:px-2.5 sm:px-3 py-1 rounded-full text-[9.5px] min-[375px]:text-[10.5px] sm:text-xs font-semibold transition-all duration-300 flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-md ${
                punchlineIndex === idx
                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/70 shadow-[0_0_16px_rgba(52,211,153,0.4)] scale-[1.02] sm:scale-105 font-bold'
                  : 'bg-slate-950/70 text-slate-300 border border-white/15 hover:border-white/35 hover:text-white'
              }`}
            >
              <span
                className={`w-1 h-1 min-[375px]:w-1.5 min-[375px]:h-1.5 rounded-full shrink-0 transition-colors ${
                  punchlineIndex === idx ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                }`}
              />
              {item.label}
            </button>
          ))}
        </div>

        {/* Unified, High-Impact Subtitle with High-Contrast Clarity */}
        <p className="mt-3.5 sm:mt-4 text-sm sm:text-lg text-slate-100 max-w-2xl mx-auto font-medium leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
          Direct connect with <strong className="text-white font-bold">12,500+ Verified Truck Owners</strong> across Maharashtra, Gujarat & Pan-India corridors.
        </p>

        {/* Direct Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-3.5 mt-5 sm:mt-6 mb-6 sm:mb-7 max-w-md sm:max-w-none mx-auto">
          <button
            onClick={onOpenBooking}
            className="group w-full sm:w-auto px-7 sm:px-9 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm sm:text-base shadow-2xl shadow-emerald-500/40 transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-95 transform hover:-translate-y-0.5"
          >
            <Truck className="w-5 h-5 text-slate-950 shrink-0" />
            <span>Book a Verified Truck</span>
            <ArrowRight className="w-5 h-5 text-slate-950 stroke-[3] group-hover:translate-x-1 transition-transform shrink-0" />
          </button>

          <button
            onClick={onOpenPartner}
            className="w-full sm:w-auto px-6 sm:px-7 py-3.5 rounded-xl bg-slate-950/70 hover:bg-slate-900/90 border border-white/40 hover:border-emerald-400 text-white font-bold text-sm sm:text-base transition-all shadow-xl backdrop-blur-md cursor-pointer active:scale-95 text-center"
          >
            Join as Driver
          </button>
        </div>

        {/* Trust & Verification High-Impact Micro-Cards */}
        <div className="grid grid-cols-1 min-[350px]:grid-cols-3 gap-1.5 sm:gap-2.5 p-1.5 sm:p-2.5 rounded-2xl bg-slate-950/80 backdrop-blur-md border border-white/20 shadow-2xl max-w-2xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-2 sm:py-1.5 rounded-xl bg-white/5 border border-white/5 text-center sm:text-left">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10.5px] sm:text-xs font-bold text-white leading-tight">100% Verified</div>
              <div className="text-[9px] sm:text-[10px] text-slate-300 leading-tight mt-0.5 sm:mt-0">Aadhaar & RC KYC</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-2 sm:py-1.5 rounded-xl bg-white/5 border border-white/5 text-center sm:text-left">
            <Zap className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10.5px] sm:text-xs font-bold text-white leading-tight">Live Telematics</div>
              <div className="text-[9px] sm:text-[10px] text-slate-300 leading-tight mt-0.5 sm:mt-0">24/7 GPS Tracking</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-2 sm:py-1.5 rounded-xl bg-white/5 border border-white/5 text-center sm:text-left">
            <MapPin className="w-4 h-4 text-teal-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10.5px] sm:text-xs font-bold text-white leading-tight">Pan-India</div>
              <div className="text-[9px] sm:text-[10px] text-slate-300 leading-tight mt-0.5 sm:mt-0">Instant Dispatch</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
