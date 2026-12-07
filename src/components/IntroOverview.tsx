import React, { useState, useEffect, useRef } from 'react';
import {
  Smartphone,
  ShieldCheck,
  Truck,
  Wifi,
  Battery,
  Signal,
  ChevronDown,
  CheckCircle2,
  User,
  Sparkles,
  Phone,
  MessageSquare,
  FileText,
} from 'lucide-react';

export const IntroOverview: React.FC = () => {
  // Accordion and slide state
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const parallaxRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  // Replayable scroll-triggered entrance (NO unobserve — replays every visit)
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      node?.classList.add('is-visible');
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.remove('is-visible');
          void node.offsetWidth;
          node.classList.add('is-visible');
        } else {
          node.classList.remove('is-visible');
        }
      },
      { threshold: 0.02 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Desktop 3D parallax over the phone cluster (zero React re-renders via CSS vars)
  const handleClusterMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = parallaxRef.current;
    if (!el) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1 .. 1
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2; // -1 .. 1

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--app-tilt-x', `${(-ny * 3).toFixed(2)}deg`);
      el.style.setProperty('--app-tilt-y', `${(nx * 3).toFixed(2)}deg`);
      el.style.setProperty('--app-px', nx.toFixed(3));
      el.style.setProperty('--app-py', ny.toFixed(3));
    });
  };

  const handleClusterMouseLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = parallaxRef.current;
    if (!el) return;
    el.style.setProperty('--app-tilt-x', '0deg');
    el.style.setProperty('--app-tilt-y', '0deg');
    el.style.setProperty('--app-px', '0');
    el.style.setProperty('--app-py', '0');
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  // Auto-cycle through mobile screens and accordion every 3.8 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => {
        const next = (prev + 1) % 4;
        setOpenIndex(next);
        return next;
      });
    }, 3800);
    return () => clearInterval(timer);
  }, []);

  const toggleAccordion = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
    setActiveSlide(idx);
  };

  const features = [
    {
      title: 'Manage Freight Loads',
      description: 'Post and manage your shipments on the go.',
    },
    {
      title: 'Find Verified Trucks',
      description: 'Filter trucks by tonnage, route, and rating.',
    },
    {
      title: 'Track Active Trips',
      description: 'Track your trips and access bilty receipts.',
    },
    {
      title: 'Direct Driver Connect',
      description: 'Call or WhatsApp drivers directly — no markup.',
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="mobile-app"
      className="py-10 sm:py-6 lg:py-7 min-h-0 lg:min-h-[calc(100vh-80px)] flex flex-col justify-center bg-gradient-to-br from-[#f2faf6] via-[#fafdfb] to-[#e6f7ef] border-b border-slate-200/90 scroll-mt-20 relative overflow-hidden"
    >
      <style>{`
        /* Scoped exclusively to #mobile-app ("Everything you need, on your phone.") */
        @keyframes appTbLeftReveal {
          0% {
            opacity: 0;
            transform: translate3d(0, 20px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes appTbCenterPhoneReveal {
          0% {
            opacity: 0;
            transform: translate3d(0, 28px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes appTbLeftPhoneFan {
          0% {
            opacity: 0;
            transform: translate3d(68px, 16px, 0) rotate(0deg) scale(0.95);
          }
          100% {
            opacity: 0.8;
            transform: translate3d(0, 0, 0) rotate(-6deg) scale(1);
          }
        }

        @keyframes appTbRightPhoneFan {
          0% {
            opacity: 0;
            transform: translate3d(-68px, 16px, 0) rotate(0deg) scale(0.95);
          }
          100% {
            opacity: 0.8;
            transform: translate3d(0, 0, 0) rotate(6deg) scale(1);
          }
        }

        @keyframes appTbBadgePop {
          0% {
            opacity: 0;
            transform: scale(0.9) translate3d(0, 8px, 0);
          }
          100% {
            opacity: 1;
            transform: scale(1) translate3d(0, 0, 0);
          }
        }

        @keyframes appTbBadgeFloat {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(0, -6px, 0);
          }
        }

        @keyframes appTbTelematicsRadar {
          0% {
            transform: scale(1);
            opacity: 0.65;
          }
          75%, 100% {
            transform: scale(1.65);
            opacity: 0;
          }
        }

        @keyframes appTbActiveTruckGlow {
          0%, 100% {
            opacity: 0.35;
            transform: scale(0.98);
          }
          50% {
            opacity: 0.95;
            transform: scale(1.04);
          }
        }

        @keyframes appTbProgressPulse {
          0% {
            transform: translate3d(-110%, 0, 0);
            opacity: 0;
          }
          20% {
            opacity: 0.95;
          }
          80% {
            opacity: 0.95;
          }
          100% {
            transform: translate3d(260%, 0, 0);
            opacity: 0;
          }
        }

        @keyframes appTbSlideCrossfade {
          0% {
            opacity: 0;
            transform: translate3d(0, 6px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes appTbMatrixBreathe {
          0% {
            opacity: 0.4;
          }
          100% {
            opacity: 0.85;
          }
        }

        /* 1. Scroll-triggered entrance initial states */
        #mobile-app .app-tb-left-item,
        #mobile-app .app-tb-center-phone-reveal,
        #mobile-app .app-tb-side-phone-left,
        #mobile-app .app-tb-side-phone-right,
        #mobile-app .app-tb-badge-pop {
          opacity: 0;
          will-change: transform, opacity;
        }

        #mobile-app .app-tb-left-item {
          transform: translate3d(0, 20px, 0);
        }

        #mobile-app .app-tb-center-phone-reveal {
          transform: translate3d(0, 28px, 0);
        }

        #mobile-app .app-tb-badge-pop {
          transform: scale(0.9) translate3d(0, 8px, 0);
        }

        #mobile-app.is-visible .app-tb-left-item {
          animation: appTbLeftReveal 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #mobile-app.is-visible .app-tb-delay-0 { animation-delay: 0ms; }
        #mobile-app.is-visible .app-tb-delay-1 { animation-delay: 90ms; }
        #mobile-app.is-visible .app-tb-delay-2 { animation-delay: 180ms; }
        #mobile-app.is-visible .app-tb-delay-3 { animation-delay: 270ms; }
        #mobile-app.is-visible .app-tb-delay-4 { animation-delay: 360ms; }
        #mobile-app.is-visible .app-tb-delay-5 { animation-delay: 450ms; }
        #mobile-app.is-visible .app-tb-delay-6 { animation-delay: 540ms; }
        #mobile-app.is-visible .app-tb-delay-7 { animation-delay: 630ms; }

        #mobile-app.is-visible .app-tb-center-phone-reveal {
          animation: appTbCenterPhoneReveal 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #mobile-app.is-visible .app-tb-side-phone-left {
          animation: appTbLeftPhoneFan 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both;
        }

        #mobile-app.is-visible .app-tb-side-phone-right {
          animation: appTbRightPhoneFan 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both;
        }

        /* 2. Floating badges pop & out-of-phase float + Telematics pulse */
        #mobile-app.is-visible .app-tb-badge-pop {
          animation: appTbBadgePop 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.35s both;
        }

        #mobile-app.is-visible .app-tb-badge-float-a {
          animation: appTbBadgeFloat 4.5s ease-in-out 0.9s infinite alternate;
          will-change: transform;
        }

        #mobile-app.is-visible .app-tb-badge-float-b {
          animation: appTbBadgeFloat 4.5s ease-in-out -1.35s infinite alternate;
          will-change: transform;
        }

        #mobile-app .app-tb-telematics-radar {
          animation: appTbTelematicsRadar 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
          will-change: transform, opacity;
        }

        #mobile-app .app-tb-active-badge {
          position: relative;
        }

        #mobile-app .app-tb-active-badge::after {
          content: '';
          position: absolute;
          inset: -1px;
          border-radius: 9999px;
          box-shadow: 0 0 14px rgba(16, 185, 129, 0.5);
          pointer-events: none;
          animation: appTbActiveTruckGlow 2.4s ease-in-out infinite;
          will-change: transform, opacity;
        }

        #mobile-app .app-tb-progress-pulse {
          animation: appTbProgressPulse 2s ease-in-out infinite;
          will-change: transform, opacity;
        }

        /* 3. Smooth 3D Parallax layers (separated from entrance transforms) */
        #mobile-app .app-tb-parallax-stage {
          --app-tilt-x: 0deg;
          --app-tilt-y: 0deg;
          --app-px: 0;
          --app-py: 0;
          transform: perspective(1000px) rotateX(var(--app-tilt-x)) rotateY(var(--app-tilt-y));
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }

        #mobile-app .app-tb-depth-back {
          transform: translate3d(calc(var(--app-px) * -8px), calc(var(--app-py) * -6px), 0);
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }

        #mobile-app .app-tb-depth-mid {
          transform: translate3d(calc(var(--app-px) * 10px), calc(var(--app-py) * 8px), 0);
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }

        #mobile-app .app-tb-depth-front {
          transform: translate3d(calc(var(--app-px) * 18px), calc(var(--app-py) * 14px), 0);
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }

        /* 4. Smooth Accordion Expand/Collapse & Phone Screen Sync */
        #mobile-app .app-tb-accordion-card {
          transition: background-color 0.35s ease, border-color 0.35s ease, box-shadow 0.35s ease;
        }

        #mobile-app .app-tb-accordion-card.is-open {
          border-color: #10b981;
          box-shadow: 0 8px 22px -6px rgba(16, 185, 129, 0.24);
        }

        #mobile-app .app-tb-accordion-panel {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition: grid-template-rows 0.35s ease, opacity 0.35s ease;
        }

        #mobile-app .app-tb-accordion-card.is-open .app-tb-accordion-panel {
          grid-template-rows: 1fr;
          opacity: 1;
        }

        #mobile-app .app-tb-accordion-chevron {
          transition: transform 0.35s ease, color 0.35s ease;
          will-change: transform;
        }

        #mobile-app .app-tb-accordion-card.is-open .app-tb-accordion-chevron {
          transform: rotate(180deg);
        }

        #mobile-app .app-tb-slide-sync {
          animation: appTbSlideCrossfade 0.35s ease both;
          will-change: transform, opacity;
        }

        /* 5. Store Button Micro-Interactions */
        #mobile-app .app-tb-store-btn {
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.25s cubic-bezier(0.22, 1, 0.36, 1),
                      background-color 0.2s ease;
          will-change: transform;
        }

        #mobile-app .app-tb-store-btn:hover {
          transform: translate3d(0, -3px, 0);
          box-shadow: 0 12px 24px -6px rgba(6, 78, 59, 0.48), 0 0 18px rgba(16, 185, 129, 0.28);
        }

        #mobile-app .app-tb-store-btn:active {
          transform: scale(0.96);
        }

        #mobile-app .app-tb-store-icon {
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }

        #mobile-app .app-tb-store-btn:hover .app-tb-store-icon {
          transform: scale(1.1);
        }

        /* 6. Background Dotted Matrix & Isometric Lines Breathing */
        #mobile-app .app-tb-matrix-breathe {
          animation: appTbMatrixBreathe 5s ease-in-out infinite alternate;
          will-change: opacity;
        }

        @media (prefers-reduced-motion: reduce) {
          #mobile-app .app-tb-left-item,
          #mobile-app .app-tb-center-phone-reveal,
          #mobile-app .app-tb-side-phone-left,
          #mobile-app .app-tb-side-phone-right,
          #mobile-app .app-tb-badge-pop,
          #mobile-app .app-tb-slide-sync {
            opacity: 1 !important;
            transform: none !important;
            animation: none !important;
          }

          #mobile-app .app-tb-side-phone-left {
            opacity: 0.8 !important;
            transform: rotate(-6deg) !important;
          }

          #mobile-app .app-tb-side-phone-right {
            opacity: 0.8 !important;
            transform: rotate(6deg) !important;
          }

          #mobile-app .app-tb-badge-float-a,
          #mobile-app .app-tb-badge-float-b,
          #mobile-app .app-tb-telematics-radar,
          #mobile-app .app-tb-active-badge::after,
          #mobile-app .app-tb-progress-pulse,
          #mobile-app .app-tb-matrix-breathe {
            animation: none !important;
          }

          #mobile-app .app-tb-parallax-stage,
          #mobile-app .app-tb-depth-back,
          #mobile-app .app-tb-depth-mid,
          #mobile-app .app-tb-depth-front {
            transform: none !important;
            transition: none !important;
          }

          #mobile-app .app-tb-accordion-card,
          #mobile-app .app-tb-accordion-panel,
          #mobile-app .app-tb-accordion-chevron,
          #mobile-app .app-tb-store-btn,
          #mobile-app .app-tb-store-icon {
            transition: none !important;
          }
        }
      `}</style>
      {/* Ambient Emerald Lighting Glows matching reference image */}
      {/* 1. Large Vibrant Top-Right Emerald Aura */}
      <div className="absolute -top-12 -right-12 w-[520px] h-[520px] bg-gradient-to-br from-emerald-400/40 via-emerald-300/25 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* 2. Right Center Phone Glow */}
      <div className="absolute top-1/3 right-1/6 w-[460px] h-[420px] bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

      {/* 3. Top-Left Soft Mint Tint */}
      <div className="absolute -top-16 -left-16 w-[420px] h-[360px] bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />

      {/* 4. Bottom-Left Soft Mint Tint */}
      <div className="absolute -bottom-16 left-1/4 w-[380px] h-[300px] bg-emerald-400/12 rounded-full blur-3xl pointer-events-none" />

      {/* Left Bottom Dot Matrix Pattern (Exact match to reference) */}
      <div className="app-tb-matrix-breathe absolute bottom-6 left-0 sm:left-4 w-44 sm:w-56 h-48 sm:h-64 bg-[radial-gradient(#10b981_1.5px,transparent_1.5px)] [background-size:16px_16px] pointer-events-none" />

      {/* Top Right Dot Grid Pattern (Exact match to reference) */}
      <div className="absolute top-0 right-0 w-64 sm:w-80 h-64 sm:h-80 bg-[radial-gradient(#10b981_1.5px,transparent_1.5px)] [background-size:16px_16px] opacity-35 pointer-events-none" />

      {/* 3D Wireframe Mesh & Contour Waves Vector Art (Matches Reference Image) */}
      <div className="app-tb-matrix-breathe absolute inset-y-0 right-0 w-full lg:w-[65%] pointer-events-none z-0 overflow-hidden">
        <svg className="w-full h-full overflow-visible" viewBox="0 0 800 650" fill="none">
          {/* Top-Right Isometric Grid Surface */}
          <g stroke="#10b981" strokeWidth="0.9" strokeOpacity="0.4">
            <line x1="550" y1="20" x2="780" y2="150" />
            <line x1="520" y1="50" x2="750" y2="180" />
            <line x1="490" y1="80" x2="720" y2="210" />
            <line x1="460" y1="110" x2="690" y2="240" />
            <line x1="430" y1="140" x2="660" y2="270" />

            <line x1="550" y1="20" x2="430" y2="140" />
            <line x1="600" y1="50" x2="480" y2="170" />
            <line x1="650" y1="80" x2="530" y2="200" />
            <line x1="700" y1="110" x2="580" y2="230" />
            <line x1="750" y1="140" x2="630" y2="260" />
          </g>

          {/* Sweeping 3D Topographic Ribbon Waves across the Center */}
          <path d="M 120 380 C 280 460 480 320 780 280" stroke="#10b981" strokeWidth="1.8" strokeOpacity="0.5" />
          <path d="M 140 350 C 300 430 500 290 790 250" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.45" />
          <path d="M 160 320 C 320 400 520 260 800 220" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.4" />
          <path d="M 180 290 C 340 370 540 230 810 190" stroke="#10b981" strokeWidth="1" strokeOpacity="0.35" />
          <path d="M 200 260 C 360 340 560 200 820 160" stroke="#10b981" strokeWidth="0.8" strokeOpacity="0.3" />
          <path d="M 220 230 C 380 310 580 170 830 130" stroke="#10b981" strokeWidth="0.8" strokeOpacity="0.25" />

          {/* Cross Ribbon Curves */}
          <path d="M 320 80 C 420 220 540 420 620 580" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.35" strokeDasharray="3 4" />
          <path d="M 440 60 C 520 200 620 380 690 560" stroke="#10b981" strokeWidth="1" strokeOpacity="0.3" strokeDasharray="3 4" />
          <path d="M 540 40 C 600 180 680 340 750 520" stroke="#10b981" strokeWidth="0.8" strokeOpacity="0.25" strokeDasharray="3 4" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* =========================================================================
              LEFT COLUMN: HEADING & 4 INTERACTIVE ACCORDION CARDS (Matches Reference)
              ========================================================================= */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
              {/* Eyebrow Badge */}
              <div className="app-tb-left-item app-tb-delay-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-slate-200/90 text-slate-700 text-xs font-semibold mb-2 shadow-2xs">
                <Smartphone className="w-3.5 h-3.5 text-slate-600" />
                <span>Download the Transport King app</span>
              </div>

              {/* Heading: Line 2 in Green */}
              <h2 className="app-tb-left-item app-tb-delay-1 text-2xl sm:text-3xl lg:text-[34px] font-black text-slate-950 tracking-tight leading-tight">
                Everything you need,<br />
                <span className="text-emerald-600">on your phone.</span>
              </h2>

              {/* Subtitle */}
              <p className="app-tb-left-item app-tb-delay-2 mt-1 text-slate-600 text-xs sm:text-sm font-normal leading-relaxed max-w-xl">
                Book trucks, post loads, and track trips — right from your phone.
              </p>
            </div>

            {/* 4 Interactive Accordion Cards (Click to see description) */}
            <div className="mt-3 sm:mt-4 space-y-2 sm:space-y-2.5 max-w-xl mx-auto lg:mx-0 w-full">
              {features.map((feature, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div
                    key={idx}
                    className={`app-tb-left-item app-tb-delay-${idx + 3}`}
                  >
                    <div
                      onClick={() => toggleAccordion(idx)}
                      className={`app-tb-accordion-card rounded-xl sm:rounded-2xl cursor-pointer overflow-hidden border ${
                        isOpen
                          ? 'is-open bg-[#f0fbf6]'
                          : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-2xs hover:shadow-xs'
                      }`}
                    >
                      <div className="p-2.5 sm:p-3 flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-950 tracking-tight">
                            {feature.title}
                          </h3>
                          <div className="app-tb-accordion-panel">
                            <div className="overflow-hidden">
                              <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-slate-600 font-normal leading-relaxed">
                                {feature.description}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Right Chevron Indicator */}
                        <div className="shrink-0">
                          <ChevronDown
                            className={`app-tb-accordion-chevron w-4 h-4 sm:w-4.5 sm:h-4.5 ${
                              isOpen ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* App Store & Google Play Buttons (Non-redirecting) */}
            <div className="app-tb-left-item app-tb-delay-7 mt-3.5 sm:mt-4 flex flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-3">
              {/* Google Play */}
              <button
                type="button"
                onClick={(e) => e.preventDefault()}
                className="app-tb-store-btn px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-slate-950 hover:bg-slate-900 text-white flex items-center gap-2 shadow-md cursor-pointer border border-slate-800"
              >
                <svg className="app-tb-store-icon w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M3.609 1.814L13.792 12 3.61 22.186a2.41 2.41 0 0 1-.61-1.636V3.45c0-.624.23-1.19.609-1.636zm11.233 11.236l2.36 2.36-11.75 6.78 9.39-9.14zm0-2.1L5.452 1.81l11.75 6.78-2.36 2.36zM18.3 10.45l2.42 1.396c.77.444.77 1.164 0 1.608l-2.42 1.396-2.12-2.12 2.12-2.28z" />
                </svg>
                <div className="text-left">
                  <div className="text-[8px] sm:text-[9px] uppercase font-semibold text-slate-400 tracking-wider leading-none">
                    GET IT ON
                  </div>
                  <div className="text-xs sm:text-[13px] font-bold text-white leading-tight mt-0.5">
                    Google Play
                  </div>
                </div>
              </button>

              {/* App Store */}
              <button
                type="button"
                onClick={(e) => e.preventDefault()}
                className="app-tb-store-btn px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-slate-950 hover:bg-slate-900 text-white flex items-center gap-2 shadow-md cursor-pointer border border-slate-800"
              >
                <svg className="app-tb-store-icon w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.92-2.85-.9.04-1.99.6-2.64 1.35-.58.67-1.09 1.74-.95 2.77 1 .08 2.05-.52 2.67-1.27z" />
                </svg>
                <div className="text-left">
                  <div className="text-[8px] sm:text-[9px] uppercase font-semibold text-slate-400 tracking-wider leading-none">
                    DOWNLOAD ON THE
                  </div>
                  <div className="text-xs sm:text-[13px] font-bold text-white leading-tight mt-0.5">
                    App Store
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* =========================================================================
              RIGHT COLUMN: 3-PHONE LAYERED SHOWCASE & FLOATING BADGES (Matches Reference)
              ========================================================================= */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center relative py-2 sm:py-3">
            <div
              onMouseMove={handleClusterMouseMove}
              onMouseLeave={handleClusterMouseLeave}
              className="relative w-full h-[325px] min-[360px]:h-[360px] min-[390px]:h-[385px] min-[430px]:h-[405px] sm:h-[420px] flex items-center justify-center overflow-visible"
            >
              <div className="relative w-[420px] h-[420px] shrink-0 flex items-center justify-center scale-[0.68] min-[360px]:scale-[0.78] min-[390px]:scale-[0.84] min-[430px]:scale-[0.90] sm:scale-100 origin-center">
                <div
                  ref={parallaxRef}
                  className="app-tb-parallax-stage relative w-full h-full flex items-center justify-center"
                >
                  {/* 1. Left Tilted Background Phone (Visual Dashboard / Live Route) */}
                  <div className="app-tb-depth-back absolute inset-0 pointer-events-none z-0">
                    <div className="app-tb-side-phone-left absolute left-3 top-4 w-[195px] h-[375px] bg-white rounded-[30px] p-2 border border-slate-200/90 shadow-xl select-none flex flex-col justify-between overflow-hidden pointer-events-none">
                      {/* Header */}
                      <div className="flex items-center gap-1 text-[9px] font-bold text-slate-700 px-1 pt-1 border-b border-slate-100 pb-1">
                        <span className="text-slate-400">&lt;</span>
                        <span className="uppercase font-bold text-emerald-700 tracking-wider">TRANSPORT KING</span>
                      </div>
                      <div className="px-1 pt-0.5">
                        <div className="text-[10.5px] font-black text-slate-900 leading-tight">Visual dashboard</div>
                        <div className="text-[8px] text-slate-500">Sangli → Pune • Live</div>
                      </div>

                      {/* Mini Map Graphic */}
                      <div className="w-full h-24 bg-slate-100 rounded-xl my-1 relative overflow-hidden border border-slate-200/80">
                        <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] bg-[size:14px_14px] opacity-40" />
                        <svg className="w-full h-full" viewBox="0 0 160 90" fill="none">
                          <path d="M 20 70 C 45 65 60 45 85 40 C 110 35 125 25 140 18" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" />
                          <circle cx="20" cy="70" r="3.5" fill="#10b981" />
                          <circle cx="140" cy="18" r="3.5" fill="#ef4444" />
                        </svg>
                        <div className="absolute bottom-1 left-1.5 bg-white/90 backdrop-blur-xs px-1.5 py-0.5 rounded text-[7.5px] font-bold text-slate-800 shadow-2xs">
                          Sangli - Pune
                        </div>
                      </div>

                      {/* Loading Statistics Card */}
                      <div className="bg-slate-50 rounded-xl p-1.5 border border-slate-200/80 text-[8px]">
                        <div className="font-bold text-slate-800 mb-1">Loading statistics</div>
                        <div className="grid grid-cols-2 gap-1 text-[7.5px]">
                          <div className="bg-white p-1 rounded border border-slate-200/60">
                            <span className="text-slate-400 block">Loading</span>
                            <span className="font-bold text-slate-900">250</span>
                          </div>
                          <div className="bg-white p-1 rounded border border-slate-200/60">
                            <span className="text-slate-400 block">Unloading</span>
                            <span className="font-bold text-slate-900">59</span>
                          </div>
                        </div>
                      </div>

                      {/* Mini Green Button */}
                      <div className="w-full py-1.5 rounded-lg bg-[#009966] text-white font-bold text-[8.5px] text-center shadow-xs flex items-center justify-center gap-1">
                        <span>Send OTP</span>
                        <span>→</span>
                      </div>
                    </div>

                    {/* 2. Right Tilted Background Phone (Aadhaar & Fleet Approval) */}
                    <div className="app-tb-side-phone-right absolute right-3 top-6 w-[195px] h-[375px] bg-white rounded-[30px] p-2 border border-slate-200/90 shadow-xl select-none flex flex-col justify-between overflow-hidden pointer-events-none">
                      {/* Header */}
                      <div className="flex items-center justify-between text-[9px] font-bold text-slate-700 px-1 pt-1 border-b border-slate-100 pb-1">
                        <span className="font-bold text-slate-900">Aadhaar Approval</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      </div>

                      {/* User profile avatar card */}
                      <div className="flex flex-col items-center py-1.5 text-center">
                        <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-600 mb-1">
                          <User className="w-3.5 h-3.5" />
                        </div>
                        <div className="text-[9.5px] font-bold text-slate-900">Driver Portal</div>
                        <div className="text-[7.5px] text-slate-400">Verified • Zero Broker Fee</div>
                      </div>

                      <div className="w-full py-1.5 rounded-lg bg-[#009966] text-white font-bold text-[8.5px] text-center shadow-xs">
                        Aadhaar approved
                      </div>

                      {/* Fleet Approval Status Box */}
                      <div className="bg-slate-50 rounded-xl p-1.5 border border-slate-200/80 text-[8px]">
                        <div className="flex items-center justify-between font-bold text-slate-800 mb-1">
                          <span>Fleet Approval</span>
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[7.5px] text-slate-600">
                            <span>Aadhaar Approval</span>
                            <span className="font-bold text-slate-900">8.00%</span>
                          </div>
                          <div className="w-full h-1 bg-slate-200 rounded-full overflow-hidden">
                            <div className="w-4/5 h-full bg-emerald-500 rounded-full" />
                          </div>
                          <div className="flex items-center gap-1 text-[7px] text-emerald-700 font-semibold pt-0.5">
                            <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" />
                            <span>100% Platform Governance</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-[7px] text-slate-400 text-center pb-0.5">
                        Transport King Telematics v2.4
                      </div>
                    </div>
                  </div>

                  {/* 3. Center Foreground Hero Smartphone (Depth Mid Layer) */}
                  <div className="app-tb-depth-mid relative z-10 flex items-center justify-center">
                    <div className="app-tb-center-phone-reveal relative w-[235px] aspect-[9/18.5] max-h-[415px] bg-slate-950 rounded-[36px] p-2.5 shadow-2xl border-4 border-slate-800">
                      {/* Dynamic Island / Notch */}
                      <div className="w-20 h-3 bg-slate-900 rounded-full mx-auto mb-1 flex items-center justify-end px-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                      </div>

                      {/* Inner Screen Display */}
                      <div className="relative w-full h-[calc(100%-20px)] rounded-[28px] overflow-hidden bg-white flex flex-col justify-between p-3 shadow-inner select-none">
                        {/* Status Bar */}
                        <div className="flex items-center justify-between text-[9.5px] font-bold text-slate-800 px-0.5 pt-0.5">
                          <span>9:41</span>
                          <div className="flex items-center gap-1">
                            <Signal className="w-2.5 h-2.5" />
                            <Wifi className="w-2.5 h-2.5" />
                            <Battery className="w-3 h-3" />
                          </div>
                        </div>

                        {/* Dynamic App Content: Smooth crossfade synced with accordion */}
                        <div key={activeSlide} className="app-tb-slide-sync flex-1 flex flex-col">
                          {activeSlide === 0 ? (
                            /* Slide 0: Login / OTP View */
                            <div className="flex-1 flex flex-col justify-center items-center text-center px-1 py-1">
                              <div className="w-12 h-12 rounded-2xl bg-white p-0.5 border border-slate-200/90 flex items-center justify-center mb-2 shadow-sm overflow-hidden">
                                <img
                                  src="/transport-king-logo.jpg"
                                  alt="TK Transport King"
                                  className="w-full h-full object-contain rounded-[13px]"
                                />
                              </div>

                              <div className="text-[10px] uppercase font-black tracking-wider text-emerald-700">
                                TRANSPORT KING
                              </div>
                              <h4 className="text-xs sm:text-[12.5px] font-black text-slate-950 mt-0.5">
                                TRUCK BOOKING APP
                              </h4>
                              <p className="text-[9.5px] text-slate-500 font-medium mt-0.5 mb-3.5">
                                Connect Customers with Drivers
                              </p>

                              <div className="w-full text-left mb-2">
                                <div className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50/70 text-[10.5px] text-slate-500 flex items-center justify-between">
                                  <span>Enter Mobile Number</span>
                                  <span className="text-[9.5px] text-emerald-600 font-bold">+91</span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => e.preventDefault()}
                                className="w-full py-2.5 rounded-xl bg-[#009966] hover:bg-[#008256] text-white font-bold text-xs shadow-md shadow-emerald-700/25 transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-1.5"
                              >
                                <span>Send OTP</span>
                                <span className="text-sm leading-none font-bold">→</span>
                              </button>

                              <p className="text-[8px] text-slate-400 mt-2 leading-tight">
                                Aadhaar & RC Verified • Zero Broker Fee
                              </p>
                            </div>
                          ) : activeSlide === 1 ? (
                            /* Slide 1: Platform Map / Live Tracking */
                            <div className="flex-1 flex flex-col justify-between py-2 px-1 bg-slate-950 text-white rounded-2xl relative overflow-hidden">
                              <div className="relative z-10 text-center">
                                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[9px] font-bold">
                                  <Sparkles className="w-2.5 h-2.5" />
                                  <span>TRANSPORT KING TELEMATICS</span>
                                </div>
                                <p className="text-[9.5px] text-slate-300 font-medium mt-1">
                                  Live Fleet Tracking
                                </p>
                              </div>

                              <div className="relative z-10 my-1 flex flex-col items-center">
                                <div className="relative flex items-center justify-center">
                                  <span className="app-tb-telematics-radar absolute inset-0 rounded-2xl border border-emerald-400/70 pointer-events-none" />
                                  <div className="relative w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg">
                                    <Truck className="w-6 h-6 text-emerald-400" />
                                  </div>
                                </div>
                                <div className="app-tb-active-badge mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[8.5px] font-bold">
                                  12,500+ Trucks Active
                                </div>
                              </div>

                              <div className="relative z-10 bg-white/10 backdrop-blur-md rounded-xl p-2 border border-white/15 text-left text-[9px]">
                                <div className="flex items-center justify-between text-slate-300">
                                  <span>Sangli → Pune</span>
                                  <span className="text-emerald-400 font-bold">LIVE TRACK</span>
                                </div>
                                <div className="w-full bg-slate-800 rounded-full h-1 mt-1 overflow-hidden">
                                  <div className="relative bg-emerald-500 h-full w-3/4 rounded-full overflow-hidden">
                                    <span className="app-tb-progress-pulse absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-200/90 to-transparent rounded-full" />
                                  </div>
                                </div>
                                <div className="flex justify-between text-[7.5px] text-slate-400 mt-1">
                                  <span>ETA: 3 hrs</span>
                                  <span>Speed: 62 km/h</span>
                                </div>
                              </div>
                            </div>
                          ) : activeSlide === 2 ? (
                            /* Slide 2: Digital Bilty / Trip Records */
                            <div className="flex-1 flex flex-col justify-between py-2 px-1 text-center">
                              <div>
                                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-bold mb-1">
                                  <FileText className="w-2.5 h-2.5" />
                                  <span>Digital Bilty</span>
                                </div>
                                <h5 className="text-[11px] font-black text-slate-900 leading-tight">Trip #TB-2026-9821</h5>
                              </div>

                              <div className="bg-slate-50 rounded-xl p-2 border border-slate-200/90 text-left my-1 text-[8.5px] space-y-1">
                                <div className="flex justify-between border-b border-slate-200/60 pb-1">
                                  <span className="text-slate-500">Route</span>
                                  <span className="font-bold text-slate-900">Sangli → Pune</span>
                                </div>
                                <div className="flex justify-between border-b border-slate-200/60 pb-1">
                                  <span className="text-slate-500">Vehicle</span>
                                  <span className="font-bold text-slate-900">14T Container</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Bilty Status</span>
                                  <span className="font-bold text-emerald-600">✓ In Transit</span>
                                </div>
                              </div>

                              <div className="w-full py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-[9px] text-center shadow-xs">
                                View Digital Bilty
                              </div>
                            </div>
                          ) : (
                            /* Slide 3: Direct Driver Connect */
                            <div className="flex-1 flex flex-col justify-between py-2 px-1 text-center">
                              <div>
                                <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-700 mx-auto mb-1">
                                  <User className="w-5 h-5 text-slate-700" />
                                </div>
                                <h5 className="text-[11.5px] font-black text-slate-900 leading-tight">Ramesh Patil</h5>
                                <p className="text-[8.5px] text-slate-500">★ 4.9 • 184 Trips Verified</p>
                              </div>

                              <div className="bg-emerald-50/70 rounded-xl p-1.5 border border-emerald-200/70 text-[8px] text-slate-700">
                                <span className="font-bold text-emerald-800">MH 12 AB 1234</span> • Open Body 10T
                              </div>

                              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                                <button
                                  type="button"
                                  onClick={(e) => e.preventDefault()}
                                  className="py-1.5 px-2 rounded-lg bg-[#0B132B] text-white font-bold text-[9px] flex items-center justify-center gap-1 shadow-2xs"
                                >
                                  <Phone className="w-2.5 h-2.5 text-emerald-400" />
                                  <span>Call</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => e.preventDefault()}
                                  className="py-1.5 px-2 rounded-lg bg-[#e8fbf3] text-slate-800 border border-[#a7f3d0] font-bold text-[9px] flex items-center justify-center gap-1 shadow-2xs"
                                >
                                  <MessageSquare className="w-2.5 h-2.5 text-emerald-600" />
                                  <span>WhatsApp</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Home Indicator Bar */}
                        <div className="w-20 h-1 bg-slate-300 rounded-full mx-auto" />
                      </div>

                      {/* Floating Badge 1: Top Left (Depth Front + Pop Entrance + Out-of-phase Float) */}
                      <div className="app-tb-depth-front absolute -top-3 -left-3 sm:-left-7 z-20 pointer-events-none">
                        <div className="app-tb-badge-pop">
                          <div className="app-tb-badge-float-a bg-white/95 backdrop-blur-md rounded-2xl p-2.5 border border-slate-200/90 shadow-xl flex items-center gap-2">
                            <span className="relative flex h-2.5 w-2.5 shrink-0">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                            </span>
                            <div>
                              <div className="text-[11px] font-bold text-slate-900 leading-tight">
                                Booking Request
                              </div>
                              <div className="text-[9px] text-slate-500 font-medium leading-tight mt-0.5">
                                Sangli → Pune • Verified
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Floating Badge 2: Bottom Right (Depth Front + Pop Entrance + Out-of-phase Float) */}
                      <div className="app-tb-depth-front absolute -bottom-3 -right-3 sm:-right-7 z-20 pointer-events-none">
                        <div className="app-tb-badge-pop">
                          <div className="app-tb-badge-float-b bg-white/95 backdrop-blur-md rounded-2xl p-2.5 border border-slate-200/90 shadow-xl flex items-center gap-2">
                            <div className="w-6 h-6 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            </div>
                            <div>
                              <div className="text-[11px] font-bold text-slate-900 leading-tight">
                                Aadhaar & RC Confirmed
                              </div>
                              <div className="text-[9px] text-slate-500 font-medium leading-tight mt-0.5">
                                100% Platform Governance
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Carousel Dots under phone showcase (Interactive & Animated) */}
            <div className="flex items-center justify-center gap-1.5 mt-3 z-10">
              {[0, 1, 2, 3].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveSlide(idx);
                    setOpenIndex(idx);
                  }}
                  className={`transition-all duration-300 rounded-full cursor-pointer ${
                    activeSlide === idx
                      ? 'w-4 h-1.5 bg-slate-900'
                      : 'w-1.5 h-1.5 bg-slate-300 hover:bg-slate-400'
                  }`}
                  aria-label={`Slide ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
