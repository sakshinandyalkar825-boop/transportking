import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { PanIndiaCoverage } from './components/PanIndiaCoverage';
import { ProcessSection } from './components/ProcessSection';
import { TruckDiscoveryNetwork } from './components/TruckDiscoveryNetwork';
import { TrustVerification } from './components/TrustVerification';
import { IntroOverview } from './components/IntroOverview';
import { RouteCorridors } from './components/RouteCorridors';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { AdminDashboard } from './components/AdminDashboard';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage';
import { DataPolicyPage } from './components/DataPolicyPage';
import { ContactPage } from './components/ContactPage';
import { Phone, MessageSquare, ArrowUp } from 'lucide-react';

type ActiveRoute = 'home' | 'admin' | 'privacy-policy' | 'data-policy' | 'contact';

const resolveRouteFromLocation = (): ActiveRoute => {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.includes('/admin') || hash.includes('admin')) return 'admin';
  if (path.includes('/privacy-policy') || hash.includes('privacy-policy')) return 'privacy-policy';
  if (path.includes('/data-policy') || hash.includes('data-policy')) return 'data-policy';
  if (path.includes('/contact') || hash === '#/contact') return 'contact';
  return 'home';
};

export function App() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>(resolveRouteFromLocation);
  const [previousRoute, setPreviousRoute] = useState<ActiveRoute>('home');
  const isAdminView = activeRoute === 'admin';
  const isPrivacyView = activeRoute === 'privacy-policy';
  const isDataPolicyView = activeRoute === 'data-policy';
  const isContactView = activeRoute === 'contact';

  useEffect(() => {
    const onPopState = () => {
      setActiveRoute(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const scrollToElementById = useCallback((targetId: string) => {
    if (targetId === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(targetId);
    if (el) {
      const navbarHeight = 80;
      const elementPosition = el.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navbarHeight;
      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth',
      });
      try {
        window.history.pushState(null, '', `#${targetId}`);
      } catch {}
    } else {
      window.location.hash = `#${targetId}`;
    }
  }, []);

  // Navigate to Home (and optionally scroll to a section)
  const navigateToHome = useCallback(
    (targetId?: string, role?: 'customers' | 'drivers') => {
      setActiveRoute('home');
      try {
        window.history.pushState(null, '', targetId && targetId !== 'hero' ? `/#${targetId}` : '/');
      } catch {}

      if (role) {
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('switch-process-role', { detail: role }));
        }, 60);
      }

      if (targetId && targetId !== 'hero') {
        setTimeout(() => {
          scrollToElementById(targetId);
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [scrollToElementById]
  );

  // Open Admin Dashboard
  const handleOpenAdminView = () => {
    setPreviousRoute(activeRoute);
    setActiveRoute('admin');
    try {
      window.history.pushState(null, '', '/admin');
    } catch {}
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Open Privacy Policy
  const handleOpenPrivacyPolicy = () => {
    setPreviousRoute(activeRoute);
    setActiveRoute('privacy-policy');
    try {
      window.history.pushState(null, '', '/privacy-policy');
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open Data & Privacy Policy
  const handleOpenDataPolicy = () => {
    setPreviousRoute(activeRoute);
    setActiveRoute('data-policy');
    try {
      window.history.pushState(null, '', '/data-policy');
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open Contact Support Page
  const handleOpenContact = () => {
    setPreviousRoute(activeRoute);
    setActiveRoute('contact');
    try {
      window.history.pushState(null, '', '/contact');
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Back from subpage to previous page or Home
  const handleBackFromSubpage = () => {
    if (previousRoute === 'privacy-policy') {
      handleOpenPrivacyPolicy();
      return;
    }
    if (previousRoute === 'data-policy') {
      handleOpenDataPolicy();
      return;
    }
    navigateToHome();
  };

  // Smooth scroll redirect to the Download App section (#mobile-app)
  const scrollToDownloadApp = () => {
    if (activeRoute !== 'home') {
      navigateToHome('mobile-app');
      return;
    }
    scrollToElementById('mobile-app');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* If in Admin Dashboard mode, render Dedicated Admin Dashboard on top */}
      {isAdminView && (
        <AdminDashboard onBackToWebsite={() => navigateToHome()} />
      )}

      {/* Privacy Policy Route (/privacy-policy) */}
      {isPrivacyView && (
        <PrivacyPolicyPage onBackToHome={handleBackFromSubpage} />
      )}

      {/* Data & Privacy Route (/data-policy) */}
      {isDataPolicyView && (
        <DataPolicyPage onBack={handleBackFromSubpage} />
      )}

      {/* Contact Us Route (/contact) */}
      {isContactView && (
        <ContactPage onBack={handleBackFromSubpage} />
      )}

      {/* Main Landing Page Content */}
      <div
        className={`min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-600 selection:text-white relative w-full max-w-full overflow-x-hidden ${
          activeRoute !== 'home' ? 'hidden' : ''
        }`}
      >
        {/* 1. Professional Navigation Bar */}
        <Navbar
          onOpenBooking={scrollToDownloadApp}
          onOpenPartner={scrollToDownloadApp}
          onOpenAdmin={handleOpenAdminView}
          isAdminView={isAdminView}
        />

        {/* Main Landing Page Content */}
        <main className="flex-1 w-full max-w-full overflow-x-hidden">
          {/* Hero Section */}
          <Hero
            onSearchTrucks={scrollToDownloadApp}
            onOpenPartner={scrollToDownloadApp}
            onOpenBooking={scrollToDownloadApp}
            isVisible={activeRoute === 'home'}
          />

          {/* About Section */}
          <AboutSection
            onOpenBooking={scrollToDownloadApp}
            onOpenPartner={scrollToDownloadApp}
          />

          {/* Pan India Truck Booking Network (Coverage & Logistics) */}
          <PanIndiaCoverage
            onOpenBooking={scrollToDownloadApp}
            onOpenPartner={scrollToDownloadApp}
          />

          {/* The Transportation Process */}
          <ProcessSection
            onOpenBooking={scrollToDownloadApp}
            onOpenPartner={scrollToDownloadApp}
          />

          {/* Truck Discovery Network */}
          <TruckDiscoveryNetwork onBookTruck={scrollToDownloadApp} />

          {/* Fleet & Driver Portal ("Grow Your Transport Business with Every Journey.") */}
          <TrustVerification onOpenPartner={scrollToDownloadApp} />

          {/* Mobile App Download Section ("Everything you need, on your phone.") */}
          <IntroOverview />

          {/* 3-Pillar Trust & Verification ("Verified Drivers. Confirmed Vehicles.") */}
          <RouteCorridors onSelectRoute={scrollToDownloadApp} />

          {/* Live Transportation Network & Active Freight Routes */}
          <ContactSection onOpenBooking={scrollToDownloadApp} />
        </main>

        {/* Professional Footer with Platform, Quick Links, and Office Address */}
        <Footer
          onOpenBooking={scrollToDownloadApp}
          onOpenPartner={scrollToDownloadApp}
          onOpenAdmin={handleOpenAdminView}
          onOpenPrivacyPolicy={handleOpenPrivacyPolicy}
          onOpenDataPolicy={handleOpenDataPolicy}
          onOpenContact={handleOpenContact}
        />

        {/* Floating Action Buttons */}
        <div className="fixed bottom-2.5 right-2.5 sm:bottom-6 sm:right-6 z-40 flex flex-col gap-1.5 sm:gap-3">
          <button
            onClick={scrollToTop}
            title="Scroll to top"
            className="w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-slate-900/95 hover:bg-slate-800 text-white shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer border border-slate-700"
          >
            <ArrowUp className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-emerald-400" />
          </button>

          <a
            href="https://wa.me/919570071001"
            target="_blank"
            rel="noreferrer"
            title="Chat on WhatsApp"
            className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-xl shadow-emerald-900/20 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 sm:w-6 sm:h-6" />
          </a>

          <a
            href="tel:9570071001"
            title="Call 24/7 Helpline"
            className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-slate-950/95 hover:bg-slate-800 text-white shadow-xl shadow-slate-950/20 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer border border-slate-700"
          >
            <Phone className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
          </a>
        </div>
      </div>
    </>
  );
}

export default App;
