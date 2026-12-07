import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import {
  User,
  Search,
  Phone,
  ShieldCheck,
  Truck,
  FileText,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

interface ProcessSectionProps {
  onOpenBooking?: () => void;
  onOpenPartner?: () => void;
}

export const ProcessSection: React.FC<ProcessSectionProps> = () => {
  const [activeRole, setActiveRole] = useState<'customers' | 'drivers'>('customers');
  const [inView, setInView] = useState(false);
  const [replaySeed, setReplaySeed] = useState(0);
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number }>({
    left: 4,
    width: 132,
  });

  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const customersBtnRef = useRef<HTMLButtonElement>(null);
  const driversBtnRef = useRef<HTMLButtonElement>(null);

  // Replayable scroll-triggered entrance (NO unobserve — resets on exit, forces reflow on re-entry)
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

  // Listen to navigation link triggers for direct role switching
  useEffect(() => {
    const handleRoleSwitch = (e: CustomEvent<'customers' | 'drivers'>) => {
      if (e.detail === 'customers' || e.detail === 'drivers') {
        setActiveRole((prev) => {
          if (prev !== e.detail) {
            setReplaySeed((s) => s + 1);
          }
          return e.detail;
        });
      }
    };
    window.addEventListener('switch-process-role', handleRoleSwitch as EventListener);
    return () =>
      window.removeEventListener('switch-process-role', handleRoleSwitch as EventListener);
  }, []);

  // Force reflow on cards grid whenever tab or replaySeed changes while visible
  useLayoutEffect(() => {
    if (!inView || !gridRef.current) return;
    void gridRef.current.offsetWidth;
  }, [activeRole, replaySeed, inView]);

  // Measure active toggle pill position & width smoothly
  useLayoutEffect(() => {
    const updatePill = () => {
      const targetBtn =
        activeRole === 'customers' ? customersBtnRef.current : driversBtnRef.current;
      if (targetBtn) {
        setPillStyle({
          left: targetBtn.offsetLeft,
          width: targetBtn.offsetWidth,
        });
      }
    };
    updatePill();
    window.addEventListener('resize', updatePill);
    return () => window.removeEventListener('resize', updatePill);
  }, [activeRole]);

  const handleTabClick = (role: 'customers' | 'drivers') => {
    if (role === activeRole) return;
    setActiveRole(role);
    setReplaySeed((s) => s + 1);
  };

  const customerSteps = [
    {
      number: '01',
      title: 'Quick & Secure Registration',
      description:
        'Create your account using your mobile number and complete a simple verification process to access our transport network.',
      icon: User,
    },
    {
      number: '02',
      title: 'Explore Available Trucks',
      description:
        'Find the right vehicle for your shipment by checking routes, truck types, load capacity, and pickup locations.',
      icon: Search,
    },
    {
      number: '03',
      title: 'Connect with Verified Drivers',
      description:
        'Contact suitable truck owners directly, discuss freight charges, confirm availability, and arrange your transportation.',
      icon: Phone,
    },
  ];

  const driverSteps = [
    {
      number: '01',
      title: 'Complete Your Registration',
      description:
        'Register your mobile number and complete the required identity and document verification to join Transport King.',
      icon: ShieldCheck,
    },
    {
      number: '02',
      title: 'Add Your Vehicle Details',
      description:
        'Register your truck by providing its registration number, vehicle category, load capacity, and required documents.',
      icon: Truck,
    },
    {
      number: '03',
      title: 'Publish Your Available Trips',
      description:
        'Add your current location, destination, available dates, and return-trip details to make your vehicle visible to potential customers.',
      icon: FileText,
    },
    {
      number: '04',
      title: 'Receive Booking Requests',
      description:
        'Connect with interested customers, confirm freight details, manage booking requests, and generate digital Bilty records for your trips.',
      icon: CheckCircle2,
    },
  ];

  const activeSteps = activeRole === 'customers' ? customerSteps : driverSteps;
  const isDrivers = activeRole === 'drivers';

  return (
    <section
      ref={sectionRef}
      id="process"
      className="py-8 sm:py-12 lg:py-14 bg-white border-b border-slate-200/90 scroll-mt-20 relative overflow-hidden"
    >
      {/* Scoped animations strictly for #process */}
      <style>{`
        /* 1. Dark Navy Header Banner Entrance */
        #process .proc-tb-banner-reveal {
          opacity: 0;
          transform: scale(0.98);
          transition: none;
          will-change: transform, opacity;
        }
        #process .proc-tb-banner-reveal.is-visible {
          opacity: 1;
          transform: scale(1);
          transition:
            opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1),
            transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
        }

        /* 2. Step Cards Entrance on Outer Wrapper (.step-card-wrapper) */
        @keyframes procTbStepEnter {
          from {
            opacity: 0;
            transform: translate3d(0, 28px, 0);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        #process .step-card-wrapper {
          opacity: 0;
          transform: translate3d(0, 28px, 0);
          animation: none;
          will-change: transform, opacity;
        }
        #process.is-visible .step-card-wrapper.is-visible {
          animation: procTbStepEnter 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        /* 4. Timeline Line Draw + Node Pop + Flowing Data Pulse */
        #process .proc-tb-line-draw {
          transform: scaleX(0);
          transform-origin: left center;
          transition: none;
          will-change: transform;
        }
        #process .proc-tb-line-draw.is-visible {
          transform: scaleX(1);
          transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.2s;
        }

        #process .proc-tb-node-pop {
          transform: scale(0);
          transition: none;
          will-change: transform;
        }
        #process .proc-tb-node-pop.is-visible {
          transform: scale(1);
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }

        #process .proc-tb-loop-draw {
          stroke-dasharray: 120;
          stroke-dashoffset: 120;
          transition: none;
        }
        #process .proc-tb-loop-draw.is-visible {
          stroke-dashoffset: 0;
          transition: stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.85s;
        }

        @keyframes procTbFlowPulse {
          0% {
            transform: translate3d(-100%, 0, 0);
            opacity: 0;
          }
          12% {
            opacity: 1;
          }
          88% {
            opacity: 1;
          }
          100% {
            transform: translate3d(1100%, 0, 0);
            opacity: 0;
          }
        }
        #process .proc-tb-flow-pulse {
          opacity: 0;
          will-change: transform, opacity;
        }
        #process .proc-tb-flow-pulse.is-visible {
          animation: procTbFlowPulse 2.8s cubic-bezier(0.4, 0, 0.2, 1) 1.1s infinite;
        }

        /* 5. Step Card Hover Elevation & Micro-Interactions on Inner .step-card */
        #process .step-card {
          transition:
            transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.3s cubic-bezier(0.22, 1, 0.36, 1),
            border-color 0.3s ease;
          will-change: transform;
        }
        #process .step-card:hover {
          transform: translate3d(0, -6px, 0);
          box-shadow: 0 24px 48px -12px rgba(6, 78, 59, 0.16), 0 10px 20px -8px rgba(15, 23, 42, 0.08);
          border-color: #10b981;
        }
        #process .step-card .proc-tb-icon-badge {
          transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), color 0.25s ease;
        }
        #process .step-card:hover .proc-tb-icon-badge {
          transform: scale(1.1);
        }
        #process .step-card .proc-tb-watermark {
          transition: color 0.3s ease, transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
        }
        #process .step-card:hover .proc-tb-watermark {
          color: rgba(16, 185, 129, 0.26);
          transform: scale(1.03);
        }
        #process .step-card .proc-tb-arrow {
          transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), color 0.25s ease;
        }
        #process .step-card:hover .proc-tb-arrow {
          transform: translate3d(5px, 0, 0);
          color: #059669;
        }

        /* 6. Dark Banner Network Constellation Breathing */
        @keyframes procTbConstellation {
          0% {
            opacity: 0.4;
          }
          100% {
            opacity: 0.95;
          }
        }
        #process .proc-tb-constellation {
          animation: procTbConstellation 4s ease-in-out infinite alternate;
          will-change: opacity;
        }

        @media (prefers-reduced-motion: reduce) {
          #process .proc-tb-banner-reveal,
          #process .step-card-wrapper {
            opacity: 1 !important;
            transform: none !important;
            transition: none !important;
            animation: none !important;
          }
          #process .proc-tb-line-draw,
          #process .proc-tb-node-pop,
          #process .proc-tb-loop-draw {
            transform: none !important;
            stroke-dashoffset: 0 !important;
            transition: none !important;
          }
          #process .proc-tb-flow-pulse,
          #process .proc-tb-constellation {
            animation: none !important;
          }
          #process .proc-tb-flow-pulse {
            display: none !important;
          }
          #process .step-card:hover,
          #process .step-card:hover .proc-tb-icon-badge,
          #process .step-card:hover .proc-tb-watermark,
          #process .step-card:hover .proc-tb-arrow {
            transform: none !important;
          }
        }
      `}</style>

      <div id="how-it-works" className="absolute -top-24 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        {/* =========================================================================
            DARK HERO BANNER WITH INDIA CONSTELLATION MAP
            ========================================================================= */}
        <div
          className={`proc-tb-banner-reveal ${
            inView ? 'is-visible' : ''
          } relative bg-gradient-to-b from-[#06121e] via-[#081827] to-[#0a1e30] rounded-[24px] sm:rounded-[36px] p-4 sm:p-8 lg:p-10 pb-32 sm:pb-40 lg:pb-44 border border-slate-800/80 shadow-2xl overflow-hidden`}
        >
          {/* Ambient Lighting & Glow */}
          <div className="absolute top-1/4 right-1/4 w-[500px] h-[300px] bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute top-10 left-10 w-[300px] h-[200px] bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

          {/* India Logistics Network Constellation SVG (Breathing Glow) */}
          <svg
            className="proc-tb-constellation absolute right-0 top-0 h-full w-full max-w-[650px] pointer-events-none overflow-visible"
            viewBox="0 0 500 350"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <radialGradient id="processNodeGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.9" />
                <stop offset="40%" stopColor="#10b981" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Network Corridor Lines */}
            <line x1="250" y1="40" x2="230" y2="85" stroke="#10b981" strokeWidth="1" strokeOpacity="0.4" />
            <line x1="230" y1="85" x2="250" y2="115" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.5" />
            <line x1="250" y1="115" x2="215" y2="140" stroke="#10b981" strokeWidth="1" strokeOpacity="0.4" />
            <line x1="215" y1="140" x2="185" y2="180" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.5" />
            <line x1="185" y1="180" x2="195" y2="225" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.5" />
            <line x1="195" y1="225" x2="210" y2="240" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.6" />
            <line x1="210" y1="240" x2="240" y2="295" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.5" />
            <line x1="240" y1="295" x2="275" y2="295" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.6" />
            <line x1="240" y1="295" x2="235" y2="335" stroke="#10b981" strokeWidth="1" strokeOpacity="0.4" />
            <line x1="275" y1="295" x2="260" y2="235" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.5" />
            <line x1="195" y1="225" x2="260" y2="235" stroke="#10b981" strokeWidth="1" strokeOpacity="0.4" />
            <line x1="250" y1="115" x2="295" y2="135" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.5" />
            <line x1="295" y1="135" x2="350" y2="175" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.5" />
            <line x1="350" y1="175" x2="410" y2="130" stroke="#10b981" strokeWidth="1" strokeOpacity="0.35" />
            <line x1="250" y1="115" x2="265" y2="190" stroke="#10b981" strokeWidth="1" strokeOpacity="0.4" />
            <line x1="265" y1="190" x2="260" y2="235" stroke="#10b981" strokeWidth="1" strokeOpacity="0.4" />
            <line x1="265" y1="190" x2="350" y2="175" stroke="#10b981" strokeWidth="1" strokeOpacity="0.4" />
            <line x1="350" y1="175" x2="310" y2="235" stroke="#10b981" strokeWidth="1" strokeOpacity="0.35" />
            <line x1="310" y1="235" x2="275" y2="295" stroke="#10b981" strokeWidth="1" strokeOpacity="0.35" />

            {/* Constellation Nodes */}
            <circle cx="250" cy="115" r="10" fill="url(#processNodeGlow)" />
            <circle cx="250" cy="115" r="3" fill="#34d399" />
            <circle cx="195" cy="225" r="10" fill="url(#processNodeGlow)" />
            <circle cx="195" cy="225" r="3" fill="#34d399" />
            <circle cx="240" cy="295" r="10" fill="url(#processNodeGlow)" />
            <circle cx="240" cy="295" r="3" fill="#34d399" />
            <circle cx="275" cy="295" r="9" fill="url(#processNodeGlow)" />
            <circle cx="275" cy="295" r="2.5" fill="#34d399" />
            <circle cx="350" cy="175" r="10" fill="url(#processNodeGlow)" />
            <circle cx="350" cy="175" r="3" fill="#34d399" />
            <circle cx="260" cy="235" r="9" fill="url(#processNodeGlow)" />
            <circle cx="260" cy="235" r="2.5" fill="#34d399" />
            <circle cx="185" cy="180" r="8" fill="url(#processNodeGlow)" />
            <circle cx="185" cy="180" r="2.5" fill="#34d399" />
            <circle cx="210" cy="240" r="8" fill="url(#processNodeGlow)" />
            <circle cx="210" cy="240" r="2" fill="#34d399" />
            <circle cx="215" cy="140" r="8" fill="url(#processNodeGlow)" />
            <circle cx="215" cy="140" r="2" fill="#34d399" />
            <circle cx="295" cy="135" r="8" fill="url(#processNodeGlow)" />
            <circle cx="295" cy="135" r="2" fill="#34d399" />
            <circle cx="265" cy="190" r="8" fill="url(#processNodeGlow)" />
            <circle cx="265" cy="190" r="2" fill="#34d399" />
            <circle cx="250" cy="40" r="7" fill="url(#processNodeGlow)" />
            <circle cx="250" cy="40" r="2" fill="#34d399" />
          </svg>

          {/* Header & Role Switcher Row */}
          <div className="relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-5">
            <div className="text-center md:text-left">
              <p className="text-xs sm:text-sm font-semibold text-slate-400 mb-1 tracking-normal">
                The transportation process
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight leading-tight">
                Simple. Direct. <span className="text-emerald-400">Verified.</span>
              </h2>
              <p className="mt-1.5 text-slate-300/90 text-xs sm:text-sm font-normal max-w-xl mx-auto md:mx-0 leading-relaxed">
                A smarter way to connect businesses, transporters, and truck owners across India.
              </p>
            </div>

            {/* Role Switcher Tabs with Gliding Active Pill */}
            <div className="relative inline-flex p-1 bg-[#061019]/90 rounded-full border border-slate-700/80 shadow-inner self-center md:self-auto shrink-0 backdrop-blur-md max-w-full">
              {/* Smoothly gliding active background pill */}
              <span
                aria-hidden="true"
                className="absolute top-1 bottom-1 rounded-full bg-slate-950 border border-emerald-500/60 shadow-sm shadow-emerald-500/25 pointer-events-none"
                style={{
                  left: 0,
                  width: `${pillStyle.width}px`,
                  transform: `translate3d(${pillStyle.left}px, 0, 0)`,
                  transition:
                    'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), width 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              <button
                ref={customersBtnRef}
                type="button"
                onClick={() => handleTabClick('customers')}
                className={`relative z-10 px-3 min-[375px]:px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full text-[11px] min-[375px]:text-xs sm:text-sm font-bold transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                  activeRole === 'customers' ? 'text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                For Customers
              </button>
              <button
                ref={driversBtnRef}
                type="button"
                onClick={() => handleTabClick('drivers')}
                className={`relative z-10 px-3 min-[375px]:px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full text-[11px] min-[375px]:text-xs sm:text-sm font-bold transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                  activeRole === 'drivers' ? 'text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                For Truck Drivers
              </button>
            </div>
          </div>
        </div>

        {/* =========================================================================
            OVERLAPPING CARDS SECTION (DYNAMICALLY SUPPORTS 3 OR 4 STEP CARDS)
            ========================================================================= */}
        <div className="relative -mt-24 sm:-mt-28 lg:-mt-32 z-20 px-1 sm:px-4">
          <div
            ref={gridRef}
            key={`${activeRole}-${replaySeed}`}
            className={`relative grid items-stretch ${
              isDrivers
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5'
                : 'grid-cols-1 md:grid-cols-3 gap-5 lg:gap-7'
            }`}
          >
            {/* Continuous Background Connecting Timeline Track + Animated Draw + Flowing Data Pulse */}
            <div
              className={`${
                isDrivers ? 'hidden lg:block -left-5 -right-5' : 'hidden md:block -left-6 -right-6'
              } absolute top-[48%] h-0.5 pointer-events-none z-0 overflow-hidden`}
              aria-hidden="true"
            >
              <div
                className={`proc-tb-line-draw ${
                  inView ? 'is-visible' : ''
                } w-full h-full bg-emerald-500/80`}
              />
              <div
                className={`proc-tb-flow-pulse ${
                  inView ? 'is-visible' : ''
                } absolute top-1/2 -translate-y-1/2 left-0 w-24 h-1 rounded-full bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_12px_#34d399]`}
              />
            </div>

            {activeSteps.map((item, idx) => {
              const IconComponent = item.icon;
              const isStepTwoDriver = isDrivers && idx === 1;
              const isLastCard = idx === activeSteps.length - 1;
              const cardDelayMs = idx * 120;
              const nodeDelayMs = 200 + idx * 190;

              return (
                <div
                  key={`${activeRole}-${replaySeed}-${item.number}`}
                  className={`step-card-wrapper relative flex ${inView ? 'is-visible' : ''}`}
                  style={{
                    animationDelay: inView ? `${cardDelayMs}ms` : undefined,
                  }}
                >
                  {/* Circuit Connection Left Entry Node on Card 01 */}
                  {idx === 0 && (
                    <div
                      className={`${
                        isDrivers
                          ? 'hidden lg:flex -left-5 lg:-left-6 w-5 lg:w-6'
                          : 'hidden md:flex -left-6 lg:-left-7 w-6 lg:w-7'
                      } items-center absolute top-[48%] pointer-events-none z-30`}
                    >
                      <div
                        className={`proc-tb-line-draw ${
                          inView ? 'is-visible' : ''
                        } w-full h-0.5 bg-emerald-500/80 relative`}
                      >
                        <div
                          className={`proc-tb-node-pop ${
                            inView ? 'is-visible' : ''
                          } absolute left-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-emerald-400 ring-4 ring-emerald-500/25 shadow-xs shadow-emerald-500`}
                          style={{ transitionDelay: inView ? '180ms' : '0ms' }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Inter-Card Connector Node (between adjacent cards) */}
                  {!isLastCard && (
                    <div
                      className={`${
                        isDrivers
                          ? 'hidden lg:flex -right-4 lg:-right-5 w-4 lg:w-5'
                          : 'hidden md:flex -right-5 lg:-right-7 w-5 lg:w-7'
                      } items-center absolute top-[48%] pointer-events-none z-30`}
                    >
                      <div
                        className={`proc-tb-line-draw ${
                          inView ? 'is-visible' : ''
                        } w-full h-0.5 bg-emerald-500/80 relative`}
                        style={{ transitionDelay: inView ? `${nodeDelayMs}ms` : '0ms' }}
                      >
                        <div
                          className={`proc-tb-node-pop ${
                            inView ? 'is-visible' : ''
                          } absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-emerald-400 ring-4 ring-emerald-500/25 shadow-xs shadow-emerald-500`}
                          style={{ transitionDelay: inView ? `${nodeDelayMs + 90}ms` : '0ms' }}
                        />
                      </div>
                    </div>
                  )}

                  {/* End-Card Loop Connector into Dark Banner */}
                  {isLastCard && (
                    <div
                      className={`${
                        isDrivers ? 'hidden lg:block' : 'hidden md:block'
                      } absolute -right-8 lg:-right-10 top-[48%] pointer-events-none z-30 -translate-y-[85px]`}
                    >
                      <svg width="45" height="110" viewBox="0 0 45 110" fill="none" className="overflow-visible">
                        <path
                          d="M 0 85 L 20 85 Q 32 85 32 73 L 32 18"
                          stroke="#10b981"
                          strokeWidth="2"
                          strokeOpacity="0.85"
                          className={`proc-tb-loop-draw ${inView ? 'is-visible' : ''}`}
                        />
                        <circle
                          cx="32"
                          cy="18"
                          r="3.5"
                          fill="#34d399"
                          className={`proc-tb-node-pop ${inView ? 'is-visible' : ''}`}
                          style={{
                            transformOrigin: '32px 18px',
                            transitionDelay: inView ? '1.15s' : '0ms',
                          }}
                        />
                        <circle
                          cx="32"
                          cy="18"
                          r="8"
                          fill="#10b981"
                          fillOpacity="0.3"
                          className="animate-pulse"
                        />
                      </svg>
                    </div>
                  )}

                  {/* Inner Hover Card (Isolated from entrance transform) */}
                  <div
                    className={`step-card w-full rounded-[24px] sm:rounded-[28px] ${
                      isDrivers ? 'p-5 sm:p-5.5 lg:p-6' : 'p-5 sm:p-6 lg:p-7'
                    } bg-white/80 backdrop-blur-xl border border-white/80 shadow-xl shadow-slate-900/10 flex flex-col justify-between group relative`}
                  >
                    {/* Subtle gradient overlay to enhance frosted glass depth */}
                    <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-white/85 to-white/95 pointer-events-none rounded-[24px] sm:rounded-[28px]" />

                    <div className="relative z-10">
                      {/* Top Row: Frosted Icon Box + Watermark Number */}
                      <div className="flex items-center justify-between">
                        <div
                          className={`proc-tb-icon-badge ${
                            isDrivers ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-12 h-12'
                          } rounded-2xl backdrop-blur-md border shadow-2xs flex items-center justify-center ${
                            isStepTwoDriver
                              ? 'bg-emerald-50/80 border-emerald-200/90 text-emerald-600'
                              : 'bg-white/70 border-white/90 text-slate-800 group-hover:text-emerald-700'
                          }`}
                        >
                          <IconComponent
                            className={`w-5 h-5 ${
                              isStepTwoDriver
                                ? 'text-emerald-600'
                                : 'text-slate-700 group-hover:text-emerald-700'
                            }`}
                          />
                        </div>
                        <span
                          className={`proc-tb-watermark ${
                            isDrivers ? 'text-5xl sm:text-6xl' : 'text-6xl sm:text-7xl'
                          } font-black text-slate-400/20 select-none tracking-tight font-sans`}
                        >
                          {item.number}
                        </span>
                      </div>

                      {/* Step Number, Title & Description */}
                      <div className={isDrivers ? 'mt-5 sm:mt-6' : 'mt-6 sm:mt-8'}>
                        <span className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight block mb-2">
                          {item.number}
                        </span>
                        <h3
                          className={`${
                            isDrivers ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                          } font-extrabold tracking-tight leading-snug mb-2 transition-colors ${
                            isStepTwoDriver
                              ? 'text-emerald-700 group-hover:text-emerald-800'
                              : 'text-slate-950 group-hover:text-emerald-800'
                          }`}
                        >
                          {item.title}
                        </h3>
                        <p
                          className={`${
                            isDrivers ? 'text-xs' : 'text-xs sm:text-sm'
                          } text-slate-600 font-normal leading-relaxed`}
                        >
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Bottom-right Subtle Arrow */}
                    <div
                      className={`relative z-10 flex justify-end ${
                        isDrivers ? 'pt-4 sm:pt-5' : 'pt-4 sm:pt-6'
                      }`}
                    >
                      <ArrowRight className="proc-tb-arrow w-4 h-4 text-slate-400" />
                    </div>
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
