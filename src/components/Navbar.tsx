import React, { useState, useEffect } from 'react';
import {
  Menu,
  X,
  ArrowRight,
} from 'lucide-react';

interface NavbarProps {
  onOpenBooking: () => void;
  onOpenPartner: () => void;
  onOpenAdmin: () => void;
  isAdminView: boolean;
  onNavigateSection?: (targetId: string, role?: 'customers' | 'drivers') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenBooking: _onOpenBooking,
  onOpenPartner: _onOpenPartner,
  onOpenAdmin: _onOpenAdmin,
  onNavigateSection,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('hero');

  // Track scroll position for backdrop blur and active section scroll-spy
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);

      // Scroll Spy using getBoundingClientRect for 100% reliable active indicator
      const sectionIds = ['routes', 'mobile-app', 'verification', 'discovery', 'process', 'hero'];

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          // If the top of the section is at or above 140px from the top of the viewport
          if (rect.top <= 140) {
            setActiveSection(id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems: { label: string; href: string; targetId: string; role?: 'customers' | 'drivers' }[] = [
    { label: 'How It Works', href: '#process', targetId: 'process' },
    { label: 'For Customers', href: '#discovery', targetId: 'discovery', role: 'customers' },
    { label: 'For Drivers', href: '#verification', targetId: 'verification', role: 'drivers' },
    { label: 'Download App', href: '#mobile-app', targetId: 'mobile-app' },
    { label: 'Trust & Verification', href: '#routes', targetId: 'routes' },
  ];

  // Guaranteed Smooth Scroll with Immediate Active State Update & Navbar Offset Calculation
  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetId: string,
    role?: 'customers' | 'drivers'
  ) => {
    e.preventDefault();

    // Immediately highlight the clicked navbar item
    setActiveSection(targetId);

    // If clicking For Shippers or For Drivers, automatically switch the ProcessSection tab
    if (role) {
      window.dispatchEvent(new CustomEvent('switch-process-role', { detail: role }));
    }

    if (onNavigateSection) {
      onNavigateSection(targetId, role);
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
      return;
    }

    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      const navbarHeight = 80;
      const elementPosition = targetElement.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navbarHeight;

      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth',
      });

      try {
        window.history.pushState(null, '', `#${targetId}`);
      } catch {}
    }

    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b w-full ${
          isScrolled
            ? 'bg-slate-950/98 backdrop-blur-xl shadow-2xl py-2.5 sm:py-3 border-slate-800'
            : 'bg-slate-950/95 backdrop-blur-lg py-3 sm:py-4 border-slate-800/90'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          {/* Transport King Brand Logo */}
          <a
            href="#hero"
            onClick={(e) => handleNavClick(e, 'hero')}
            className="flex items-center gap-2.5 sm:gap-3 group cursor-pointer min-w-0"
          >
            <div className="relative flex items-center justify-center shrink-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white p-0.5 border border-slate-200/90 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300 overflow-hidden">
                <img
                  src="/transport-king-logo.jpg"
                  alt="TK Transport King"
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-black text-lg min-[360px]:text-xl sm:text-2xl tracking-tight leading-tight text-white group-hover:text-emerald-300 transition-colors drop-shadow-xs whitespace-nowrap">
                  Transport <span className="text-emerald-400">King</span>
                </span>
              </div>
              <p className="text-[10.5px] sm:text-[11px] text-slate-300 font-bold tracking-tight leading-tight truncate mt-0.5">
                We Drive Your Trust
              </p>
            </div>
          </a>

          {/* Desktop Navigation Links (Screenshot 2) */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-7 mx-auto">
            {navItems.map((item) => {
              const isActive = activeSection === item.targetId;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.targetId, item.role)}
                  className={`text-[13px] xl:text-sm font-black whitespace-nowrap transition-all duration-200 cursor-pointer flex items-center gap-1.5 py-1 relative group outline-none focus:outline-none focus:ring-0 ${
                    isActive
                      ? 'text-emerald-400'
                      : 'text-slate-100 hover:text-emerald-300'
                  }`}
                >
                  <span>{item.label}</span>

                  {/* Underline Indicator */}
                  <span
                    className={`absolute -bottom-1.5 left-0 h-0.5 bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full transition-all duration-200 ${
                      isActive ? 'w-full opacity-100' : 'w-0 opacity-0 group-hover:w-full group-hover:opacity-100'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Action CTA Button (Screenshot 2) */}
          <div className="hidden md:flex items-center shrink-0 ml-2 xl:ml-4">
            <a
              href="#mobile-app"
              onClick={(e) => handleNavClick(e, 'mobile-app')}
              className="px-4 xl:px-6 py-2.5 text-xs xl:text-sm font-black whitespace-nowrap rounded-xl text-slate-950 bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 hover:from-emerald-300 hover:to-teal-200 transition-all shadow-lg shadow-emerald-500/30 flex items-center gap-2 active:scale-95 cursor-pointer transform hover:-translate-y-0.5"
            >
              <span>Download App</span>
              <ArrowRight className="w-4 h-4 text-slate-950 stroke-[3]" />
            </a>
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="flex items-center gap-2 lg:hidden shrink-0">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-white hover:bg-slate-900 border border-slate-700 cursor-pointer flex items-center justify-center transition-colors"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6 text-emerald-400" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Left-Side Navigation Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[55] lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Mobile Left-Side Compact Navigation Sidebar */}
      <aside
        className={`fixed top-2.5 left-2.5 sm:top-4 sm:left-4 w-[268px] max-w-[85vw] max-h-[calc(100dvh-20px)] bg-slate-950 rounded-2xl border border-slate-800/90 shadow-2xl z-[60] lg:hidden flex flex-col overflow-hidden transition-all duration-200 ease-out ${
          mobileMenuOpen
            ? 'opacity-100 translate-x-0 scale-100 pointer-events-auto'
            : 'opacity-0 -translate-x-4 scale-95 pointer-events-none'
        }`}
        aria-label="Mobile navigation"
      >
        {/* Drawer Header with Transport King Logo */}
        <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-white p-0.5 border border-slate-200/80 flex items-center justify-center shadow-md shrink-0 overflow-hidden">
                <img
                  src="/transport-king-logo.jpg"
                  alt="TK Transport King"
                  className="w-full h-full object-contain rounded-[13px]"
                />
              </div>
              <div className="min-w-0">
                <span className="font-black text-base tracking-tight text-white block leading-tight">
                  Transport <span className="text-emerald-400">King</span>
                </span>
                <p className="text-[9.5px] text-slate-300 font-bold tracking-tight truncate">
                  We Drive Your Trust
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-xl text-slate-300 hover:text-emerald-400 hover:bg-slate-900 border border-slate-700/80 cursor-pointer flex items-center justify-center transition-colors shrink-0"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Navigation Links */}
          <nav className="overflow-y-auto px-3 py-2.5 space-y-1">
            {navItems.map((item) => {
              const isActive = activeSection === item.targetId;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.targetId, item.role)}
                  className={`flex items-center justify-between px-3 py-2.5 text-xs font-extrabold rounded-xl transition-colors cursor-pointer border ${
                    isActive
                      ? 'bg-slate-900 text-emerald-400 border-emerald-500/40'
                      : 'text-white hover:bg-slate-900 hover:text-emerald-400 border-transparent hover:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </a>
              );
            })}
          </nav>

        {/* Drawer Footer CTA */}
        <div className="p-3 border-t border-slate-800/80 shrink-0">
          <a
            href="#mobile-app"
            onClick={(e) => {
              handleNavClick(e, 'mobile-app');
            }}
            className="w-full py-2.5 px-4 text-center text-xs font-black rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-slate-950 shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
          >
            <span>Download App</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
          </a>
        </div>
      </aside>
      {/* Constant Spacer to preserve top space for fixed navbar */}
      <div className="h-[69px] sm:h-[80px] shrink-0 pointer-events-none" aria-hidden="true" />
    </>
  );
};
