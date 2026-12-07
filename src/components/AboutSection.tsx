import React, { useEffect, useRef, useState } from 'react';
import { Truck, ArrowRight } from 'lucide-react';

interface AboutSectionProps {
  onOpenBooking: () => void;
  onOpenPartner: () => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ onOpenBooking, onOpenPartner }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const mediaCardRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [canHoverTilt] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : false
  );
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, tx: 0, ty: 0, active: false });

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

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canHoverTilt || !mediaCardRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = mediaCardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 to 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5; // -0.5 to 0.5

    setTilt({
      rx: Number((-ny * 7).toFixed(2)), // max ±3.5deg
      ry: Number((nx * 7).toFixed(2)), // max ±3.5deg
      tx: Number((-nx * 12).toFixed(2)), // max ±6px opposite cursor
      ty: Number((-ny * 12).toFixed(2)), // max ±6px opposite cursor
      active: true,
    });
  };

  const handleMouseLeave = () => {
    if (!canHoverTilt) return;
    setTilt({ rx: 0, ry: 0, tx: 0, ty: 0, active: false });
  };

  return (
    <section
      ref={sectionRef}
      id="about"
      className="py-10 sm:py-10 lg:py-10 min-h-0 lg:min-h-[calc(100vh-80px)] flex flex-col justify-center bg-white border-b border-slate-200/80 scroll-mt-20 relative overflow-hidden"
    >
      {/* Scoped animations strictly for #about */}
      <style>{`
        #about .about-tb-reveal {
          opacity: 0;
          transform: translate3d(0, 20px, 0);
          transition: none;
          will-change: transform, opacity;
        }
        #about .about-tb-reveal.is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
          transition:
            opacity 0.75s cubic-bezier(0.22, 1, 0.36, 1),
            transform 0.75s cubic-bezier(0.22, 1, 0.36, 1);
        }
        #about .about-tb-reveal.about-tb-d0.is-visible { transition-delay: 0ms; }
        #about .about-tb-reveal.about-tb-d1.is-visible { transition-delay: 100ms; }
        #about .about-tb-reveal.about-tb-d2.is-visible { transition-delay: 200ms; }
        #about .about-tb-reveal.about-tb-d3.is-visible { transition-delay: 300ms; }
        #about .about-tb-reveal.about-tb-d4.is-visible { transition-delay: 400ms; }

        #about .about-tb-media-reveal {
          opacity: 0;
          transform: scale(1.05);
          transition: none;
          will-change: transform, opacity;
        }
        #about .about-tb-media-reveal.is-visible {
          opacity: 1;
          transform: scale(1);
          transition:
            opacity 0.85s cubic-bezier(0.22, 1, 0.36, 1),
            transform 0.85s cubic-bezier(0.22, 1, 0.36, 1);
        }

        #about .about-tb-badge-reveal {
          opacity: 0;
          transform: translate3d(0, 22px, 0);
          transition: none;
          will-change: transform, opacity;
        }
        #about .about-tb-badge-reveal.is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
          transition:
            opacity 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.3s,
            transform 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.3s;
        }

        @keyframes aboutTbFloat {
          0%, 100% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(0, -5px, 0);
          }
        }
        #about .about-tb-badge-float.is-visible {
          animation: aboutTbFloat 4s ease-in-out 1.05s infinite;
          will-change: transform;
        }

        @keyframes aboutTbQuoteShimmer {
          0% {
            transform: translate3d(-120%, 0, 0);
            opacity: 0;
          }
          15% {
            opacity: 1;
          }
          85% {
            opacity: 1;
          }
          100% {
            transform: translate3d(120%, 0, 0);
            opacity: 0;
          }
        }
        #about .about-tb-shimmer-beam {
          position: absolute;
          inset: 0;
          pointer-events: none;
          transform: translate3d(-120%, 0, 0);
          background: linear-gradient(
            105deg,
            transparent 22%,
            rgba(16, 185, 129, 0.14) 44%,
            rgba(52, 211, 153, 0.28) 50%,
            rgba(16, 185, 129, 0.14) 56%,
            transparent 78%
          );
          will-change: transform, opacity;
        }
        #about .about-tb-shimmer-beam.is-visible {
          animation: aboutTbQuoteShimmer 1.1s cubic-bezier(0.22, 1, 0.36, 1) 0.9s 1 forwards;
        }

        #about .about-tb-primary-cta {
          transition:
            transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.25s cubic-bezier(0.22, 1, 0.36, 1),
            background-color 0.2s ease;
        }
        #about .about-tb-primary-cta:hover {
          transform: translate3d(0, -2px, 0);
          box-shadow: 0 12px 26px -4px rgba(16, 185, 129, 0.28);
        }
        #about .about-tb-primary-cta .about-tb-cta-arrow {
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        }
        #about .about-tb-primary-cta:hover .about-tb-cta-arrow {
          transform: translate3d(4px, 0, 0);
        }

        #about .about-tb-secondary-cta {
          transition:
            transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
            border-color 0.25s ease,
            background-color 0.25s ease;
        }
        #about .about-tb-secondary-cta:hover {
          border-color: #10b981;
          background-color: rgba(16, 185, 129, 0.06);
          transform: translate3d(0, -1px, 0);
        }
        #about .about-tb-secondary-cta .about-tb-cta-truck {
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        }
        #about .about-tb-secondary-cta:hover .about-tb-cta-truck {
          transform: translate3d(2px, 0, 0) scale(1.06);
        }

        @media (prefers-reduced-motion: reduce) {
          #about .about-tb-reveal,
          #about .about-tb-media-reveal,
          #about .about-tb-badge-reveal {
            opacity: 1 !important;
            transform: none !important;
            transition: none !important;
          }
          #about .about-tb-badge-float.is-visible,
          #about .about-tb-shimmer-beam.is-visible {
            animation: none !important;
          }
          #about .about-tb-shimmer-beam {
            display: none !important;
          }
          #about .about-tb-primary-cta:hover,
          #about .about-tb-secondary-cta:hover {
            transform: none !important;
          }
        }
      `}</style>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Left Column: Commercial Truck Image with Separate Entrance Wrapper & 3D Parallax Tilt Container */}
          <div className="lg:col-span-6 relative">
            {/* Outer Entrance Wrapper (handles opacity + scale only, never conflicts with 3D tilt) */}
            <div className={`about-tb-media-reveal relative ${inView ? 'is-visible' : ''}`}>
              {/* Dedicated Inner 3D Tilt Container */}
              <div
                ref={mediaCardRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                className="relative"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: canHoverTilt
                    ? `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                    : undefined,
                  transition: tilt.active
                    ? 'transform 0.1s ease-out'
                    : 'transform 0.5s ease-out',
                }}
              >
                {/* Rounded Overflow-Clipped Image Card */}
                <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200/90 shadow-lg shadow-slate-200/50 bg-white">
                  <img
                    src="/trucks/about_truck.jpg"
                    alt="Transport King Commercial Logistics Truck"
                    className="w-full h-[220px] min-[400px]:h-[260px] sm:h-[320px] lg:h-[350px] xl:h-[380px] object-cover object-center"
                    style={{
                      transform: canHoverTilt
                        ? `translate3d(${tilt.tx}px, ${tilt.ty}px, 0) scale(${tilt.active ? 1.04 : 1})`
                        : undefined,
                      transition: tilt.active
                        ? 'transform 0.1s ease-out'
                        : 'transform 0.5s ease-out',
                      willChange: 'transform',
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent opacity-80 pointer-events-none" />
                </div>

                {/* Floating Bottom Left Card (Elevated forward in 3D space on desktop hover) */}
                <div
                  className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-auto max-w-xs pointer-events-none"
                  style={{
                    transform: canHoverTilt ? 'translateZ(25px)' : undefined,
                  }}
                >
                  <div className={`about-tb-badge-reveal ${inView ? 'is-visible' : ''}`}>
                    <div
                      className={`about-tb-badge-float ${
                        inView ? 'is-visible' : ''
                      } bg-white/95 backdrop-blur-md border border-slate-200/90 p-2.5 sm:p-3 rounded-xl shadow-md flex items-center gap-2.5`}
                    >
                      <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 p-0.5 shrink-0 flex items-center justify-center shadow-xs overflow-hidden">
                        <img
                          src="/transport-king-logo.jpg"
                          alt="TK Transport King"
                          className="w-full h-full object-contain rounded"
                        />
                      </div>
                      <div>
                        <h4 className="text-slate-900 font-extrabold text-xs sm:text-sm tracking-tight leading-none mb-0.5">
                          Transport <span className="text-emerald-600">King</span>
                        </h4>
                        <p className="text-emerald-600 font-bold text-[10px] sm:text-[11px] tracking-wider uppercase">
                          We Drive Your Trust
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: About TransBharat Description & Founder Quote Box (Staggered Entrance) */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="text-center lg:text-left">
              {/* 1. Eyebrow tag (0ms) */}
              <span
                className={`about-tb-reveal about-tb-d0 ${inView ? 'is-visible' : ''} inline-block text-xs font-extrabold tracking-widest text-emerald-600 uppercase mb-1.5`}
              >
                ABOUT TRANSPORT KING
              </span>

              {/* 2. Main heading (100ms) */}
              <h2
                className={`about-tb-reveal about-tb-d1 ${inView ? 'is-visible' : ''} text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-950 tracking-tight leading-[1.15] mb-3`}
              >
                One platform.{' '}
                <br />
                <span className="text-emerald-600">Moving India's freight forward.</span>
              </h2>

              {/* 3. Description paragraphs (200ms) */}
              <div
                className={`about-tb-reveal about-tb-d2 ${inView ? 'is-visible' : ''} space-y-2 text-slate-700 text-xs sm:text-sm leading-relaxed font-normal mb-3.5`}
              >
                <p>
                  Transport King is a smart truck booking platform connecting businesses that need transportation with verified truck owners looking for their next load.
                </p>
                <p>
                  We bring booking, discovery and real-world road transportation together through one simple platform making it easier for businesses to move goods and for truck owners to keep their vehicles moving.
                </p>
              </div>
            </div>

            {/* 4. Dark navy Founder Quote Card (300ms) + One-Time Emerald Shimmer */}
            <div
              className={`about-tb-reveal about-tb-d3 ${inView ? 'is-visible' : ''} bg-slate-900 text-white p-3.5 sm:p-4 rounded-2xl shadow-lg border border-slate-800 mb-4 relative overflow-hidden`}
            >
              <div
                className={`about-tb-shimmer-beam ${inView ? 'is-visible' : ''}`}
                aria-hidden="true"
              />
              <p className="relative z-10 font-medium text-slate-100 text-xs sm:text-sm leading-relaxed mb-2.5 tracking-wide">
                “Transportation works best when people can communicate directly. We built Transport King to simplify how goods move by connecting shippers directly with truck owners — bringing clarity, reliability, and trust to every trip.”
              </p>
              <div className="relative z-10 border-t border-white/15 pt-2">
                <p className="text-[11px] sm:text-xs font-extrabold text-emerald-400 tracking-wider uppercase">
                  — MR. ADARSH HUKKERI,{' '}
                  <span className="text-slate-300 font-semibold">FOUNDER & DIRECTOR</span>
                </p>
              </div>
            </div>

            {/* 5. CTA Button Group (400ms) */}
            <div
              className={`about-tb-reveal about-tb-d4 ${inView ? 'is-visible' : ''} flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-0.5`}
            >
              <button
                onClick={onOpenBooking}
                className="about-tb-primary-cta relative inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-xl shadow-md shadow-emerald-600/20 cursor-pointer"
              >
                <span>Book a Truck</span>
                <ArrowRight className="about-tb-cta-arrow w-4 h-4" />
              </button>

              <button
                onClick={onOpenPartner}
                className="about-tb-secondary-cta inline-flex items-center justify-center gap-2 bg-white border border-slate-300 text-slate-900 font-bold text-xs sm:text-sm px-6 py-3 rounded-xl shadow-xs cursor-pointer"
              >
                <Truck className="about-tb-cta-truck w-4 h-4 text-emerald-600" />
                <span>Join as Driver</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
