import React, { useState, useEffect, useRef } from 'react';
import {
  Truck,
  MapPin,
  Phone,
  MessageSquare,
  CheckSquare,
  Route,
  RefreshCw,
  MessagesSquare,
  ArrowRight,
} from 'lucide-react';

interface TruckDiscoveryNetworkProps {
  onBookTruck?: (truckType?: string, origin?: string, dest?: string) => void;
}

interface TruckItem {
  id: string;
  title: string;
  verification: string;
  status: string;
  origin: string;
  destination: string;
  phone: string;
}

export const TruckDiscoveryNetwork: React.FC<TruckDiscoveryNetworkProps> = ({ onBookTruck }) => {
  const [inView, setInView] = useState(false);
  const [replaySeed, setReplaySeed] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  const handleStartBooking = () => {
    if (onBookTruck) {
      onBookTruck();
      return;
    }
    const el = document.getElementById('mobile-app');
    if (el) {
      const navbarHeight = 80;
      const offsetPosition = el.getBoundingClientRect().top + window.pageYOffset - navbarHeight;
      window.scrollTo({ top: Math.max(0, offsetPosition), behavior: 'smooth' });
    }
  };

  // Replayable scroll-triggered entrance (NO unobserve — replays every visit)
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      node?.classList.add('is-visible');
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.remove('is-visible');
          void node.offsetWidth;
          node.classList.add('is-visible');
          setInView(true);
          setReplaySeed((s) => s + 1);
        } else {
          node.classList.remove('is-visible');
          setInView(false);
        }
      },
      { threshold: 0.02 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const trucks: TruckItem[] = [
    {
      id: 'TRK-01',
      title: 'Open Body Truck • 10 Tonnes',
      verification: 'Aadhaar & RC Verified',
      status: 'Available',
      origin: 'Sangli',
      destination: 'Kolhapur',
      phone: '+919570071001',
    },
    {
      id: 'TRK-02',
      title: 'Closed Container • 14 Tonnes',
      verification: 'Aadhaar & RC Verified',
      status: 'Available',
      origin: 'Sangli',
      destination: 'Pune',
      phone: '+919570071001',
    },
  ];

  const features = [
    {
      title: 'Easy Booking Management',
      description:
        'Share your pickup location, delivery destination, cargo details, and preferred schedule to arrange your transportation easily.',
      icon: CheckSquare,
    },
    {
      title: 'Flexible Route Selection',
      description:
        'Find transport options for interstate deliveries, city-to-city movement, and local transportation requirements.',
      icon: Route,
    },
    {
      title: 'Easy Return Load Discovery',
      description:
        'Discover trucks looking for return loads and make transportation more efficient while reducing empty trips.',
      icon: RefreshCw,
    },
    {
      title: 'Direct Owner Communication',
      description:
        'Connect with truck owners through calls or WhatsApp to discuss availability, freight rates, and delivery schedules.',
      icon: MessagesSquare,
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="discovery"
      className="py-10 sm:py-6 lg:py-4 min-h-0 lg:min-h-[calc(100vh-80px)] flex flex-col justify-center bg-[#f1f6f8] border-b border-slate-200/90 scroll-mt-20 relative overflow-hidden"
    >
      {/* Scoped animations strictly for #discovery */}
      <style>{`
        /* 1. Scroll-Triggered Entrances */
        @keyframes discTbSlideUp {
          from {
            opacity: 0;
            transform: translate3d(0, 26px, 0);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes discTbFadeUp {
          from {
            opacity: 0;
            transform: translate3d(0, 20px, 0);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes discTbFeatureWave {
          from {
            opacity: 0;
            transform: translate3d(0, 22px, 0);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        #discovery .disc-tb-mockup-reveal {
          opacity: 0;
          transform: translate3d(0, 26px, 0);
          animation: none;
          will-change: transform, opacity;
        }
        #discovery.is-visible .disc-tb-mockup-reveal.is-visible {
          animation: discTbSlideUp 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #discovery .disc-tb-truck-reveal {
          opacity: 0;
          transform: translate3d(0, 18px, 0);
          animation: none;
          will-change: transform, opacity;
        }
        #discovery.is-visible .disc-tb-truck-reveal.is-visible {
          animation: discTbFadeUp 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #discovery .disc-tb-header-reveal {
          opacity: 0;
          transform: translate3d(0, 20px, 0);
          animation: none;
          will-change: transform, opacity;
        }
        #discovery.is-visible .disc-tb-header-reveal.is-visible {
          animation: discTbFadeUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #discovery .disc-tb-feature-reveal {
          opacity: 0;
          transform: translate3d(0, 22px, 0);
          animation: none;
          will-change: transform, opacity;
        }
        #discovery.is-visible .disc-tb-feature-reveal.is-visible {
          animation: discTbFeatureWave 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        /* Gentle continuous float on outer mockup card after settling */
        @keyframes discTbMockupFloat {
          0%, 100% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(0, -5px, 0);
          }
        }
        #discovery.is-visible .disc-tb-mockup-float.is-visible {
          animation: discTbMockupFloat 5s ease-in-out 0.85s infinite;
          will-change: transform;
        }

        /* 2. Live Route Node Glide + Available Pill Breathing Glow + Truck Card Hover */
        @keyframes discTbRouteGlide {
          0% {
            transform: translate3d(-18px, 0, 0);
          }
          100% {
            transform: translate3d(18px, 0, 0);
          }
        }
        #discovery .disc-tb-route-node {
          animation: discTbRouteGlide 3.5s ease-in-out infinite alternate;
          will-change: transform;
        }

        @keyframes discTbAvailablePulse {
          0%, 100% {
            opacity: 0.35;
            transform: scale(0.96);
          }
          50% {
            opacity: 0.9;
            transform: scale(1.05);
          }
        }
        #discovery .disc-tb-available-glow {
          animation: discTbAvailablePulse 2.4s ease-in-out infinite;
          will-change: transform, opacity;
        }

        #discovery .disc-tb-truck-card {
          transition:
            transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
            border-color 0.25s ease,
            box-shadow 0.25s ease;
          will-change: transform;
        }
        #discovery .disc-tb-truck-card:hover {
          transform: translate3d(0, -3px, 0);
          border-color: #10b981;
          box-shadow: 0 12px 24px -8px rgba(16, 185, 129, 0.22);
        }
        #discovery .disc-tb-mini-btn {
          transition:
            transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.2s ease,
            background-color 0.2s ease;
        }
        #discovery .disc-tb-mini-btn:hover {
          transform: translate3d(0, -1px, 0);
          box-shadow: 0 6px 14px -4px rgba(16, 185, 129, 0.3);
        }

        /* 3. Right 2x2 Feature Card Hover Lift & Icon Scale */
        #discovery .disc-tb-feature-card {
          transition:
            transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1),
            border-color 0.25s ease;
          will-change: transform;
        }
        #discovery .disc-tb-feature-card:hover {
          transform: translate3d(0, -5px, 0);
          box-shadow: 0 18px 34px -10px rgba(6, 78, 59, 0.14);
          border-color: #6ee7b7;
        }
        #discovery .disc-tb-feature-card .disc-tb-feature-banner {
          transition: background-color 0.25s ease;
        }
        #discovery .disc-tb-feature-card:hover .disc-tb-feature-banner {
          background-color: #10b981;
        }
        #discovery .disc-tb-feature-card .disc-tb-feature-icon {
          transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        }
        #discovery .disc-tb-feature-card:hover .disc-tb-feature-icon {
          transform: scale(1.12);
        }

        /* 4. Background Orbital Rings & Constellation Motion */
        @keyframes discTbOrbitSpin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        #discovery .disc-tb-orbit-spin {
          transform-origin: 48% 50%;
          animation: discTbOrbitSpin 40s linear infinite;
          will-change: transform;
        }

        @keyframes discTbConstellation {
          0% {
            opacity: 0.4;
          }
          100% {
            opacity: 0.9;
          }
        }
        #discovery .disc-tb-constellation {
          animation: discTbConstellation 4s ease-in-out infinite alternate;
          will-change: opacity;
        }

        /* 5. Primary CTA Button Micro-Interaction */
        #discovery .disc-tb-cta-btn {
          transition:
            transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.25s cubic-bezier(0.22, 1, 0.36, 1),
            background-color 0.2s ease;
        }
        #discovery .disc-tb-cta-btn:hover {
          transform: translate3d(0, -2px, 0);
          box-shadow: 0 14px 30px -6px rgba(16, 185, 129, 0.45);
        }
        #discovery .disc-tb-cta-btn .disc-tb-cta-arrow {
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        }
        #discovery .disc-tb-cta-btn:hover .disc-tb-cta-arrow {
          transform: translate3d(5px, 0, 0);
        }

        @media (prefers-reduced-motion: reduce) {
          #discovery .disc-tb-mockup-reveal,
          #discovery .disc-tb-truck-reveal,
          #discovery .disc-tb-header-reveal,
          #discovery .disc-tb-feature-reveal {
            opacity: 1 !important;
            transform: none !important;
            animation: none !important;
          }
          #discovery .disc-tb-mockup-float,
          #discovery .disc-tb-route-node,
          #discovery .disc-tb-available-glow,
          #discovery .disc-tb-orbit-spin,
          #discovery .disc-tb-constellation {
            animation: none !important;
          }
          #discovery .disc-tb-truck-card:hover,
          #discovery .disc-tb-mini-btn:hover,
          #discovery .disc-tb-feature-card:hover,
          #discovery .disc-tb-feature-card:hover .disc-tb-feature-icon,
          #discovery .disc-tb-cta-btn:hover,
          #discovery .disc-tb-cta-btn:hover .disc-tb-cta-arrow {
            transform: none !important;
          }
        }
      `}</style>

      {/* Ambient Lighting Glows */}
      <div className="absolute top-1/3 left-1/4 -translate-y-1/2 w-[550px] h-[350px] bg-emerald-500/8 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -top-10 -right-10 w-[450px] h-[350px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* =========================================================================
          BACKGROUND LINE ART: TOP-LEFT HIGHWAY FLYOVER & TOP-RIGHT INDIA NETWORK MAP
          ========================================================================= */}
      {/* 1. Top-Left Highway Interchange Flyover Vector Art */}
      <div className="absolute -top-6 -left-6 sm:-top-10 sm:-left-10 w-[260px] sm:w-[340px] lg:w-[400px] h-[240px] sm:h-[300px] pointer-events-none opacity-45 z-0">
        <svg className="w-full h-full overflow-visible" viewBox="0 0 400 320" fill="none">
          {/* Flyover Curves / Ramps */}
          <path
            d="M -40 180 C 60 160 140 140 220 80 C 280 30 350 -10 400 -20"
            stroke="#10b981"
            strokeWidth="3.5"
            strokeOpacity="0.45"
          />
          <path
            d="M -40 195 C 60 175 140 155 220 95 C 280 45 350 5 400 -5"
            stroke="#10b981"
            strokeWidth="1.5"
            strokeOpacity="0.35"
          />
          <path
            d="M -30 60 C 80 80 180 140 220 220 C 250 280 270 340 280 380"
            stroke="#10b981"
            strokeWidth="3.5"
            strokeOpacity="0.45"
          />
          <path
            d="M -15 50 C 95 70 195 130 235 210 C 265 270 285 330 295 370"
            stroke="#10b981"
            strokeWidth="1.5"
            strokeOpacity="0.35"
          />

          {/* Loop Ramps */}
          <path
            d="M 120 150 C 90 200 130 260 190 240 C 230 225 240 180 200 140 C 165 105 110 110 80 150"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeOpacity="0.35"
          />
          <path
            d="M 50 140 C 30 170 50 210 90 200 C 120 190 120 160 100 140 C 80 120 60 125 50 140"
            stroke="#10b981"
            strokeWidth="1.5"
            strokeOpacity="0.25"
          />

          {/* Flyover Support Pillars & Lane Markings */}
          <circle cx="160" cy="180" r="4.5" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
          <circle cx="210" cy="90" r="4" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
          <circle cx="230" cy="215" r="4" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
        </svg>
      </div>

      {/* 2. Top-Right India Map Line Art with Highway Network Nodes (Breathing Glow) */}
      <div className="disc-tb-constellation absolute top-0 right-0 sm:right-6 w-[240px] sm:w-[320px] lg:w-[380px] h-[280px] sm:h-[340px] pointer-events-none z-0 hidden sm:block">
        <svg className="w-full h-full overflow-visible" viewBox="0 0 380 340" fill="none">
          {/* India Stylized Boundary Line Art */}
          <path
            d="M 140 20 C 160 15 190 30 210 45 C 230 60 250 55 270 70 C 290 85 300 110 320 125 C 340 140 330 165 310 180 C 290 195 280 220 260 240 C 240 260 220 280 210 310 C 200 325 190 325 185 310 C 175 280 155 250 140 230 C 120 205 105 185 100 160 C 95 135 110 115 115 95 C 120 75 125 50 135 30 Z"
            stroke="#10b981"
            strokeWidth="1.5"
            strokeOpacity="0.35"
            strokeDasharray="3 4"
          />

          {/* Golden Quadrilateral / Highway Corridors across India */}
          <path
            d="M 175 75 L 285 130 L 225 260 L 135 180 Z"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeOpacity="0.5"
          />
          <path
            d="M 175 75 L 225 260"
            stroke="#10b981"
            strokeWidth="1.5"
            strokeOpacity="0.35"
            strokeDasharray="2 3"
          />
          <path
            d="M 135 180 L 285 130"
            stroke="#10b981"
            strokeWidth="1.5"
            strokeOpacity="0.35"
            strokeDasharray="2 3"
          />

          {/* Key Metro Highway Nodes */}
          <circle cx="175" cy="75" r="5" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
          <circle cx="285" cy="130" r="5" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
          <circle cx="225" cy="260" r="5" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
          <circle cx="135" cy="180" r="5" fill="#34d399" stroke="#059669" strokeWidth="1.5" />

          {/* Secondary Nodes */}
          <circle cx="205" cy="155" r="4" fill="#6ee7b7" stroke="#10b981" strokeWidth="1" />
          <circle cx="160" cy="120" r="3.5" fill="#6ee7b7" stroke="#10b981" strokeWidth="1" />
          <circle cx="240" cy="200" r="3.5" fill="#6ee7b7" stroke="#10b981" strokeWidth="1" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* =========================================================================
              LEFT COLUMN: TRUCK DISCOVERY APP/BROWSER WINDOW MOCKUP (COMPACT SIZED)
              ========================================================================= */}
          <div className="lg:col-span-5 relative max-w-[460px] mx-auto lg:mx-0 w-full">
            {/* Concentric Radiating Circuit Arcs around Window (Slow 40s Continuous Orbit) */}
            <div className="absolute -inset-6 pointer-events-none z-0 hidden sm:block">
              <svg className="disc-tb-orbit-spin w-full h-full overflow-visible" fill="none">
                <circle cx="48%" cy="50%" r="260" stroke="#10b981" strokeWidth="1" strokeOpacity="0.2" strokeDasharray="3 5" />
                <circle cx="48%" cy="50%" r="330" stroke="#10b981" strokeWidth="1" strokeOpacity="0.12" />
                {/* Node dots on orbit */}
                <circle cx="100%" cy="40%" r="4.5" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
                <circle cx="100%" cy="40%" r="8" stroke="#10b981" strokeWidth="1" strokeOpacity="0.4" />
                <circle cx="0%" cy="75%" r="4" fill="#34d399" stroke="#059669" strokeWidth="1.5" />
              </svg>
            </div>

            {/* Outer Entrance Wrapper + Inner Continuous Float Wrapper */}
            <div
              key={`mockup-${replaySeed}`}
              className={`disc-tb-mockup-reveal ${inView ? 'is-visible' : ''} relative z-10`}
            >
              <div className={`disc-tb-mockup-float ${inView ? 'is-visible' : ''} relative`}>
                {/* Stacked Under-Card Layer 2 (Bottom-most 3D sheet) */}
                <div className="absolute -bottom-2 inset-x-6 h-4 bg-white/40 rounded-b-[16px] border-b border-x border-slate-200/60 shadow-2xs pointer-events-none z-0" />

                {/* Stacked Under-Card Layer 1 (Middle 3D sheet) */}
                <div className="absolute -bottom-1 inset-x-3 h-4 bg-white/70 rounded-b-[20px] border-b border-x border-slate-200/80 shadow-xs pointer-events-none z-0" />

                {/* Main Window Container (Compact and neat) */}
                <div className="bg-white/95 backdrop-blur-md rounded-[22px] border border-slate-200/90 shadow-xl shadow-slate-300/30 p-3.5 sm:p-4 relative z-10 flex flex-col">
                  {/* Window Header Area: Title on Left, 3 Dots on Right */}
                  <div className="flex items-start justify-between mb-2.5 relative z-20">
                    {/* Left Header Title */}
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-slate-950 tracking-tight">
                        Truck Discovery Network
                      </h3>
                      <p className="text-xs text-slate-500 font-medium">
                        Filter by Route & Tonnage
                      </p>
                    </div>

                    {/* Right Top 3 Control Dots */}
                    <div className="flex items-center gap-1 pt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                    </div>
                  </div>

                  {/* Truck Cards Inside Window (Staggered 150ms entrance) */}
                  <div className="flex flex-col gap-2 relative z-20">
                    {trucks.map((truck, index) => (
                      <div
                        key={`${truck.id}-${replaySeed}`}
                        className={`disc-tb-truck-reveal ${inView ? 'is-visible' : ''}`}
                        style={{
                          animationDelay: inView ? `${(index + 1) * 150}ms` : undefined,
                        }}
                      >
                        <div
                          className={`disc-tb-truck-card bg-white rounded-xl border ${
                            index === 0
                              ? 'border-slate-200/90 border-l-[4px] border-l-[#00c982] shadow-sm'
                              : 'border-slate-200/90 shadow-xs'
                          } p-2.5 sm:p-3 flex flex-col gap-1.5 sm:gap-2 group`}
                        >
                          {/* Truck Top Info */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                <Truck className="w-4 h-4 text-emerald-700" />
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-xs sm:text-[13px] font-bold text-slate-950 group-hover:text-emerald-800 transition-colors truncate">
                                  {truck.title}
                                </h4>
                                <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
                                  {truck.verification}
                                </p>
                              </div>
                            </div>

                            <span className="relative px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] sm:text-xs font-bold shrink-0">
                              <span
                                aria-hidden="true"
                                className="disc-tb-available-glow absolute inset-0 rounded-full bg-emerald-400/25 pointer-events-none"
                              />
                              <span className="relative z-10">{truck.status}</span>
                            </span>
                          </div>

                          {/* Route Bar with Connected Gradient Highway Track and Gliding Arrow Node */}
                          <div className="bg-[#f0fbf6] rounded-lg py-1 px-2.5 border border-emerald-100/90 flex items-center justify-between gap-1.5 text-[11px] sm:text-[12.5px] font-semibold text-slate-800">
                            <div className="flex items-center gap-1 min-w-0 shrink-0">
                              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate">{truck.origin}</span>
                            </div>

                            {/* Glowing Green Highway Route Connection Bar */}
                            <div className="flex-1 mx-1 sm:mx-2 min-w-[28px] relative flex items-center justify-center">
                              <div className="w-full h-1 bg-gradient-to-r from-emerald-400 via-emerald-300 to-emerald-400 rounded-full" />
                              <div
                                className="disc-tb-route-node absolute w-4 h-4 rounded-full bg-white border border-emerald-300 text-emerald-600 flex items-center justify-center shadow-xs text-[9px] font-bold"
                                style={{ animationDelay: index === 1 ? '-1.75s' : '0s' }}
                              >
                                →
                              </div>
                            </div>

                            <div className="flex items-center gap-1 min-w-0 shrink-0">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">{truck.destination}</span>
                            </div>
                          </div>

                          {/* Action Buttons: Non-redirecting */}
                          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={(e) => e.preventDefault()}
                              className="disc-tb-mini-btn py-2 sm:py-1.5 px-2 rounded-lg bg-[#0B132B] hover:bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer"
                            >
                              <Phone className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Call Driver</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => e.preventDefault()}
                              className="disc-tb-mini-btn py-2 sm:py-1.5 px-2 rounded-lg bg-[#e8fbf3] hover:bg-emerald-100/80 text-slate-800 border border-[#a7f3d0] font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                              <span>WhatsApp</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* =========================================================================
              RIGHT COLUMN: 2x2 FEATURE CARDS GRID & HEADER (LARGER BOXES & CLEAR TEXT)
              ========================================================================= */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div
              key={`header-${replaySeed}`}
              className={`disc-tb-header-reveal ${inView ? 'is-visible' : ''} text-center lg:text-left`}
            >
              <p className="text-xs sm:text-sm font-semibold text-slate-500 mb-0.5 tracking-normal">
                For Businesses & Freight Owners
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-[32px] font-black text-slate-950 tracking-tight leading-tight">
                The Right Truck. The Right Route.<br />
                <span className="text-emerald-600">The Right Delivery.</span>
              </h2>
              <p className="mt-1.5 text-slate-600 text-xs sm:text-sm font-normal leading-relaxed max-w-xl mx-auto lg:mx-0">
                Discover reliable transport options for your business. Connect with truck owners, simplify booking arrangements, and manage your goods transportation across India.
              </p>
            </div>

            {/* 2x2 Feature Cards Grid (Separate Entrance Wrapper & Hover Card) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 mt-2.5 sm:mt-3">
              {features.map((feature, idx) => {
                const IconComponent = feature.icon;
                return (
                  <div
                    key={`${feature.title}-${replaySeed}`}
                    className={`disc-tb-feature-reveal ${inView ? 'is-visible' : ''} flex`}
                    style={{
                      animationDelay: inView ? `${idx * 100}ms` : undefined,
                    }}
                  >
                    <div className="disc-tb-feature-card w-full bg-white rounded-xl sm:rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
                      {/* Top Solid Emerald Header Banner */}
                      <div className="disc-tb-feature-banner h-7.5 sm:h-8 bg-emerald-600 relative px-3 sm:px-3.5 flex items-center">
                        <div className="disc-tb-feature-icon w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shadow-xs translate-y-0.5">
                          <IconComponent className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700" />
                        </div>
                      </div>

                      {/* Card Body with Clear Readable Font Sizes */}
                      <div className="p-2.5 sm:p-3 pt-2 flex flex-col">
                        <h3 className="text-sm sm:text-[15px] font-bold text-slate-950 mb-1 leading-snug">
                          {feature.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-slate-600 font-normal leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Start Booking Trucks CTA Button with Glowing Emerald Shadow */}
            <div className="mt-3.5 sm:mt-3 flex justify-center lg:justify-start">
              <button
                type="button"
                onClick={handleStartBooking}
                className="disc-tb-cta-btn w-full sm:w-auto px-5 sm:px-6 py-2.5 sm:py-2.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-[0_0_18px_rgba(16,185,129,0.3)] active:scale-95 cursor-pointer"
              >
                <span>Start Booking Trucks</span>
                <ArrowRight className="disc-tb-cta-arrow w-4 h-4 text-emerald-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
