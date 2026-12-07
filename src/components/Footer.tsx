import React from 'react';
import { Phone, Mail, MapPin } from 'lucide-react';

interface FooterProps {
  onOpenBooking: () => void;
  onOpenPartner: () => void;
  onOpenAdmin: () => void;
  onOpenPrivacyPolicy: () => void;
  onOpenDataPolicy: () => void;
  onOpenContact: () => void;
  onNavigateSection?: (targetId: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenBooking,
  onOpenPartner,
  onOpenAdmin,
  onOpenPrivacyPolicy,
  onOpenDataPolicy,
  onOpenContact,
  onNavigateSection,
}) => {
  const handleSectionAnchor = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetId: string,
    role?: 'customers' | 'drivers'
  ) => {
    e.preventDefault();
    if (role) {
      window.dispatchEvent(new CustomEvent('switch-process-role', { detail: role }));
    }
    if (onNavigateSection) {
      onNavigateSection(targetId);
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
  };
  return (
    <footer className="bg-slate-950 text-slate-400 text-xs pt-12 pb-10 sm:pt-16 sm:pb-12 border-t border-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-slate-900 text-center md:text-left">
          {/* Column 1: Brand Info */}
          <div className="space-y-4 flex flex-col items-center md:items-start">
            <div className="flex items-center justify-center md:justify-start gap-3 group">
              <div className="w-12 h-12 rounded-xl bg-white p-0.5 border border-slate-200/90 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300 shrink-0 overflow-hidden">
                <img
                  src="/transport-king-logo.jpg"
                  alt="TK Transport King"
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>

              <div>
                <span className="font-black text-xl tracking-tight text-white block leading-tight">
                  Transport <span className="text-emerald-400">King</span>
                </span>
                <p className="text-[11px] text-slate-300 font-bold tracking-tight mt-0.5">
                  We Drive Your Trust
                </p>
              </div>
            </div>

            <p className="text-slate-400 text-xs leading-relaxed">
              A smart truck booking platform connecting shippers and verified truck drivers across India for inter-city route trips, return trips, and local freight transportation.
            </p>

            <p className="text-[11px] text-slate-500 italic">
              All driver and vehicle verifications are conducted internally within the Transport King platform to maintain network quality.
            </p>
          </div>

          {/* Column 2: Platform Links (Screenshot 2) */}
          <div className="space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wider uppercase">Platform</h4>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="#process"
                  onClick={(e) => handleSectionAnchor(e, 'process')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#discovery"
                  onClick={(e) => handleSectionAnchor(e, 'discovery', 'customers')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  For Customers
                </a>
              </li>
              <li>
                <a
                  href="#verification"
                  onClick={(e) => handleSectionAnchor(e, 'verification', 'drivers')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  For Drivers
                </a>
              </li>
              <li>
                <a
                  href="#routes"
                  onClick={(e) => handleSectionAnchor(e, 'routes')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Verification
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Quick Links (Screenshot 2) */}
          <div className="space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wider uppercase">Quick Links</h4>
            <ul className="space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="hover:text-emerald-400 transition-colors text-center md:text-left cursor-pointer"
                >
                  Book a Truck
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPartner}
                  className="hover:text-emerald-400 transition-colors text-center md:text-left cursor-pointer"
                >
                  Driver Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hover:text-emerald-400 transition-colors text-center md:text-left cursor-pointer"
                >
                  Admin Login
                </button>
              </li>
              <li>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenContact();
                  }}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Contact Support
                </a>
              </li>
              <li>
                <a
                  href="/privacy-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenPrivacyPolicy();
                  }}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/data-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenDataPolicy();
                  }}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Data Privacy
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Address (Screenshot 2) */}
          <div className="space-y-3 flex flex-col items-center md:items-start">
            <h4 className="text-white font-bold text-sm tracking-wider uppercase">Contact & Address</h4>
            <div className="space-y-3 text-xs flex flex-col items-center md:items-start">
              <div className="flex items-start justify-center md:justify-start gap-2.5 text-slate-400 max-w-xs md:max-w-none">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed break-words">
                  Sangli, plot no 350, Market yard, opposite of vasant mangal kary, Sangli, MAHARASHTRA, SANGLI , Pin 416416
                </span>
              </div>

              <div className="flex items-center justify-center md:justify-start gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <a href="tel:+919876543210" className="text-slate-200 hover:text-emerald-400 font-bold">
                  +91 98765 43210
                </a>
              </div>

              <div className="flex items-center justify-center md:justify-start gap-2.5 max-w-full">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <a href="mailto:transportking.support@gmail.com" className="text-slate-200 hover:text-emerald-400 break-all sm:break-normal">
                  transportking.support@gmail.com
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar (Screenshot 2) */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-[11px] text-slate-500 text-center sm:text-left">
          <div>
            © 2026 Transport King Truck Booking. All rights reserved.
          </div>
          <div className="text-slate-400 font-medium">
            Smart Logistics & Fleet Network
          </div>
        </div>
      </div>
    </footer>
  );
};
