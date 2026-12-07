import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Truck,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { INDIA_STATE_PATHS } from './IndiaMapPaths';

interface ContactSectionProps {
  onOpenBooking?: () => void;
}

interface RouteOption {
  id: string;
  tag: string;
  badgeType: 'verified' | 'return' | 'express' | 'daily' | 'freight';
  route: string;
  displayRoute: string;
  type: string;
  origin: string;
  dest: string;
}

interface MapTruckProps {
  x: number;
  y: number;
  angle: number;
  delay?: string;
}

const MapTruck: React.FC<MapTruckProps> = ({ x, y, angle, delay = '0s' }) => (
  <g
    transform={`translate(${x}, ${y}) rotate(${angle}) scale(1.22)`}
    className="select-none"
    filter="drop-shadow(0 2px 4px rgba(15, 23, 42, 0.45))"
  >
    <g className="ct-tb-map-truck-glide" style={{ animationDelay: delay }}>
      {/* Truck Container / Body */}
      <rect x="-11" y="-5.5" width="14" height="11" rx="1.8" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
      <line x1="-7" y1="-4.5" x2="-7" y2="4.5" stroke="#475569" strokeWidth="0.8" />
      <line x1="-3" y1="-4.5" x2="-3" y2="4.5" stroke="#475569" strokeWidth="0.8" />
      <line x1="1" y1="-4.5" x2="1" y2="4.5" stroke="#475569" strokeWidth="0.8" />
      {/* Cab */}
      <path d="M 3 -3.5 H 9 L 11.5 0.5 V 5.5 H 3 V -3.5 Z" fill="#0f172a" stroke="#020617" strokeWidth="1" />
      <path d="M 4 -1.5 H 8.5 L 10 1 H 4 V -1.5 Z" fill="#64748b" />
      {/* Headlight beam */}
      <circle cx="11.2" cy="3.5" r="1.1" fill="#facc15" />
      {/* Wheels with Green Alloy Hubs */}
      <circle cx="-6.5" cy="6.5" r="2.4" fill="#020617" stroke="#10b981" strokeWidth="0.9" />
      <circle cx="-6.5" cy="6.5" r="0.9" fill="#e2e8f0" />
      <circle cx="5.5" cy="6.5" r="2.4" fill="#020617" stroke="#10b981" strokeWidth="0.9" />
      <circle cx="5.5" cy="6.5" r="0.9" fill="#e2e8f0" />
    </g>
  </g>
);

export const ContactSection: React.FC<ContactSectionProps> = ({ onOpenBooking }) => {
  const routesList: RouteOption[] = [
    {
      id: 'r1',
      tag: 'VERIFIED TRUCK',
      badgeType: 'verified',
      route: 'Sangli → Pune',
      displayRoute: 'Sangli → Pune',
      type: '10-Ton Open Body',
      origin: 'Sangli (MH)',
      dest: 'Pune (MH)',
    },
    {
      id: 'r2',
      tag: 'RETURN TRIP',
      badgeType: 'return',
      route: 'Sangli → Kolh.',
      displayRoute: 'Sangli → Kolhapur',
      type: '14-Ton Container',
      origin: 'Sangli (MH)',
      dest: 'Kolhapur (MH)',
    },
    {
      id: 'r3',
      tag: 'INTER CITY EXPRESS',
      badgeType: 'express',
      route: 'Pune → Mumbai',
      displayRoute: 'Pune → Mumbai',
      type: '20-Ton Multi-Axle',
      origin: 'Pune (MH)',
      dest: 'Mumbai (MH)',
    },
    {
      id: 'r4',
      tag: 'DAILY HAUL',
      badgeType: 'daily',
      route: 'Kolhapur → Pune',
      displayRoute: 'Kolhapur → Pune',
      type: '12-Ton Closed Body',
      origin: 'Kolhapur (MH)',
      dest: 'Pune (MH)',
    },
    {
      id: 'r5',
      tag: 'VERIFIED FREIGHT',
      badgeType: 'freight',
      route: 'Satara → Mumbai',
      displayRoute: 'Satara → Mumbai',
      type: '16-Ton Container',
      origin: 'Satara (MH)',
      dest: 'Mumbai (MH)',
    },
  ];

  const [activeRouteIndex, setActiveRouteIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const selectedRoute = routesList[activeRouteIndex];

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

  // Auto-cycle through active freight route cards every 2.8 seconds (pauses on hover)
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setActiveRouteIndex((prev) => (prev + 1) % routesList.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [isPaused, routesList.length]);

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="py-10 sm:py-6 lg:py-7 min-h-0 lg:min-h-[calc(100vh-80px)] flex flex-col justify-center bg-gradient-to-br from-[#f2faf6] via-[#fafdfb] to-[#e6f7ef] border-b border-slate-200/90 scroll-mt-20 relative overflow-hidden"
    >
      <style>{`
        /* Scoped exclusively to #contact ("Trucks Moving Across India.") */
        @keyframes ctTbHeaderReveal {
          0% {
            opacity: 0;
            transform: translate3d(0, 20px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes ctTbMapReveal {
          0% {
            opacity: 0;
            transform: scale(0.96);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes ctTbRouteCardReveal {
          0% {
            opacity: 0;
            transform: translate3d(0, 20px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes ctTbSummaryReveal {
          0% {
            opacity: 0;
            transform: translate3d(0, 22px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes ctTbRouteDashFlow {
          0% {
            stroke-dashoffset: 17;
          }
          100% {
            stroke-dashoffset: 0;
          }
        }

        @keyframes ctTbMapTruckGlide {
          0% {
            transform: translate3d(-7px, 0, 0);
          }
          100% {
            transform: translate3d(7px, 0, 0);
          }
        }

        @keyframes ctTbCityRadar {
          0% {
            transform: scale(0.85);
            opacity: 0.55;
          }
          75%, 100% {
            transform: scale(1.65);
            opacity: 0;
          }
        }

        @keyframes ctTbPillRadar {
          0% {
            transform: scale(1);
            opacity: 0.75;
          }
          75%, 100% {
            transform: scale(2.1);
            opacity: 0;
          }
        }

        @keyframes ctTbSummaryCrossfade {
          0% {
            opacity: 0;
            transform: translate3d(0, 6px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes ctTbTrackTruckGlide {
          0% {
            transform: translate3d(-14px, 0, 0);
          }
          100% {
            transform: translate3d(14px, 0, 0);
          }
        }

        @keyframes ctTbRouteBarProgress {
          0% {
            transform: scaleX(0);
          }
          100% {
            transform: scaleX(1);
          }
        }

        /* 1. Initial hidden states for scroll replay */
        #contact .ct-tb-header-reveal,
        #contact .ct-tb-map-reveal,
        #contact .ct-tb-route-reveal,
        #contact .ct-tb-summary-reveal {
          opacity: 0;
          will-change: transform, opacity;
        }

        #contact .ct-tb-header-reveal,
        #contact .ct-tb-route-reveal {
          transform: translate3d(0, 20px, 0);
        }

        #contact .ct-tb-map-reveal {
          transform: scale(0.96);
        }

        #contact .ct-tb-summary-reveal {
          transform: translate3d(0, 22px, 0);
        }

        /* Active entrance playback */
        #contact.is-visible .ct-tb-header-reveal {
          animation: ctTbHeaderReveal 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #contact.is-visible .ct-tb-map-reveal {
          animation: ctTbMapReveal 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #contact.is-visible .ct-tb-route-reveal {
          animation: ctTbRouteCardReveal 0.68s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        #contact.is-visible .ct-tb-route-delay-0 { animation-delay: 0ms; }
        #contact.is-visible .ct-tb-route-delay-1 { animation-delay: 90ms; }
        #contact.is-visible .ct-tb-route-delay-2 { animation-delay: 180ms; }
        #contact.is-visible .ct-tb-route-delay-3 { animation-delay: 270ms; }
        #contact.is-visible .ct-tb-route-delay-4 { animation-delay: 360ms; }

        #contact.is-visible .ct-tb-summary-reveal {
          animation: ctTbSummaryReveal 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.3s both;
        }

        /* 2. India Map Flowing Routes, Moving Trucks & City Radar Pins */
        #contact .ct-tb-route-flow {
          animation: ctTbRouteDashFlow 1.15s linear infinite;
        }

        #contact .ct-tb-map-truck-glide {
          animation: ctTbMapTruckGlide 3.2s ease-in-out infinite alternate;
          will-change: transform;
        }

        #contact .ct-tb-city-radar {
          transform-box: fill-box;
          transform-origin: center;
          animation: ctTbCityRadar 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
          will-change: transform, opacity;
        }

        /* 3. Route Cards Hover & Active Selection Sync (isolated from entrance wrapper) */
        #contact .ct-tb-route-card {
          transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1),
                      border-color 0.28s ease;
          will-change: transform;
        }

        #contact .ct-tb-route-card--active {
          transform: translate3d(0, -2px, 0);
        }

        #contact .ct-tb-route-card:hover {
          transform: translate3d(0, -4px, 0);
          border-color: #10b981;
          box-shadow: 0 12px 26px -8px rgba(16, 185, 129, 0.22), 0 4px 12px -4px rgba(15, 23, 42, 0.08);
        }

        #contact .ct-tb-route-progress {
          transform-origin: left center;
          animation: ctTbRouteBarProgress 2.8s linear both;
          will-change: transform;
        }

        /* 4. Bottom Live Summary Crossfade & Track Truck Glide */
        #contact .ct-tb-summary-sync {
          animation: ctTbSummaryCrossfade 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
          will-change: transform, opacity;
        }

        #contact .ct-tb-track-truck {
          animation: ctTbTrackTruckGlide 3.5s ease-in-out infinite alternate;
          will-change: transform;
        }

        /* 5. Top Live Pill Radar & Book Now CTA Micro-Interaction */
        #contact .ct-tb-pill-radar {
          animation: ctTbPillRadar 2.1s cubic-bezier(0.22, 1, 0.36, 1) infinite;
          will-change: transform, opacity;
        }

        #contact .ct-tb-cta-btn {
          transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.26s cubic-bezier(0.22, 1, 0.36, 1),
                      background-color 0.2s ease;
          will-change: transform;
        }

        #contact .ct-tb-cta-btn:hover {
          transform: translate3d(0, -2px, 0);
          box-shadow: 0 10px 24px -4px rgba(6, 78, 59, 0.45), 0 4px 14px rgba(16, 185, 129, 0.28);
        }

        #contact .ct-tb-cta-btn:active {
          transform: scale(0.96);
        }

        #contact .ct-tb-cta-arrow {
          transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }

        #contact .ct-tb-cta-btn:hover .ct-tb-cta-arrow {
          transform: translate3d(5px, 0, 0);
        }

        @media (prefers-reduced-motion: reduce) {
          #contact .ct-tb-header-reveal,
          #contact .ct-tb-map-reveal,
          #contact .ct-tb-route-reveal,
          #contact .ct-tb-summary-reveal,
          #contact .ct-tb-summary-sync {
            opacity: 1 !important;
            transform: none !important;
            animation: none !important;
          }

          #contact .ct-tb-route-flow,
          #contact .ct-tb-map-truck-glide,
          #contact .ct-tb-city-radar,
          #contact .ct-tb-pill-radar,
          #contact .ct-tb-track-truck,
          #contact .ct-tb-route-progress {
            animation: none !important;
          }

          #contact .ct-tb-route-card,
          #contact .ct-tb-cta-btn,
          #contact .ct-tb-cta-arrow {
            transition: none !important;
          }
        }
      `}</style>
      {/* Ambient Lighting Glows */}
      <div className="absolute top-1/3 left-10 -translate-y-1/2 w-[480px] h-[380px] bg-emerald-400/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 right-10 -translate-y-1/2 w-[450px] h-[350px] bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        {/* =========================================================================
            1. SECTION HEADER (Matches Reference Image)
            ========================================================================= */}
        <div className="ct-tb-header-reveal text-center max-w-3xl mx-auto mb-3 sm:mb-4 lg:mb-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-slate-200/90 text-slate-700 text-xs font-semibold mb-1.5 shadow-2xs">
            <div className="relative w-4 h-4 rounded-full bg-slate-800 text-white flex items-center justify-center shrink-0">
              <span className="ct-tb-pill-radar absolute inset-0 rounded-full border border-emerald-400 bg-emerald-400/30 pointer-events-none" />
              <Truck className="w-2.5 h-2.5 text-emerald-400 relative z-10" />
            </div>
            <span>Live transportation network</span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-black text-slate-950 tracking-tight leading-tight">
            Trucks Moving Across India.
          </h2>

          <p className="mt-1 text-slate-600 text-xs sm:text-sm font-normal max-w-xl mx-auto leading-relaxed">
            See active routes connecting shippers and drivers across the state.
          </p>
        </div>

        {/* =========================================================================
            2. MIDDLE GRID: ACCURATE INDIA MAP (LEFT) + 5 ROUTE CARDS (RIGHT)
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 lg:gap-6 items-center mb-3 sm:mb-4">
          {/* -----------------------------------------------------------------------
              LEFT COLUMN: REAL GEOGRAPHICAL INDIA MAP (Matches Reference Image Exactly)
              ----------------------------------------------------------------------- */}
          <div className="ct-tb-map-reveal lg:col-span-5 relative w-full h-[290px] sm:h-[340px] lg:h-[370px] flex items-center justify-center">
            {/* Atmospheric Backdrop Glow to give the white map solid contrast & depth */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_45%_50%,rgba(16,185,129,0.18)_0%,rgba(14,165,233,0.12)_45%,transparent_75%)] blur-2xl pointer-events-none" />

            <svg
              viewBox="0 0 405 448"
              fill="none"
              className="w-full h-full max-h-[370px] overflow-visible select-none relative z-10"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <filter id="indiaMapShadow" x="-15%" y="-15%" width="130%" height="130%">
                  <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#0f172a" floodOpacity="0.16" />
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.08" />
                </filter>
                <linearGradient id="stateGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#f8fafc" />
                </linearGradient>
              </defs>

              {/* Realistic Geographic States of India with High Contrast Definition */}
              <g filter="url(#indiaMapShadow)">
                {/* Silhouette Underlay for Bold Outer Perimeter */}
                {INDIA_STATE_PATHS.map((state) => (
                  <path
                    key={`outer-${state.name}`}
                    d={state.d}
                    fill="#ffffff"
                    stroke="#475569"
                    strokeWidth="2.0"
                    strokeLinejoin="round"
                  />
                ))}

                {/* State Surface & Crisp Internal State Borders */}
                {INDIA_STATE_PATHS.map((state) => (
                  <path
                    key={state.name}
                    d={state.d}
                    fill="url(#stateGradient)"
                    stroke="#64748b"
                    strokeWidth="1.15"
                    strokeLinejoin="round"
                    className="hover:fill-emerald-100/70 transition-colors cursor-pointer"
                  />
                ))}
              </g>

              {/* Highway Corridor 1: Delhi -> Ahmedabad -> Mumbai (Glow & Dashed Track) */}
              <path
                d="M 125 112 C 90 145 68 170 62 197 C 58 220 62 240 66 257"
                stroke="#06b6d4"
                strokeWidth="6"
                strokeOpacity="0.4"
                strokeLinecap="round"
              />
              <path
                d="M 125 112 C 90 145 68 170 62 197 C 58 220 62 240 66 257"
                stroke="#059669"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="5 3.5"
                className="ct-tb-route-flow"
              />

              {/* Highway Corridor 2: Delhi -> Kolkata */}
              <path
                d="M 125 112 C 170 145 225 185 276 204"
                stroke="#06b6d4"
                strokeWidth="6"
                strokeOpacity="0.4"
                strokeLinecap="round"
              />
              <path
                d="M 125 112 C 170 145 225 185 276 204"
                stroke="#059669"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="5 3.5"
                className="ct-tb-route-flow"
              />

              {/* Highway Corridor 3: Mumbai -> Kolkata cross-corridor */}
              <path
                d="M 66 257 C 105 220 180 185 276 204"
                stroke="#0284c7"
                strokeWidth="5"
                strokeOpacity="0.35"
                strokeLinecap="round"
              />
              <path
                d="M 66 257 C 105 220 180 185 276 204"
                stroke="#0284c7"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="5 3.5"
                className="ct-tb-route-flow"
              />

              {/* Highway Corridor 4: Mumbai -> Pune -> Sangli -> South */}
              <path
                d="M 66 257 C 72 270 82 280 86 291 C 95 325 115 365 133 387"
                stroke="#06b6d4"
                strokeWidth="6"
                strokeOpacity="0.4"
                strokeLinecap="round"
              />
              <path
                d="M 66 257 C 72 270 82 280 86 291 C 95 325 115 365 133 387"
                stroke="#059669"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="5 3.5"
                className="ct-tb-route-flow"
              />

              {/* Beacon Nodes with Pulsing Radar Rings */}
              {/* 1. Delhi Node (North Hub) */}
              <circle cx="125" cy="112" r="18" fill="#06b6d4" className="ct-tb-city-radar" />
              <circle cx="125" cy="112" r="10" fill="#14b8a6" opacity="0.45" />
              <circle cx="125" cy="112" r="4.5" fill="#0d9488" stroke="#ffffff" strokeWidth="1.8" />

              {/* 2. Ahmedabad/Gujarat Node */}
              <circle cx="62" cy="197" r="11" fill="#10b981" className="ct-tb-city-radar" style={{ animationDelay: '0.4s' }} />
              <circle cx="62" cy="197" r="3.8" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />

              {/* 3. Mumbai Node (West Coast) */}
              <circle cx="66" cy="257" r="16" fill="#0284c7" className="ct-tb-city-radar" style={{ animationDelay: '0.8s' }} />
              <circle cx="66" cy="257" r="9" fill="#0284c7" opacity="0.5" />
              <circle cx="66" cy="257" r="4.5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.8" />

              {/* 4. Pune / Sangli Node */}
              <circle cx="86" cy="291" r="11" fill="#10b981" className="ct-tb-city-radar" style={{ animationDelay: '1.2s' }} />
              <circle cx="86" cy="291" r="3.8" fill="#059669" stroke="#ffffff" strokeWidth="1.5" />

              {/* 5. Kolkata Node (East Hub) */}
              <circle cx="276" cy="204" r="16" fill="#06b6d4" className="ct-tb-city-radar" style={{ animationDelay: '1.6s' }} />
              <circle cx="276" cy="204" r="9" fill="#0d9488" opacity="0.45" />
              <circle cx="276" cy="204" r="4.5" fill="#0d9488" stroke="#ffffff" strokeWidth="1.8" />

              {/* 6. South Hub Node */}
              <circle cx="133" cy="387" r="16" fill="#0284c7" className="ct-tb-city-radar" style={{ animationDelay: '2s' }} />
              <circle cx="133" cy="387" r="9" fill="#0284c7" opacity="0.5" />
              <circle cx="133" cy="387" r="4.5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.8" />

              {/* 5 Angled Highway Commercial Trucks */}
              {/* Truck 1: Delhi -> Gujarat route, angled -45° moving south */}
              <MapTruck x={92} y={152} angle={-45} delay="0s" />

              {/* Truck 2: Delhi -> Kolkata route, angled +25° moving east */}
              <MapTruck x={205} y={166} angle={25} delay="-0.6s" />

              {/* Truck 3: Central West -> East corridor, angled -32° moving north-east */}
              <MapTruck x={120} y={218} angle={-32} delay="-1.2s" />

              {/* Truck 4: Maharashtra South route, angled +30° moving south */}
              <MapTruck x={82} y={300} angle={30} delay="-1.8s" />

              {/* Truck 5: Southern terminal route, angled +5° arriving south */}
              <MapTruck x={116} y={384} angle={5} delay="-2.4s" />
            </svg>
          </div>

          {/* -----------------------------------------------------------------------
              RIGHT COLUMN: 5 ROUTE CARDS (ROW 1: 3 CARDS, ROW 2: 2 CARDS)
              ----------------------------------------------------------------------- */}
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="lg:col-span-7 flex flex-col justify-center gap-2.5 sm:gap-3"
          >
            {/* ROW 1: 3 CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {routesList.slice(0, 3).map((item, idx) => {
                const isSelected = activeRouteIndex === idx;
                return (
                  <div
                    key={item.id}
                    className={`ct-tb-route-reveal ct-tb-route-delay-${idx} h-full`}
                  >
                    <div
                      onClick={() => setActiveRouteIndex(idx)}
                      className={`ct-tb-route-card h-full relative overflow-hidden rounded-xl sm:rounded-2xl p-2.5 sm:p-3 cursor-pointer flex flex-col justify-between border ${
                        isSelected
                          ? 'ct-tb-route-card--active bg-white border-2 border-slate-950 shadow-lg ring-2 ring-emerald-500/20'
                          : 'bg-white border-slate-200/90 shadow-2xs'
                      }`}
                    >
                      <div>
                        {/* Badge Row */}
                        <div className="flex items-center justify-between mb-1">
                          <span
                            className={`text-[9px] sm:text-[9.5px] font-bold px-2 py-0.5 rounded-md inline-block uppercase tracking-wider ${
                              item.badgeType === 'return'
                                ? 'bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0]'
                                : 'bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]'
                            }`}
                          >
                            {item.tag}
                          </span>

                          {/* Special Icon next to badge (Matches Reference) */}
                          {item.badgeType === 'verified' && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                          )}
                          {item.badgeType === 'return' && (
                            <Truck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </div>

                        {/* Route Title */}
                        <div className="text-xs sm:text-[13.5px] font-black text-slate-950 tracking-tight truncate">
                          {item.route}
                        </div>
                      </div>

                      {/* Vehicle Type Subtitle */}
                      <div className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-1 truncate">
                        {item.type}
                      </div>

                      {/* Subtle Auto-Cycle Progress Bar on Active Card */}
                      {isSelected && !isPaused && (
                        <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-emerald-100/70">
                          <div className="ct-tb-route-progress h-full bg-emerald-500" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ROW 2: 2 CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full lg:max-w-[75%] xl:max-w-[70%]">
              {routesList.slice(3, 5).map((item, idx) => {
                const actualIndex = idx + 3;
                const isSelected = activeRouteIndex === actualIndex;
                return (
                  <div
                    key={item.id}
                    className={`ct-tb-route-reveal ct-tb-route-delay-${actualIndex} h-full`}
                  >
                    <div
                      onClick={() => setActiveRouteIndex(actualIndex)}
                      className={`ct-tb-route-card h-full relative overflow-hidden rounded-xl sm:rounded-2xl p-2.5 sm:p-3 cursor-pointer flex flex-col justify-between border ${
                        isSelected
                          ? 'ct-tb-route-card--active bg-white border-2 border-slate-950 shadow-lg ring-2 ring-emerald-500/20'
                          : 'bg-white border-slate-200/90 shadow-2xs'
                      }`}
                    >
                      <div>
                        {/* Badge Row */}
                        <div className="flex items-center justify-between mb-1">
                          <span
                            className={`text-[9px] sm:text-[9.5px] font-bold px-2 py-0.5 rounded-md inline-block uppercase tracking-wider ${
                              item.badgeType === 'daily'
                                ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                : 'bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]'
                            }`}
                          >
                            {item.tag}
                          </span>
                        </div>

                        {/* Route Title */}
                        <div className="text-xs sm:text-[13.5px] font-black text-slate-950 tracking-tight truncate">
                          {item.route}
                        </div>
                      </div>

                      {/* Vehicle Type Subtitle */}
                      <div className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-1 truncate">
                        {item.type}
                      </div>

                      {/* Subtle Auto-Cycle Progress Bar on Active Card */}
                      {isSelected && !isPaused && (
                        <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-emerald-100/70">
                          <div className="ct-tb-route-progress h-full bg-emerald-500" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* =========================================================================
            3. FULL-WIDTH FEATURED ROUTE HAUL CARD (Matches Reference Image)
            ========================================================================= */}
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="ct-tb-summary-reveal bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 border border-slate-200/90 shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-3 sm:gap-4 relative overflow-hidden"
        >
          <div key={selectedRoute.id} className="ct-tb-summary-sync flex-1 min-w-0">
            {/* Top Badges */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-1">
              <span className="px-2.5 py-0.5 rounded-md bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wider">
                {selectedRoute.tag}
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-[#ecfdf5] border border-[#a7f3d0] text-[#047857] text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wider">
                Direct Freight
              </span>
            </div>

            {/* Main Interactive Route Row with Moving Cargo Truck along Dashed Corridor */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-3 text-[17px] sm:text-xl font-black text-slate-950">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500 shrink-0" />
                <span>{selectedRoute.origin}</span>
                <span className="text-slate-400 font-medium mx-0.5 sm:mx-1">→</span>
                <span>{selectedRoute.dest}</span>
              </div>

              {/* Highway Dashed Corridor with Truck and Target Nodes (Visible on Mobile & Desktop) */}
              <div className="flex items-center gap-1.5 text-slate-600 pl-5 sm:pl-0 sm:px-2 shrink-0 py-0.5 sm:py-0">
                {/* Origin Target Node */}
                <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border-2 border-slate-700 flex items-center justify-center relative z-10 bg-white shrink-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                </div>

                {/* Left Dashed Highway Track */}
                <div className="w-10 sm:w-8 lg:w-12 border-b-2 border-dashed border-slate-400" />

                {/* 2D Commercial Cargo Container Truck Graphic */}
                <div className="ct-tb-track-truck flex items-center px-0.5 sm:px-1 relative z-10 shrink-0">
                  <svg viewBox="0 0 44 26" fill="none" className="w-8 h-5 sm:w-9 sm:h-6 drop-shadow-xs" xmlns="http://www.w3.org/2000/svg">
                    {/* Container Body with Ribs */}
                    <rect x="2" y="2" width="24" height="17" rx="2" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
                    <line x1="7" y1="4" x2="7" y2="17" stroke="#475569" strokeWidth="0.8" opacity="0.6" />
                    <line x1="12" y1="4" x2="12" y2="17" stroke="#475569" strokeWidth="0.8" opacity="0.6" />
                    <line x1="17" y1="4" x2="17" y2="17" stroke="#475569" strokeWidth="0.8" opacity="0.6" />
                    <line x1="22" y1="4" x2="22" y2="17" stroke="#475569" strokeWidth="0.8" opacity="0.6" />

                    {/* Truck Front High-Cab */}
                    <path d="M26 6 H34 C35.5 6 37 7.5 38 9.5 L41 14 V19 H26 V6 Z" fill="#334155" stroke="#1e293b" strokeWidth="1" />
                    <path d="M28 8 H33 L35.5 13 H28 V8 Z" fill="#0f172a" />

                    {/* Headlight */}
                    <circle cx="39.5" cy="16.5" r="1.2" fill="#fde047" />

                    {/* Wheels */}
                    <circle cx="8" cy="20" r="3.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
                    <circle cx="8" cy="20" r="1.2" fill="#e2e8f0" />

                    <circle cx="21" cy="20" r="3.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
                    <circle cx="21" cy="20" r="1.2" fill="#e2e8f0" />

                    <circle cx="35" cy="20" r="3.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
                    <circle cx="35" cy="20" r="1.2" fill="#e2e8f0" />
                  </svg>
                </div>

                {/* Right Dashed Highway Track with Arrow */}
                <div className="w-10 sm:w-8 lg:w-12 border-b-2 border-dashed border-slate-400 relative">
                  <span className="absolute -right-1 -top-2 text-slate-500 font-bold text-[10px]">›</span>
                </div>

                {/* Destination Target Node */}
                <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border-2 border-slate-700 flex items-center justify-center relative z-10 bg-white shrink-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                </div>
              </div>
            </div>

            {/* Subtext with Checkmark Badge & ID Badge */}
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs sm:text-[13px] text-slate-600 font-normal mt-1 sm:mt-0.5 leading-relaxed">
              <span>{selectedRoute.type} • Aadhaar & RC Verified Driver • Direct Connect</span>
              <span className="inline-flex items-center gap-1 text-emerald-600 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              </span>
            </div>
          </div>

          {/* Action Button: Dark Navy/Black (Matches Reference Screenshot) */}
          <button
            type="button"
            onClick={onOpenBooking}
            className="ct-tb-cta-btn w-full md:w-auto px-6 sm:px-7 py-2.5 sm:py-3 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-slate-950/20 cursor-pointer shrink-0 md:self-center"
          >
            <span>Book Now</span>
            <ArrowRight className="ct-tb-cta-arrow w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </section>
  );
};
