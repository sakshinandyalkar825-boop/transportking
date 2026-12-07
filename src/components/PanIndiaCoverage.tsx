import React, { useState, useEffect, useRef } from 'react';
import {
  Network,
  ShieldCheck,
  Navigation,
  MapPin,
  ArrowRight,
} from 'lucide-react';

interface PanIndiaCoverageProps {
  onOpenBooking: () => void;
  onOpenPartner: () => void;
}

interface DeliveryPoint {
  id: string;
  number: string;
  tag: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  image: string;
}

const DELIVERY_POINTS: DeliveryPoint[] = [
  {
    id: 'point-1',
    number: '01',
    tag: 'PAN-INDIA CONNECTIVITY',
    title: 'Nationwide Logistics Network',
    description:
      'Connecting businesses across India through an extensive transportation network, enabling smooth cargo movement between cities, industrial hubs, and remote destinations.',
    icon: Network,
    image: '/trucks/nationwide_network_map.png',
  },
  {
    id: 'point-2',
    number: '02',
    tag: 'AUTHENTICATED TRUCKS',
    title: 'Verified Fleet & Trusted Partners',
    description:
      'Access a network of verified truck owners and registered commercial vehicles, ensuring dependable transport options for every shipment.',
    icon: ShieldCheck,
    image: '/trucks/verified_fleet_partners.jpg',
  },
  {
    id: 'point-3',
    number: '03',
    tag: 'REAL-TIME TELEMATICS',
    title: 'Intelligent Shipment Tracking',
    description:
      'Stay informed throughout the delivery journey with shipment status updates, route visibility, and timely transportation notifications.',
    icon: Navigation,
    image: '/trucks/intelligent_tracking.jpg',
  },
];

export const PanIndiaCoverage: React.FC<PanIndiaCoverageProps> = () => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [inView, setInView] = useState<boolean>(false);
  const [cycleSeed, setCycleSeed] = useState<number>(0);

  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const remainingMsRef = useRef<number>(5000);
  const cycleStartedAtRef = useRef<number>(0);

  // Replayable scroll-triggered entrance (NO unobserve — replays every visit)
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.02 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Reset 5s progress budget whenever active slide or manual reset changes
  useEffect(() => {
    remainingMsRef.current = 5000;
  }, [activeIndex, cycleSeed]);

  // Auto-cycle every 5s with accurate pause/resume on hover
  useEffect(() => {
    if (!inView || isPaused) return;

    cycleStartedAtRef.current = Date.now();
    const delay = Math.max(50, remainingMsRef.current);

    const timer = window.setTimeout(() => {
      remainingMsRef.current = 5000;
      setActiveIndex((prev) => (prev + 1) % DELIVERY_POINTS.length);
    }, delay);

    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - cycleStartedAtRef.current;
      remainingMsRef.current = Math.max(0, remainingMsRef.current - elapsed);
    };
  }, [inView, isPaused, activeIndex, cycleSeed]);

  // Select point directly, reset 5s cycle timer, and keep card in view
  const handleSelectPoint = (idx: number) => {
    remainingMsRef.current = 5000;
    setActiveIndex(idx);
    setCycleSeed((prev) => prev + 1);
    const targetEl = cardRefs.current[idx];
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="coverage"
      className="py-10 sm:py-10 lg:py-10 min-h-0 lg:min-h-[calc(100vh-80px)] flex flex-col justify-center bg-slate-50/90 border-b border-slate-200/90 scroll-mt-20 relative overflow-hidden"
    >
      {/* Scoped animations strictly for #coverage */}
      <style>{`
        #coverage .cov-tb-header-reveal {
          opacity: 0;
          transform: translate3d(0, 20px, 0);
          transition: none;
          will-change: transform, opacity;
        }
        #coverage .cov-tb-header-reveal.is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
          transition:
            opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1),
            transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
        }

        #coverage .cov-tb-preview-reveal {
          opacity: 0;
          transform: scale(0.97);
          transition: none;
          will-change: transform, opacity;
        }
        #coverage .cov-tb-preview-reveal.is-visible {
          opacity: 1;
          transform: scale(1);
          transition:
            opacity 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.15s,
            transform 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.15s;
        }

        #coverage .cov-tb-card-reveal {
          opacity: 0;
          transform: translate3d(24px, 0, 0);
          transition: none;
          will-change: transform, opacity;
        }
        #coverage .cov-tb-card-reveal.is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
          transition:
            opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1),
            transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
        }
        #coverage .cov-tb-card-reveal.cov-tb-d0.is-visible { transition-delay: 0ms; }
        #coverage .cov-tb-card-reveal.cov-tb-d1.is-visible { transition-delay: 120ms; }
        #coverage .cov-tb-card-reveal.cov-tb-d2.is-visible { transition-delay: 240ms; }

        /* Smooth image crossfade + settle zoom */
        #coverage .cov-tb-slide-layer {
          opacity: 0;
          transform: scale(1.04);
          transition:
            opacity 0.45s ease,
            transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform, opacity;
        }
        #coverage .cov-tb-slide-layer.is-active {
          opacity: 1;
          transform: scale(1);
        }

        /* Ultra-subtle live Ken Burns motion on active preview image */
        @keyframes covTbKenBurns {
          0% {
            transform: scale(1);
          }
          100% {
            transform: scale(1.03);
          }
        }
        #coverage .cov-tb-ken-burns {
          animation: covTbKenBurns 12s ease-in-out infinite alternate;
          will-change: transform;
        }

        /* Caption bar smooth fade/slide up on slide update */
        @keyframes covTbCaptionIn {
          from {
            opacity: 0;
            transform: translate3d(0, 6px, 0);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        #coverage .cov-tb-caption-anim {
          animation: covTbCaptionIn 0.4s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          will-change: transform, opacity;
        }

        /* Soft emerald radar pulse ring on active card dot */
        @keyframes covTbRadar {
          0% {
            transform: scale(1);
            opacity: 0.75;
          }
          100% {
            transform: scale(2.6);
            opacity: 0;
          }
        }
        #coverage .cov-tb-radar-ring {
          animation: covTbRadar 1.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
          will-change: transform, opacity;
        }

        /* Inactive card hover micro-interactions */
        #coverage .cov-tb-inactive-card {
          transition:
            transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
            border-color 0.25s ease,
            background-color 0.25s ease,
            box-shadow 0.25s ease;
        }
        #coverage .cov-tb-inactive-card:hover {
          transform: translate3d(4px, 0, 0);
          border-color: #10b981;
        }
        #coverage .cov-tb-inactive-card .cov-tb-card-arrow {
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        }
        #coverage .cov-tb-inactive-card:hover .cov-tb-card-arrow {
          transform: translate3d(4px, 0, 0);
        }

        /* Icon selection micro-bounce */
        @keyframes covTbIconBounce {
          0% {
            transform: scale(1);
          }
          45% {
            transform: scale(1.14);
          }
          100% {
            transform: scale(1);
          }
        }
        #coverage .cov-tb-icon-bounce {
          animation: covTbIconBounce 0.4s cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }

        /* 5s auto-cycle bottom progress bar */
        @keyframes covTbProgress {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
        #coverage .cov-tb-progress-fill {
          transform-origin: left center;
          animation: covTbProgress 5s linear forwards;
          will-change: transform;
        }

        @media (prefers-reduced-motion: reduce) {
          #coverage .cov-tb-header-reveal,
          #coverage .cov-tb-preview-reveal,
          #coverage .cov-tb-card-reveal {
            opacity: 1 !important;
            transform: none !important;
            transition: none !important;
          }
          #coverage .cov-tb-ken-burns,
          #coverage .cov-tb-caption-anim,
          #coverage .cov-tb-radar-ring,
          #coverage .cov-tb-icon-bounce,
          #coverage .cov-tb-progress-fill {
            animation: none !important;
          }
          #coverage .cov-tb-slide-layer {
            transition: none !important;
            transform: none !important;
          }
          #coverage .cov-tb-inactive-card:hover,
          #coverage .cov-tb-inactive-card:hover .cov-tb-card-arrow {
            transform: none !important;
          }
        }
      `}</style>

      {/* Background Ambient Glow */}
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[600px] h-[400px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[500px] h-[300px] bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        {/* =========================================================================
            1. SECTION HEADING & DESCRIPTION
            ========================================================================= */}
        <div
          className={`cov-tb-header-reveal ${
            inView ? 'is-visible' : ''
          } text-center max-w-3xl mx-auto mb-6 sm:mb-8`}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold tracking-wide mb-2.5 shadow-xs">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span>Coverage & Logistics</span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight leading-tight">
            Pan India Delivery Network
          </h2>

          <p className="mt-2 text-slate-600 text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed">
            Connecting businesses and customers across India with reliable truck transportation solutions. From major cities to remote locations, Transport King makes cargo movement simple, efficient, and accessible.
          </p>
        </div>

        {/* =========================================================================
            2. TWO-COLUMN LAYOUT: AUTO-SLIDING VISUAL ON LEFT, 3 POINTS ON RIGHT
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* =====================================================================
              LEFT SIDE: STICKY AUTO-SLIDING IMAGE PANEL (Separate Entrance Wrapper)
              ===================================================================== */}
          <div className="lg:col-span-7 lg:sticky lg:top-28">
            <div className={`cov-tb-preview-reveal ${inView ? 'is-visible' : ''}`}>
              <div
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                className="bg-white rounded-3xl p-3 sm:p-5 border border-slate-200/90 shadow-xl shadow-slate-200/60 flex flex-col justify-between relative overflow-hidden group"
              >
                {/* Multi-Image Transition Container (Smooth Crossfade + Settle Zoom + Ken Burns) */}
                <div className="relative w-full aspect-[4/3] sm:aspect-[16/11] max-h-[340px] rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-950 flex items-center justify-center shadow-inner">
                  {DELIVERY_POINTS.map((item, idx) => {
                    const isActive = activeIndex === idx;
                    return (
                      <div
                        key={item.id}
                        className={`cov-tb-slide-layer absolute inset-0 ${
                          isActive ? 'is-active z-10' : 'pointer-events-none z-0'
                        }`}
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/trucks/about_truck.jpg';
                          }}
                          className={`w-full h-full object-cover object-center ${
                            isActive ? 'cov-tb-ken-burns' : ''
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Card Footer Bar (Smooth fade/slide up on active slide update) */}
                <div
                  key={`caption-${activeIndex}`}
                  className="cov-tb-caption-anim mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-600 font-bold gap-2"
                >
                  <div className="flex items-center gap-1.5 text-slate-900">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Aadhaar & RC Verified Drivers</span>
                  </div>
                  <div className="text-slate-500 text-[11px]">
                    Standard & Heavy Commercial Vehicles
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* =====================================================================
              RIGHT SIDE: THREE SYNCHRONIZED INFORMATION CARDS
              ===================================================================== */}
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="lg:col-span-5 flex flex-col gap-2.5 sm:gap-3"
          >
            {DELIVERY_POINTS.map((point, idx) => {
              const IconComponent = point.icon;
              const isActive = activeIndex === idx;
              const delayClass = idx === 0 ? 'cov-tb-d0' : idx === 1 ? 'cov-tb-d1' : 'cov-tb-d2';

              return (
                <div
                  key={point.id}
                  className={`cov-tb-card-reveal ${delayClass} ${inView ? 'is-visible' : ''}`}
                >
                  <div
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    onClick={() => handleSelectPoint(idx)}
                    className={`rounded-2xl p-3.5 sm:p-4 cursor-pointer relative overflow-hidden group ${
                      isActive
                        ? 'bg-white border-2 border-emerald-500 shadow-lg shadow-emerald-500/10 ring-2 ring-emerald-500/20 lg:translate-x-1 transition-all duration-300'
                        : 'cov-tb-inactive-card bg-white/80 border border-slate-200/90 shadow-xs hover:bg-white hover:shadow-sm'
                    }`}
                  >
                    {/* Subtle active left accent indicator */}
                    <div
                      className={`absolute left-0 top-0 bottom-0 w-1.5 transition-colors duration-300 ${
                        isActive ? 'bg-emerald-500' : 'bg-transparent'
                      }`}
                    />

                    {/* Top Bar: Icon, Tag & Title */}
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <div
                        key={isActive ? `icon-active-${idx}-${cycleSeed}` : `icon-idle-${idx}`}
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-300 ${
                          isActive
                            ? 'cov-tb-icon-bounce bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                            : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 group-hover:scale-105'
                        }`}
                      >
                        <IconComponent className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>

                      <div>
                        <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-emerald-600 block">
                          {point.tag}
                        </span>
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-950 tracking-tight leading-tight">
                          {point.title}
                        </h3>
                      </div>
                    </div>

                    {/* Clean, Exact Description Text as Requested */}
                    <p className="text-slate-600 text-[11px] sm:text-xs leading-relaxed font-normal pl-0.5 line-clamp-2">
                      {point.description}
                    </p>

                    {/* Bottom Visual Sync Cue */}
                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] sm:text-[11px] font-bold">
                      <span
                        className={`transition-colors flex items-center gap-2 ${
                          isActive ? 'text-emerald-700' : 'text-slate-400 group-hover:text-slate-600'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <span className="relative flex h-2 w-2 items-center justify-center shrink-0">
                              <span className="cov-tb-radar-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            </span>
                            <span>Active visual on preview panel</span>
                          </>
                        ) : (
                          <span>Click to switch image</span>
                        )}
                      </span>
                      <ArrowRight
                        className={`w-3.5 h-3.5 ${
                          isActive
                            ? 'text-emerald-600 translate-x-1 transition-transform duration-200'
                            : 'cov-tb-card-arrow text-slate-400'
                        }`}
                      />
                    </div>

                    {/* 5s Auto-Cycle Progress Bar along bottom edge of active card */}
                    {isActive && (
                      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-emerald-100/80 overflow-hidden">
                        <div
                          key={`prog-${activeIndex}-${cycleSeed}-${inView ? 'v' : 'h'}`}
                          className="cov-tb-progress-fill h-full w-full bg-emerald-500"
                          style={{
                            animationPlayState: inView && !isPaused ? 'running' : 'paused',
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
