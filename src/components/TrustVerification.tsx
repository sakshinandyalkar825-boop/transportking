import React, { useEffect, useRef } from 'react';
import {
  Truck,
  ShieldCheck,
  MapPin,
  Calendar,
  FileText,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  Compass,
  MessageSquare,
} from 'lucide-react';

interface TrustVerificationProps {
  onOpenPartner?: () => void;
}

export const TrustVerification: React.FC<TrustVerificationProps> = ({ onOpenPartner }) => {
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

  const driverBenefits = [
    {
      title: 'Build Your Vehicle Profile',
      description:
        'Add your truck information, vehicle category, capacity, and necessary documents to create a professional vehicle profile.',
      icon: CheckCircle2,
    },
    {
      title: 'Discover New Trip Opportunities',
      description:
        'Share your routes, available dates, and vehicle availability to connect with businesses looking for transportation.',
      icon: Compass,
    },
    {
      title: 'Manage Booking Requests',
      description:
        'Receive customer enquiries, discuss freight details, confirm trips, and manage your booking activities easily.',
      icon: MessageSquare,
    },
    {
      title: 'Track Your Trip Records',
      description:
        'Maintain digital Bilty records, completed trip details, and transportation history in one organized place.',
      icon: FileText,
    },
  ];

  const handleActionClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onOpenPartner) {
      onOpenPartner();
    }
  };

  return (
    <section
      ref={sectionRef}
      id="verification"
      className="py-10 sm:py-6 lg:py-4 min-h-0 lg:min-h-[calc(100vh-80px)] flex flex-col justify-center bg-[#f1f6f8] border-b border-slate-200/90 scroll-mt-20 relative overflow-hidden"
    >
      <style>{`
        /* Scoped exclusively to #verification ("Grow Your Transport Business with Every Journey.") */
        @keyframes tvTbFadeSlideUp20 {
          0% {
            opacity: 0;
            transform: translate3d(0, 20px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes tvTbFadeSlideUp26 {
          0% {
            opacity: 0;
            transform: translate3d(0, 26px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes tvTbFeatureWave {
          0% {
            opacity: 0;
            transform: translate3d(0, 22px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes tvTbMockupFloat {
          0%, 100% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(0, -5px, 0);
          }
        }

        @keyframes tvTbCubesFloat {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(0, -8px, 0);
          }
        }

        @keyframes tvTbCircuitBreathe {
          0% {
            opacity: 0.4;
          }
          100% {
            opacity: 0.9;
          }
        }

        @keyframes tvTbRadarPulse {
          0% {
            transform: scale(1);
            opacity: 0.75;
          }
          75%, 100% {
            transform: scale(2.4);
            opacity: 0;
          }
        }

        @keyframes tvTbActiveGlow {
          0%, 100% {
            opacity: 0.35;
            transform: scale(0.98);
          }
          50% {
            opacity: 0.95;
            transform: scale(1.04);
          }
        }

        @keyframes tvTbShimmerSweep {
          0% {
            opacity: 0;
            transform: translate3d(-140%, 0, 0) skewX(-20deg);
          }
          15% {
            opacity: 0.85;
          }
          85% {
            opacity: 0.85;
          }
          100% {
            opacity: 0;
            transform: translate3d(240%, 0, 0) skewX(-20deg);
          }
        }

        /* 1. Initial hidden states for scroll replay */
        #verification .tv-tb-header-reveal,
        #verification .tv-tb-cta-reveal,
        #verification .tv-tb-mockup-reveal,
        #verification .tv-tb-portal-item,
        #verification .tv-tb-feature-reveal {
          opacity: 0;
          will-change: transform, opacity;
        }

        #verification .tv-tb-header-reveal,
        #verification .tv-tb-cta-reveal {
          transform: translate3d(0, 20px, 0);
        }

        #verification .tv-tb-mockup-reveal {
          transform: translate3d(0, 26px, 0);
        }

        #verification .tv-tb-portal-item {
          transform: translate3d(0, 16px, 0);
        }

        #verification .tv-tb-feature-reveal {
          transform: translate3d(0, 22px, 0);
        }

        /* Active entrance playback when section enters viewport */
        #verification.is-visible .tv-tb-header-reveal {
          animation: tvTbFadeSlideUp20 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #verification.is-visible .tv-tb-cta-reveal {
          animation: tvTbFadeSlideUp20 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.32s both;
        }

        #verification.is-visible .tv-tb-mockup-reveal {
          animation: tvTbFadeSlideUp26 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #verification.is-visible .tv-tb-mockup-float {
          animation: tvTbMockupFloat 5s ease-in-out 0.85s infinite;
          will-change: transform;
        }

        #verification.is-visible .tv-tb-portal-item {
          animation: tvTbFadeSlideUp20 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #verification.is-visible .tv-tb-portal-item-1 { animation-delay: 120ms; }
        #verification.is-visible .tv-tb-portal-item-2 { animation-delay: 240ms; }
        #verification.is-visible .tv-tb-portal-item-3 { animation-delay: 360ms; }

        #verification.is-visible .tv-tb-feature-reveal {
          animation: tvTbFeatureWave 0.68s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #verification.is-visible .tv-tb-feature-delay-0 { animation-delay: 0ms; }
        #verification.is-visible .tv-tb-feature-delay-1 { animation-delay: 100ms; }
        #verification.is-visible .tv-tb-feature-delay-2 { animation-delay: 200ms; }
        #verification.is-visible .tv-tb-feature-delay-3 { animation-delay: 300ms; }

        /* 2. Live status badges, radar pulse & shimmers */
        #verification .tv-tb-radar-ring {
          animation: tvTbRadarPulse 2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
          will-change: transform, opacity;
        }

        #verification .tv-tb-active-pill {
          position: relative;
        }

        #verification .tv-tb-active-pill::after {
          content: '';
          position: absolute;
          inset: -1px;
          border-radius: 9999px;
          box-shadow: 0 0 14px rgba(16, 185, 129, 0.55);
          pointer-events: none;
          animation: tvTbActiveGlow 2.6s ease-in-out infinite;
          will-change: transform, opacity;
        }

        #verification .tv-tb-kyc-badge,
        #verification .tv-tb-review-btn {
          position: relative;
          overflow: hidden;
        }

        #verification .tv-tb-kyc-badge::after,
        #verification .tv-tb-review-btn::after {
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
            rgba(255, 255, 255, 0.38),
            transparent
          );
          will-change: transform, opacity;
        }

        #verification.is-visible .tv-tb-kyc-badge::after {
          animation: tvTbShimmerSweep 2.6s cubic-bezier(0.22, 1, 0.36, 1) 0.7s infinite;
          animation-delay: 0.7s;
        }

        #verification.is-visible .tv-tb-review-btn::after {
          animation: tvTbShimmerSweep 1.15s cubic-bezier(0.22, 1, 0.36, 1) 0.9s 1;
        }

        /* 3. Quick Actions Interactive Hover */
        #verification .tv-tb-quick-action {
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
                      border-color 0.25s ease,
                      box-shadow 0.25s ease;
          will-change: transform;
        }

        #verification .tv-tb-quick-action:hover {
          transform: translate3d(3px, 0, 0);
          border-color: #10b981;
          box-shadow: 0 6px 14px -4px rgba(16, 185, 129, 0.16);
        }

        #verification .tv-tb-quick-chevron {
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), color 0.25s ease;
        }

        #verification .tv-tb-quick-action:hover .tv-tb-quick-chevron {
          transform: translate3d(3px, 0, 0);
        }

        /* 4. Left 2x2 Feature Cards Hover Lift (isolated from entrance wrapper) */
        #verification .tv-tb-feature-card {
          transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1),
                      border-color 0.28s ease;
          will-change: transform;
        }

        #verification .tv-tb-feature-card:hover {
          transform: translate3d(0, -5px, 0);
          box-shadow: 0 14px 28px -8px rgba(15, 23, 42, 0.12), 0 4px 10px -4px rgba(16, 185, 129, 0.15);
          border-color: rgba(16, 185, 129, 0.45);
        }

        #verification .tv-tb-feature-strip {
          transition: background-color 0.28s ease;
        }

        #verification .tv-tb-feature-card:hover .tv-tb-feature-strip {
          background-color: #10b981;
        }

        #verification .tv-tb-feature-icon {
          transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }

        #verification .tv-tb-feature-card:hover .tv-tb-feature-icon {
          transform: scale(1.12);
        }

        /* 5. Background Wireframe Cubes Float, Circuit Breathing & CTA Micro-Interaction */
        #verification .tv-tb-cubes-float {
          animation: tvTbCubesFloat 6s ease-in-out infinite alternate;
          will-change: transform;
        }

        #verification .tv-tb-circuit-breathe {
          animation: tvTbCircuitBreathe 4s ease-in-out infinite alternate;
          will-change: opacity;
        }

        #verification .tv-tb-cta-btn {
          transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.26s cubic-bezier(0.22, 1, 0.36, 1),
                      background-color 0.2s ease;
          will-change: transform;
        }

        #verification .tv-tb-cta-btn:hover {
          transform: translate3d(0, -2px, 0);
          box-shadow: 0 10px 24px -4px rgba(6, 78, 59, 0.45), 0 0 22px rgba(16, 185, 129, 0.42);
        }

        #verification .tv-tb-cta-btn:active {
          transform: scale(0.97);
        }

        #verification .tv-tb-cta-arrow {
          transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }

        #verification .tv-tb-cta-btn:hover .tv-tb-cta-arrow {
          transform: translate3d(5px, 0, 0);
        }

        @media (prefers-reduced-motion: reduce) {
          #verification .tv-tb-header-reveal,
          #verification .tv-tb-cta-reveal,
          #verification .tv-tb-mockup-reveal,
          #verification .tv-tb-portal-item,
          #verification .tv-tb-feature-reveal {
            opacity: 1 !important;
            transform: none !important;
            animation: none !important;
          }

          #verification .tv-tb-mockup-float,
          #verification .tv-tb-cubes-float,
          #verification .tv-tb-circuit-breathe,
          #verification .tv-tb-radar-ring,
          #verification .tv-tb-active-pill::after,
          #verification .tv-tb-kyc-badge::after,
          #verification .tv-tb-review-btn::after {
            animation: none !important;
          }

          #verification .tv-tb-quick-action,
          #verification .tv-tb-quick-chevron,
          #verification .tv-tb-feature-card,
          #verification .tv-tb-feature-strip,
          #verification .tv-tb-feature-icon,
          #verification .tv-tb-cta-btn,
          #verification .tv-tb-cta-arrow {
            transition: none !important;
          }
        }
      `}</style>
      {/* Ambient Lighting Glows */}
      <div className="absolute top-1/3 right-1/4 -translate-y-1/2 w-[550px] h-[350px] bg-emerald-500/8 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -top-10 -left-10 w-[450px] h-[350px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* =========================================================================
          BACKGROUND LINE ART: TOP ISOMETRIC CONTAINERS & RIGHT PCB CIRCUIT TRACES
          ========================================================================= */}
      {/* 1. Top Isometric Shipping Containers Line Art */}
      <div className="absolute -top-4 left-1/3 -translate-x-1/2 w-[340px] sm:w-[480px] lg:w-[580px] h-[200px] sm:h-[260px] pointer-events-none opacity-35 z-0">
        <svg className="tv-tb-cubes-float w-full h-full overflow-visible" viewBox="0 0 600 260" fill="none">
          {/* Container 1 (Left 3D box) */}
          <g transform="translate(100, 30)">
            {/* Top face */}
            <polygon points="100,0 180,40 100,80 20,40" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.4" fill="none" />
            {/* Left face */}
            <polygon points="20,40 100,80 100,160 20,120" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.4" fill="none" />
            {/* Right face */}
            <polygon points="100,80 180,40 180,120 100,160" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.4" fill="none" />
            {/* Ribs on front */}
            <line x1="40" y1="50" x2="40" y2="130" stroke="#10b981" strokeWidth="1" strokeOpacity="0.25" />
            <line x1="60" y1="60" x2="60" y2="140" stroke="#10b981" strokeWidth="1" strokeOpacity="0.25" />
            <line x1="80" y1="70" x2="80" y2="150" stroke="#10b981" strokeWidth="1" strokeOpacity="0.25" />
          </g>

          {/* Container 2 (Right 3D box stacked) */}
          <g transform="translate(240, 10)">
            <polygon points="100,0 180,40 100,80 20,40" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.4" fill="none" />
            <polygon points="20,40 100,80 100,160 20,120" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.4" fill="none" />
            <polygon points="100,80 180,40 180,120 100,160" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.4" fill="none" />
            {/* Ribs */}
            <line x1="120" y1="70" x2="120" y2="150" stroke="#10b981" strokeWidth="1" strokeOpacity="0.25" />
            <line x1="140" y1="60" x2="140" y2="140" stroke="#10b981" strokeWidth="1" strokeOpacity="0.25" />
            <line x1="160" y1="50" x2="160" y2="130" stroke="#10b981" strokeWidth="1" strokeOpacity="0.25" />
          </g>
        </svg>
      </div>

      {/* 2. Right PCB Circuit Digital Traces with Node Dots */}
      <div className="tv-tb-circuit-breathe absolute top-4 right-0 sm:right-4 w-[240px] sm:w-[320px] lg:w-[380px] h-[340px] pointer-events-none opacity-40 z-0 hidden sm:block">
        <svg className="w-full h-full overflow-visible" viewBox="0 0 380 340" fill="none">
          {/* Circuit bus lines */}
          <path d="M 240 20 L 240 120 L 320 200 L 320 320" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.4" />
          <path d="M 280 20 L 280 100 L 350 170 L 350 320" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.3" strokeDasharray="3 4" />
          <path d="M 180 80 L 220 80 L 260 120 L 260 260 L 200 320" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.35" />

          {/* Solder Nodes / Circuit Dots */}
          <circle cx="240" cy="120" r="4.5" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
          <circle cx="320" cy="200" r="4.5" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
          <circle cx="260" cy="120" r="4" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
          <circle cx="260" cy="260" r="4" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
          <circle cx="280" cy="100" r="3.5" fill="#6ee7b7" stroke="#10b981" strokeWidth="1" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
          {/* =========================================================================
              LEFT COLUMN: FOR TRUCK OWNERS & 2x2 FEATURE CARDS GRID (Matches Reference)
              ========================================================================= */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="tv-tb-header-reveal text-center lg:text-left">
              <p className="text-xs sm:text-sm font-semibold text-slate-500 mb-0.5 tracking-normal">
                For Truck Owners & Transport Partners
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-[32px] font-black text-slate-950 tracking-tight leading-tight">
                Grow Your Transport<br />
                Business with Every<br />
                Journey.
              </h2>
              <p className="mt-1.5 text-slate-600 text-xs sm:text-sm font-normal leading-relaxed max-w-xl mx-auto lg:mx-0">
                Bring your trucks online, discover freight opportunities, connect with businesses, and manage your transportation activities through one simple platform.
              </p>
            </div>

            {/* 2x2 Feature Cards Grid (Matches Reference Image) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 mt-2.5 sm:mt-3">
              {driverBenefits.map((feature, idx) => {
                const IconComponent = feature.icon;
                return (
                  <div
                    key={idx}
                    className={`tv-tb-feature-reveal tv-tb-feature-delay-${idx}`}
                  >
                    <div className="tv-tb-feature-card h-full bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
                      {/* Top Solid Emerald Header Banner */}
                      <div className="tv-tb-feature-strip h-7 sm:h-7.5 bg-emerald-600 relative px-2.5 flex items-center">
                        <div className="tv-tb-feature-icon w-6.5 h-6.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shadow-xs translate-y-0.5">
                          <IconComponent className="w-3.5 h-3.5 text-emerald-700" />
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-2.5 sm:p-3 pt-2 flex flex-col">
                        <h3 className="text-sm sm:text-[14px] font-bold text-slate-950 mb-0.5 leading-snug">
                          {feature.title}
                        </h3>
                        <p className="text-xs sm:text-[12.5px] text-slate-600 font-normal leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Join as a Truck Owner CTA Button with Glowing Emerald Shadow: Non-redirecting */}
            <div className="tv-tb-cta-reveal mt-3.5 sm:mt-3 flex justify-center lg:justify-start">
              <button
                type="button"
                onClick={handleActionClick}
                className="tv-tb-cta-btn w-full sm:w-auto px-5 sm:px-6 py-2.5 sm:py-2.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-[0_0_18px_rgba(16,185,129,0.3)] group cursor-pointer"
              >
                <span>Join as a Truck Owner</span>
                <ArrowRight className="tv-tb-cta-arrow w-3.5 h-3.5 text-emerald-400" />
              </button>
            </div>
          </div>

          {/* =========================================================================
              RIGHT COLUMN: ACTIVE FLEET PORTAL MOCKUP (Matches Reference Image)
              ========================================================================= */}
          <div className="lg:col-span-6 relative">
            {/* Concentric Radiating Circuit Arcs around Portal Window */}
            <div className="tv-tb-circuit-breathe absolute -inset-8 pointer-events-none z-0 hidden sm:block">
              <svg className="w-full h-full overflow-visible" fill="none">
                <circle cx="52%" cy="50%" r="300" stroke="#10b981" strokeWidth="1" strokeOpacity="0.2" strokeDasharray="3 5" />
                <circle cx="52%" cy="50%" r="370" stroke="#10b981" strokeWidth="1" strokeOpacity="0.12" />
                {/* Node dots on orbit */}
                <circle cx="0%" cy="40%" r="5" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
                <circle cx="0%" cy="40%" r="9" stroke="#10b981" strokeWidth="1" strokeOpacity="0.4" />
                <circle cx="100%" cy="75%" r="4.5" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
              </svg>
            </div>

            <div className="tv-tb-mockup-reveal relative z-10">
              <div className="tv-tb-mockup-float relative">
                {/* Stacked Under-Card Layer 2 (Bottom-most 3D sheet) */}
                <div className="absolute -bottom-2.5 inset-x-8 h-5 bg-white/40 rounded-b-[18px] border-b border-x border-slate-200/60 shadow-2xs pointer-events-none z-0" />

                {/* Stacked Under-Card Layer 1 (Middle 3D sheet) */}
                <div className="absolute -bottom-1 inset-x-4 h-5 bg-white/70 rounded-b-[22px] border-b border-x border-slate-200/80 shadow-xs pointer-events-none z-0" />

                {/* Main Window Container */}
                <div className="bg-white/95 backdrop-blur-md rounded-[24px] border border-slate-200/90 shadow-xl shadow-slate-300/30 p-3.5 sm:p-4.5 relative z-10 flex flex-col gap-2.5 sm:gap-3">
                  {/* Header: Driver Operation Desk & KYC Approved */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[10.5px] sm:text-xs text-slate-500 font-medium">
                        Driver operation desk
                      </p>
                      <h3 className="text-sm sm:text-base font-black text-slate-950 tracking-tight mt-0.5">
                        Active Fleet Portal
                      </h3>
                    </div>

                    <div className="tv-tb-kyc-badge px-2.5 sm:px-3 py-1 rounded-full bg-emerald-600 text-white text-[10.5px] sm:text-xs font-bold flex items-center gap-1 shadow-xs">
                      <ShieldCheck className="w-3.5 h-3.5 text-white relative z-10" />
                      <span className="relative z-10">KYC Approved</span>
                    </div>
                  </div>

                  {/* Active Vehicle Info Box with Green Left Border Accent */}
                  <div className="tv-tb-portal-item tv-tb-portal-item-1 bg-white rounded-xl sm:rounded-2xl border border-slate-200/90 border-l-[4px] sm:border-l-[5px] border-l-[#00c982] p-2.5 sm:p-3 shadow-sm flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
                        <Truck className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-[13px] font-black text-slate-950 tracking-wider">
                          MH 12 AB 1234
                        </h4>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-0.5">
                          Open Body • 10 Tonnes
                        </p>
                      </div>
                    </div>

                    <span className="tv-tb-active-pill px-2.5 py-0.5 rounded-full bg-emerald-100/90 text-emerald-800 text-[10px] sm:text-[11px] font-bold shadow-[0_0_10px_rgba(16,185,129,0.25)] shrink-0">
                      Active
                    </span>
                  </div>

                  {/* Quick Actions (2x2 Grid) */}
                  <div className="tv-tb-portal-item tv-tb-portal-item-2">
                    <p className="text-[11px] sm:text-xs text-slate-500 font-semibold mb-1.5">
                      Quick Actions
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
                      {/* Action 1: Post Route Trip (Gradient Highlighted Card) */}
                      <div
                        onClick={handleActionClick}
                        className="tv-tb-quick-action bg-gradient-to-r from-emerald-100/80 via-emerald-50/60 to-emerald-50/40 rounded-xl border border-emerald-200/90 p-2 sm:p-2.5 flex items-center justify-between cursor-pointer group"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 group-hover:text-emerald-900">
                          <ArrowRight className="w-3.5 h-3.5 text-slate-700 group-hover:text-emerald-700" />
                          <span>Post Route Trip</span>
                        </div>
                        <ChevronRight className="tv-tb-quick-chevron w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                      </div>

                      {/* Action 2: Post Local Trip */}
                      <div
                        onClick={handleActionClick}
                        className="tv-tb-quick-action bg-white rounded-xl border border-slate-200/80 p-2 sm:p-2.5 flex items-center justify-between cursor-pointer group"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 group-hover:text-emerald-800">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-600" />
                          <span>Post Local Trip</span>
                        </div>
                        <ChevronRight className="tv-tb-quick-chevron w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                      </div>

                      {/* Action 3: My Active Trips */}
                      <div
                        onClick={handleActionClick}
                        className="tv-tb-quick-action bg-white rounded-xl border border-slate-200/80 p-2 sm:p-2.5 flex items-center justify-between cursor-pointer group"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 group-hover:text-emerald-800">
                          <Calendar className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-600" />
                          <span>My Active Trips</span>
                        </div>
                        <ChevronRight className="tv-tb-quick-chevron w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                      </div>

                      {/* Action 4: Digital Bilty */}
                      <div
                        onClick={handleActionClick}
                        className="tv-tb-quick-action bg-white rounded-xl border border-slate-200/80 p-2 sm:p-2.5 flex items-center justify-between cursor-pointer group"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 group-hover:text-emerald-800">
                          <FileText className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-600" />
                          <span>Digital Bilty</span>
                        </div>
                        <ChevronRight className="tv-tb-quick-chevron w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                      </div>
                    </div>
                  </div>

                  {/* Bottom New Booking Request Notification Box */}
                  <div className="tv-tb-portal-item tv-tb-portal-item-3 bg-slate-50/90 rounded-xl p-2 sm:p-2.5 border border-slate-200/70 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="relative flex h-2.5 w-2.5 shrink-0">
                        <span className="tv-tb-radar-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          New Booking Request
                        </p>
                        <p className="text-[10px] sm:text-[10.5px] text-slate-500 font-medium truncate">
                          Sangli → Pune • Industrial Cargo
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleActionClick}
                      className="tv-tb-review-btn px-4 py-1.5 rounded-full bg-slate-950 hover:bg-slate-900 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer active:scale-95 shrink-0"
                    >
                      <span className="relative z-10">Review</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
