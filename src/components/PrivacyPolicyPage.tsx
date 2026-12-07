import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  Database,
  CheckCircle2,
  Lock,
  Share2,
  SlidersHorizontal,
  HelpCircle,
} from 'lucide-react';

interface PrivacyPolicyPageProps {
  onBackToHome: () => void;
}

interface RevealBlockProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}

const RevealBlock: React.FC<RevealBlockProps> = ({
  children,
  delayMs = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-500 ease-out ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      } ${className}`}
    >
      {children}
    </div>
  );
};

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onBackToHome }) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const dataGatheredItems = [
    {
      lead: 'Account & Identity Details:',
      text: 'Full name, mobile number, email ID, and basic verification/KYC documents.',
    },
    {
      lead: 'Live GPS & Route Telemetry:',
      text: 'Real-time location coordinates to enable active shipment tracking and smart route navigation.',
    },
    {
      lead: 'Shipment & Booking Logs:',
      text: 'Pickup/delivery addresses, cargo type, weight details, and past order records.',
    },
    {
      lead: 'Technical & Device Metrics:',
      text: 'Mobile/browser model, OS version, IP address, and app performance logs.',
    },
    {
      lead: 'Platform Activity:',
      text: 'Search history, saved addresses, notification preferences, and in-app interactions.',
    },
  ];

  const dataUsageItems = [
    'Operating, maintaining, and upgrading the Transport King freight-booking ecosystem.',
    'Matching shippers and businesses with nearby verified transport partners.',
    'Enabling live map tracking and estimated arrival updates for active deliveries.',
    'Generating digital invoices, processing secure payments, and keeping financial records.',
    'Sending timely SMS, email, or push alerts regarding booking confirmations and trip milestones.',
    'Preventing fraud, verifying driver authenticity, and maintaining platform safety.',
  ];

  const dataSharingItems = [
    {
      lead: 'Transport Partners:',
      text: 'Driver and fleet operators receive contact and pickup/drop details solely to fulfill your booking.',
    },
    {
      lead: 'Payment Gateways:',
      text: 'Authorized financial partners process your transactions securely.',
    },
    {
      lead: 'Infrastructure & Analytics Tools:',
      text: 'Trusted technical vendors who help keep the app fast and reliable.',
    },
    {
      lead: 'Legal Compliance:',
      text: 'Government or law enforcement authorities when mandated by applicable Indian laws.',
    },
  ];

  const privacyControlItems = [
    'View and download your stored profile and trip data.',
    'Edit or update outdated contact or business details.',
    'Request permanent account deactivation and data removal.',
    'Unsubscribe from promotional messages or offers.',
    'Manage or pause device location permissions (note: disabling GPS may limit live tracking).',
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#475569] flex flex-col overflow-x-hidden">
      {/* Minimal White Top Header Bar */}
      <header className="bg-[#FFFFFF] border-b border-[#E2E8F0] sticky top-0 z-20">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHome}
            aria-label="Go back"
            className="w-9 h-9 rounded-full border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#ECFDF5] hover:border-[#10B981]/50 text-[#0F172A] hover:text-[#059669] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-base sm:text-lg font-bold text-[#0F172A] tracking-tight">
            Privacy Policy
          </span>
        </div>
      </header>

      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-[900px] mx-auto">

        {/* Single Unified Privacy Policy Document Template */}
        <article className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[16px] shadow-[0_4px_24px_rgba(15,23,42,0.05)] overflow-hidden divide-y divide-[#E2E8F0]">
          {/* Centered Header Block */}
          <RevealBlock className="px-6 py-8 sm:px-10 sm:py-10 text-center bg-gradient-to-b from-[#ECFDF5]/70 to-[#FFFFFF]">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center mb-4 shadow-xs">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
              Privacy Policy
            </h1>
            <p className="mt-2 text-sm sm:text-base font-semibold text-[#059669]">
              Effective Date: November 2026
            </p>
          </RevealBlock>

          {/* 1. Overview */}
          <RevealBlock delayMs={40} className="px-6 py-6 sm:px-10 sm:py-7">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">1. Overview</h2>
            </div>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#475569]">
              Thank you for choosing Transport King. Your trust matters to us, and we are dedicated to
              safeguarding your personal and business data. This policy outlines what information we
              gather, how it powers our logistics network, and the choices you have regarding your
              data when using our web or mobile platform.
            </p>
          </RevealBlock>

          {/* 2. Data We Gather */}
          <RevealBlock delayMs={60} className="px-6 py-6 sm:px-10 sm:py-7">
            <div className="flex items-center gap-3 mb-3.5">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <Database className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">2. Data We Gather</h2>
            </div>
            <ul className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
              {dataGatheredItems.map((item) => (
                <li key={item.lead} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] mt-2 shrink-0" />
                  <span>
                    <strong className="font-semibold text-[#0F172A]">{item.lead}</strong>{' '}
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </RevealBlock>

          {/* 3. Purpose of Data Usage */}
          <RevealBlock delayMs={80} className="px-6 py-6 sm:px-10 sm:py-7">
            <div className="flex items-center gap-3 mb-3.5">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                3. Purpose of Data Usage
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
              {dataUsageItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] mt-2 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </RevealBlock>

          {/* 4. Security & Storage */}
          <RevealBlock delayMs={100} className="px-6 py-6 sm:px-10 sm:py-7">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                4. Security &amp; Storage
              </h2>
            </div>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#475569]">
              We use modern encryption protocols and secure cloud infrastructure to shield your
              records from unauthorized access or misuse. While we follow strict industry practices
              to protect your account, please note that no online network or digital storage system
              can be guaranteed 100% immune to security risks.
            </p>
          </RevealBlock>

          {/* 5. When We Share Data */}
          <RevealBlock delayMs={120} className="px-6 py-6 sm:px-10 sm:py-7">
            <div className="flex items-center gap-3 mb-3.5">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <Share2 className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">5. When We Share Data</h2>
            </div>
            <ul className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
              {dataSharingItems.map((item) => (
                <li key={item.lead} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] mt-2 shrink-0" />
                  <span>
                    <strong className="font-semibold text-[#0F172A]">{item.lead}</strong>{' '}
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 pt-3.5 border-t border-[#E2E8F0]/80 text-sm sm:text-[15px] font-bold text-[#0F172A]">
              Transport King never sells or rents your personal information to third-party marketers.
            </p>
          </RevealBlock>

          {/* 6. Your Privacy Controls */}
          <RevealBlock delayMs={140} className="px-6 py-6 sm:px-10 sm:py-8">
            <div className="flex items-center gap-3 mb-3.5">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                6. Your Privacy Controls
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
              {privacyControlItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] mt-2 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {/* Soft Emerald Callout Banner */}
            <div className="mt-6 rounded-xl bg-[#ECFDF5] border border-emerald-200 border-l-4 border-l-[#059669] p-4 sm:p-5 flex items-start gap-3">
              <HelpCircle className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
              <p className="text-sm leading-relaxed text-[#0F172A] font-medium">
                Need help with your data settings? Reach out directly via the Help &amp; Support
                section in your Transport King dashboard.
              </p>
            </div>
          </RevealBlock>
        </article>
        </div>
      </main>
    </div>
  );
};
