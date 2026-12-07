import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck } from 'lucide-react';

interface RouteCorridorsProps {
  onSelectRoute?: (origin: string, destination: string) => void;
}

export const RouteCorridors: React.FC<RouteCorridorsProps> = () => {
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const [selectedCard, setSelectedCard] = useState<number>(1);
  const sectionRef = useRef<HTMLElement>(null);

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

  const getCardClasses = (idx: number) => {
    const isHighlighted = hoveredCard !== null ? hoveredCard === idx : selectedCard === idx;
    return isHighlighted
      ? 'rc-tb-card rc-tb-card--active h-full bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 lg:p-6 border-[2.5px] sm:border-[3px] border-slate-950 ring-4 ring-emerald-400/25 z-10 cursor-pointer flex flex-col justify-between group relative'
      : 'rc-tb-card h-full bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-4 sm:p-5 lg:p-6 border border-slate-200/90 shadow-md flex flex-col justify-between group cursor-pointer relative';
  };

  return (
    <section
      ref={sectionRef}
      id="routes"
      className="py-10 sm:py-6 lg:py-8 min-h-0 lg:min-h-[calc(100vh-80px)] flex flex-col justify-center bg-gradient-to-br from-[#f2faf6] via-[#fafdfb] to-[#e6f7ef] border-b border-slate-200/90 scroll-mt-20 relative overflow-hidden"
    >
      <style>{`
        /* Scoped exclusively to #routes ("Verified Drivers. Confirmed Vehicles.") */
        @keyframes rcTbHeaderReveal {
          0% {
            opacity: 0;
            transform: translate3d(0, 20px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes rcTbCardReveal {
          0% {
            opacity: 0;
            transform: translate3d(0, 26px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes rcTbIconFloat {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(0, -4px, 0);
          }
        }

        @keyframes rcTbScanSweep {
          0% {
            opacity: 0;
            transform: translate3d(-135%, 0, 0) skewX(-20deg);
          }
          20% {
            opacity: 0.9;
          }
          80% {
            opacity: 0.9;
          }
          100% {
            opacity: 0;
            transform: translate3d(220%, 0, 0) skewX(-20deg);
          }
        }

        @keyframes rcTbCheckRowIn {
          0% {
            opacity: 0;
            transform: translate3d(-8px, 0, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes rcTbCheckPop {
          0% {
            transform: scale(0);
          }
          65% {
            transform: scale(1.15);
          }
          100% {
            transform: scale(1);
          }
        }

        @keyframes rcTbMeshBreathe {
          0% {
            opacity: 0.35;
          }
          100% {
            opacity: 0.85;
          }
        }

        /* 1. Initial hidden states for replayable entrance */
        #routes .rc-tb-header-reveal,
        #routes .rc-tb-card-reveal,
        #routes .rc-tb-check-item {
          opacity: 0;
          will-change: transform, opacity;
        }

        #routes .rc-tb-header-reveal {
          transform: translate3d(0, 20px, 0);
        }

        #routes .rc-tb-card-reveal {
          transform: translate3d(0, 26px, 0);
        }

        #routes .rc-tb-check-item {
          transform: translate3d(-8px, 0, 0);
        }

        #routes .rc-tb-check-badge {
          transform: scale(0);
          will-change: transform;
        }

        /* Active entrance playback */
        #routes.is-visible .rc-tb-header-reveal {
          animation: rcTbHeaderReveal 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #routes.is-visible .rc-tb-card-reveal {
          animation: rcTbCardReveal 0.75s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #routes.is-visible .rc-tb-card-delay-0 { animation-delay: 0ms; }
        #routes.is-visible .rc-tb-card-delay-1 { animation-delay: 130ms; }
        #routes.is-visible .rc-tb-card-delay-2 { animation-delay: 260ms; }

        /* 2. 3D Icon float, hover scale (separated), and scan shimmer */
        #routes .rc-tb-icon-scale {
          transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }

        #routes .rc-tb-card:hover .rc-tb-icon-scale {
          transform: scale(1.1);
        }

        #routes .rc-tb-icon-float {
          position: relative;
          overflow: hidden;
          border-radius: 0.75rem;
          animation: rcTbIconFloat 4s ease-in-out infinite alternate;
          will-change: transform;
        }

        #routes .rc-tb-icon-float::after {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 48%;
          height: 100%;
          pointer-events: none;
          opacity: 0;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(167, 243, 208, 0.6),
            transparent
          );
          will-change: transform, opacity;
        }

        #routes.is-visible .rc-tb-card-delay-0 .rc-tb-icon-float::after {
          animation: rcTbScanSweep 1.1s cubic-bezier(0.22, 1, 0.36, 1) 0.25s 1;
        }

        #routes.is-visible .rc-tb-card-delay-1 .rc-tb-icon-float::after {
          animation: rcTbScanSweep 1.1s cubic-bezier(0.22, 1, 0.36, 1) 0.38s 1;
        }

        #routes.is-visible .rc-tb-card-delay-2 .rc-tb-icon-float::after {
          animation: rcTbScanSweep 1.1s cubic-bezier(0.22, 1, 0.36, 1) 0.51s 1;
        }

        /* 3. Sequential green checkmark cascade (90ms stagger per bullet) */
        #routes.is-visible .rc-tb-check-item {
          animation: rcTbCheckRowIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #routes.is-visible .rc-tb-check-badge {
          animation: rcTbCheckPop 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #routes.is-visible .rc-tb-card-delay-0 .rc-tb-check-0,
        #routes.is-visible .rc-tb-card-delay-0 .rc-tb-check-0 .rc-tb-check-badge { animation-delay: 220ms; }
        #routes.is-visible .rc-tb-card-delay-0 .rc-tb-check-1,
        #routes.is-visible .rc-tb-card-delay-0 .rc-tb-check-1 .rc-tb-check-badge { animation-delay: 310ms; }
        #routes.is-visible .rc-tb-card-delay-0 .rc-tb-check-2,
        #routes.is-visible .rc-tb-card-delay-0 .rc-tb-check-2 .rc-tb-check-badge { animation-delay: 400ms; }

        #routes.is-visible .rc-tb-card-delay-1 .rc-tb-check-0,
        #routes.is-visible .rc-tb-card-delay-1 .rc-tb-check-0 .rc-tb-check-badge { animation-delay: 350ms; }
        #routes.is-visible .rc-tb-card-delay-1 .rc-tb-check-1,
        #routes.is-visible .rc-tb-card-delay-1 .rc-tb-check-1 .rc-tb-check-badge { animation-delay: 440ms; }
        #routes.is-visible .rc-tb-card-delay-1 .rc-tb-check-2,
        #routes.is-visible .rc-tb-card-delay-1 .rc-tb-check-2 .rc-tb-check-badge { animation-delay: 530ms; }

        #routes.is-visible .rc-tb-card-delay-2 .rc-tb-check-0,
        #routes.is-visible .rc-tb-card-delay-2 .rc-tb-check-0 .rc-tb-check-badge { animation-delay: 480ms; }
        #routes.is-visible .rc-tb-card-delay-2 .rc-tb-check-1,
        #routes.is-visible .rc-tb-card-delay-2 .rc-tb-check-1 .rc-tb-check-badge { animation-delay: 570ms; }
        #routes.is-visible .rc-tb-card-delay-2 .rc-tb-check-2,
        #routes.is-visible .rc-tb-card-delay-2 .rc-tb-check-2 .rc-tb-check-badge { animation-delay: 660ms; }

        /* 4. Interactive Card Hover & Center Spotlight Elevation */
        #routes .rc-tb-card {
          transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.3s cubic-bezier(0.22, 1, 0.36, 1),
                      border-color 0.3s ease;
          will-change: transform;
        }

        #routes .rc-tb-card--active {
          transform: translate3d(0, -4px, 0);
          box-shadow: 0 22px 44px -14px rgba(15, 23, 42, 0.16), 0 8px 20px -8px rgba(16, 185, 129, 0.2);
        }

        #routes .rc-tb-card:hover {
          transform: translate3d(0, -6px, 0);
          border-color: #064e3b;
          box-shadow: 0 24px 46px -12px rgba(16, 185, 129, 0.25), 0 10px 20px -6px rgba(6, 78, 59, 0.16);
        }

        /* 5. Background Hexagonal Security Mesh Breathing */
        #routes .rc-tb-mesh-breathe {
          animation: rcTbMeshBreathe 5s ease-in-out infinite alternate;
          will-change: opacity;
        }

        @media (prefers-reduced-motion: reduce) {
          #routes .rc-tb-header-reveal,
          #routes .rc-tb-card-reveal,
          #routes .rc-tb-check-item {
            opacity: 1 !important;
            transform: none !important;
            animation: none !important;
          }

          #routes .rc-tb-check-badge {
            transform: scale(1) !important;
            animation: none !important;
          }

          #routes .rc-tb-icon-float,
          #routes .rc-tb-icon-float::after,
          #routes .rc-tb-mesh-breathe {
            animation: none !important;
          }

          #routes .rc-tb-card,
          #routes .rc-tb-icon-scale {
            transition: none !important;
          }
        }
      `}</style>
      {/* Ambient Lighting Glows (Matches Reference) */}
      <div className="absolute top-1/2 left-8 -translate-y-1/2 w-[420px] h-[360px] bg-emerald-400/22 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 right-8 -translate-y-1/2 w-[420px] h-[360px] bg-emerald-400/22 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[500px] h-[250px] bg-emerald-500/12 rounded-full blur-3xl pointer-events-none" />

      {/* Background Circuit Traces / Flow Lines on Edges */}
      <div className="rc-tb-mesh-breathe absolute top-6 left-0 w-48 sm:w-64 h-72 pointer-events-none z-0 hidden sm:block">
        <svg className="w-full h-full" viewBox="0 0 200 240" fill="none">
          <path d="M 0 40 L 60 40 L 100 80 L 100 160 L 60 200 L 0 200" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.35" />
          <path d="M 0 80 L 40 80 L 70 110 L 70 170" stroke="#10b981" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="3 4" />
          <circle cx="100" cy="80" r="3" fill="#34d399" />
          <circle cx="100" cy="160" r="3" fill="#34d399" />
        </svg>
      </div>

      <div className="rc-tb-mesh-breathe absolute top-6 right-0 w-48 sm:w-64 h-72 pointer-events-none z-0 hidden sm:block">
        <svg className="w-full h-full" viewBox="0 0 200 240" fill="none">
          <path d="M 200 40 L 140 40 L 100 80 L 100 160 L 140 200 L 200 200" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.35" />
          <path d="M 200 80 L 160 80 L 130 110 L 130 170" stroke="#10b981" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="3 4" />
          <circle cx="100" cy="80" r="3" fill="#34d399" />
          <circle cx="100" cy="160" r="3" fill="#34d399" />
        </svg>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        {/* =========================================================================
            SECTION HEADER (Matches Reference Image)
            ========================================================================= */}
        <div className="rc-tb-header-reveal text-center max-w-3xl mx-auto mb-5 sm:mb-6 lg:mb-8">
          {/* Eyebrow Badge Pill */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-400 text-emerald-800 text-xs font-bold mb-2.5 shadow-2xs">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Verification</span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-black text-slate-950 tracking-tight leading-tight">
            Verified Drivers. Confirmed Vehicles.
          </h2>

          <p className="mt-1 text-slate-600 text-xs sm:text-sm font-normal max-w-2xl mx-auto leading-relaxed">
            We verify every driver and truck, so you can book with confidence.
          </p>
        </div>

        {/* =========================================================================
            3 VERIFICATION PILLARS (Matches Reference Image)
            ========================================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 lg:gap-6 items-stretch">
          {/* -----------------------------------------------------------------------
              CARD 1: Driver Identity Verification
              ----------------------------------------------------------------------- */}
          <div className="rc-tb-card-reveal rc-tb-card-delay-0 h-full">
            <div
              onMouseEnter={() => setHoveredCard(0)}
              onMouseLeave={() => setHoveredCard(null)}
              onClick={() => setSelectedCard(0)}
              className={getCardClasses(0)}
            >
              <div>
                {/* 3D Glossy ID Badge Icon */}
                <div className="rc-tb-icon-scale w-16 h-13 mb-3.5 flex items-center justify-start">
                  <div className="rc-tb-icon-float w-full h-full flex items-center justify-start">
                    <svg viewBox="0 0 72 56" fill="none" className="w-full h-full drop-shadow-md" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <linearGradient id="idCardBg" x1="4" y1="6" x2="68" y2="52" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#10b981" />
                          <stop offset="0.5" stopColor="#059669" />
                          <stop offset="1" stopColor="#0f172a" />
                        </linearGradient>
                        <linearGradient id="idCardBorder" x1="4" y1="6" x2="68" y2="52" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#6ee7b7" />
                          <stop offset="0.5" stopColor="#34d399" />
                          <stop offset="1" stopColor="#047857" />
                        </linearGradient>
                      </defs>
                      {/* Card Outer Body */}
                      <rect x="4" y="6" width="64" height="46" rx="8" fill="url(#idCardBg)" stroke="url(#idCardBorder)" strokeWidth="2" />
                      {/* Lanyard Clip Slot */}
                      <rect x="30" y="8" width="12" height="4" rx="2" fill="#020617" opacity="0.6" />
                      {/* Avatar Photo Frame */}
                      <rect x="10" y="18" width="18" height="24" rx="4" fill="#020617" opacity="0.35" stroke="#34d399" strokeWidth="1" />
                      <circle cx="19" cy="27" r="4.5" fill="#6ee7b7" />
                      <path d="M12 39 C13 34 16 33 19 33 C22 33 25 34 26 39 Z" fill="#6ee7b7" />
                      {/* Credential Lines */}
                      <rect x="33" y="20" width="28" height="3.5" rx="1.5" fill="#a7f3d0" />
                      <rect x="33" y="27" width="22" height="3" rx="1.5" fill="#6ee7b7" opacity="0.8" />
                      <rect x="33" y="33" width="25" height="3" rx="1.5" fill="#6ee7b7" opacity="0.6" />
                      {/* Verification Seal Hologram */}
                      <circle cx="56" cy="41" r="3.5" fill="#34d399" />
                      <path d="M54.5 41 L55.5 42 L57.5 40" stroke="#064e3b" strokeWidth="1" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>

                {/* Title & Description */}
                <h3 className="text-base sm:text-lg font-bold text-slate-950 mb-1.5 tracking-tight group-hover:text-emerald-800 transition-colors">
                  Driver Identity Verification
                </h3>
                <p className="text-xs sm:text-[13px] text-slate-600 font-normal leading-relaxed mb-4">
                  We check every driver's identity before they can post trips.
                </p>
              </div>

              {/* Checklist with Solid Green Check Circles */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <div className="rc-tb-check-item rc-tb-check-0 flex items-center gap-2.5">
                  <div className="rc-tb-check-badge w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                    ✓
                  </div>
                  <span className="text-xs sm:text-[13px] text-slate-700 font-medium">
                    Aadhaar verified
                  </span>
                </div>
                <div className="rc-tb-check-item rc-tb-check-1 flex items-center gap-2.5">
                  <div className="rc-tb-check-badge w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                    ✓
                  </div>
                  <span className="text-xs sm:text-[13px] text-slate-700 font-medium">
                    Mobile number confirmed
                  </span>
                </div>
                <div className="rc-tb-check-item rc-tb-check-2 flex items-center gap-2.5">
                  <div className="rc-tb-check-badge w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                    ✓
                  </div>
                  <span className="text-xs sm:text-[13px] text-slate-700 font-medium">
                    Required to activate account
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* -----------------------------------------------------------------------
              CARD 2: Vehicle & RC Validation
              ----------------------------------------------------------------------- */}
          <div className="rc-tb-card-reveal rc-tb-card-delay-1 h-full">
            <div
              onMouseEnter={() => setHoveredCard(1)}
              onMouseLeave={() => setHoveredCard(null)}
              onClick={() => setSelectedCard(1)}
              className={getCardClasses(1)}
            >
              <div>
                {/* 3D Commercial Truck Icon */}
                <div className="rc-tb-icon-scale w-16 h-13 mb-3.5 flex items-center justify-start">
                  <div className="rc-tb-icon-float w-full h-full flex items-center justify-start">
                    <svg viewBox="0 0 76 56" fill="none" className="w-full h-full drop-shadow-md" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <linearGradient id="truckBodyGrad" x1="6" y1="12" x2="48" y2="40" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#34d399" />
                          <stop offset="0.6" stopColor="#10b981" />
                          <stop offset="1" stopColor="#047857" />
                        </linearGradient>
                        <linearGradient id="truckCabGrad" x1="48" y1="18" x2="68" y2="40" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#6ee7b7" />
                          <stop offset="0.7" stopColor="#10b981" />
                          <stop offset="1" stopColor="#065f46" />
                        </linearGradient>
                      </defs>
                      {/* Truck Container Trailer */}
                      <rect x="6" y="14" width="42" height="24" rx="4" fill="url(#truckBodyGrad)" stroke="#064e3b" strokeWidth="1.5" />
                      {/* Container Ribs */}
                      <rect x="10" y="18" width="34" height="16" rx="2" fill="#064e3b" opacity="0.25" />
                      <line x1="18" y1="18" x2="18" y2="34" stroke="#6ee7b7" strokeWidth="1" opacity="0.4" />
                      <line x1="27" y1="18" x2="27" y2="34" stroke="#6ee7b7" strokeWidth="1" opacity="0.4" />
                      <line x1="36" y1="18" x2="36" y2="34" stroke="#6ee7b7" strokeWidth="1" opacity="0.4" />

                      {/* Truck Cab Front */}
                      <path d="M48 20 H59 C61 20 62.5 21 63.5 22.5 L67.5 29 V38 H48 V20 Z" fill="url(#truckCabGrad)" stroke="#064e3b" strokeWidth="1.5" />
                      {/* Tinted Windshield */}
                      <path d="M51 22 H58 L61.5 28 H51 V22 Z" fill="#0f172a" stroke="#34d399" strokeWidth="0.8" />
                      <path d="M52 23 H56 L58.5 27 H52 V23 Z" fill="#a7f3d0" opacity="0.7" />

                      {/* Front Bumper & Headlight */}
                      <circle cx="65.5" cy="34" r="2" fill="#fde047" />
                      <rect x="65" y="35" width="4" height="3" rx="1" fill="#0f172a" />

                      {/* Wheels with Alloy Rims */}
                      <circle cx="15" cy="40" r="5.5" fill="#0f172a" stroke="#10b981" strokeWidth="1.8" />
                      <circle cx="15" cy="40" r="2.2" fill="#e2e8f0" />

                      <circle cx="39" cy="40" r="5.5" fill="#0f172a" stroke="#10b981" strokeWidth="1.8" />
                      <circle cx="39" cy="40" r="2.2" fill="#e2e8f0" />

                      <circle cx="58" cy="40" r="5.5" fill="#0f172a" stroke="#10b981" strokeWidth="1.8" />
                      <circle cx="58" cy="40" r="2.2" fill="#e2e8f0" />
                    </svg>
                  </div>
                </div>

                {/* Title & Description */}
                <h3 className="text-base sm:text-lg font-bold text-slate-950 mb-1.5 tracking-tight group-hover:text-emerald-800 transition-colors">
                  Vehicle & RC Validation
                </h3>
                <p className="text-xs sm:text-[13px] text-slate-600 font-normal leading-relaxed mb-4">
                  We check RC documents to confirm truck details and ownership.
                </p>
              </div>

              {/* Checklist with Solid Green Check Circles */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <div className="rc-tb-check-item rc-tb-check-0 flex items-center gap-2.5">
                  <div className="rc-tb-check-badge w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                    ✓
                  </div>
                  <span className="text-xs sm:text-[13px] text-slate-700 font-medium">
                    RC verified
                  </span>
                </div>
                <div className="rc-tb-check-item rc-tb-check-1 flex items-center gap-2.5">
                  <div className="rc-tb-check-badge w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                    ✓
                  </div>
                  <span className="text-xs sm:text-[13px] text-slate-700 font-medium">
                    Tonnage confirmed
                  </span>
                </div>
                <div className="rc-tb-check-item rc-tb-check-2 flex items-center gap-2.5">
                  <div className="rc-tb-check-badge w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                    ✓
                  </div>
                  <span className="text-xs sm:text-[13px] text-slate-700 font-medium">
                    Truck details auto-filled
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* -----------------------------------------------------------------------
              CARD 3: Platform Governance & KYC
              ----------------------------------------------------------------------- */}
          <div className="rc-tb-card-reveal rc-tb-card-delay-2 h-full">
            <div
              onMouseEnter={() => setHoveredCard(2)}
              onMouseLeave={() => setHoveredCard(null)}
              onClick={() => setSelectedCard(2)}
              className={getCardClasses(2)}
            >
              <div>
                {/* 3D Glossy Emerald Shield Icon */}
                <div className="rc-tb-icon-scale w-16 h-13 mb-3.5 flex items-center justify-start">
                  <div className="rc-tb-icon-float w-full h-full flex items-center justify-start">
                    <svg viewBox="0 0 64 64" fill="none" className="w-full h-full drop-shadow-md" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <linearGradient id="shieldOuterGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#34d399" />
                          <stop offset="0.4" stopColor="#10b981" />
                          <stop offset="0.8" stopColor="#047857" />
                          <stop offset="1" stopColor="#0f172a" />
                        </linearGradient>
                        <linearGradient id="shieldInnerGrad" x1="14" y1="12" x2="50" y2="52" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#020617" />
                          <stop offset="0.5" stopColor="#064e3b" />
                          <stop offset="1" stopColor="#022c22" />
                        </linearGradient>
                      </defs>
                      {/* Shield Outer Bezel */}
                      <path
                        d="M32 6 C44 12 52 14 56 16 C56 34 46 50 32 58 C18 50 8 34 8 16 C12 14 20 12 32 6 Z"
                        fill="url(#shieldOuterGrad)"
                        stroke="#6ee7b7"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      {/* Shield Inner Dark Facet */}
                      <path
                        d="M32 10 C42 15 48 17 51 18 C51 32 43 45 32 52 C21 45 13 32 13 18 C16 17 22 15 32 10 Z"
                        fill="url(#shieldInnerGrad)"
                      />
                      {/* Glowing Green Checkmark */}
                      <path
                        d="M24 30 L29.5 36 L40 23"
                        stroke="#34d399"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </div>

                {/* Title & Description */}
                <h3 className="text-base sm:text-lg font-bold text-slate-950 mb-1.5 tracking-tight group-hover:text-emerald-800 transition-colors">
                  Platform Governance & KYC
                </h3>
                <p className="text-xs sm:text-[13px] text-slate-600 font-normal leading-relaxed mb-4">
                  Our team reviews KYC and driver activity to keep the platform reliable.
                </p>
              </div>

              {/* Checklist with Solid Green Check Circles */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <div className="rc-tb-check-item rc-tb-check-0 flex items-center gap-2.5">
                  <div className="rc-tb-check-badge w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                    ✓
                  </div>
                  <span className="text-xs sm:text-[13px] text-slate-700 font-medium">
                    KYC approved by our team
                  </span>
                </div>
                <div className="rc-tb-check-item rc-tb-check-1 flex items-center gap-2.5">
                  <div className="rc-tb-check-badge w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                    ✓
                  </div>
                  <span className="text-xs sm:text-[13px] text-slate-700 font-medium">
                    Activity monitored
                  </span>
                </div>
                <div className="rc-tb-check-item rc-tb-check-2 flex items-center gap-2.5">
                  <div className="rc-tb-check-badge w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-xs">
                    ✓
                  </div>
                  <span className="text-xs sm:text-[13px] text-slate-700 font-medium">
                    Dedicated support
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
