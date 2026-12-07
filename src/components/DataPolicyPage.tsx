import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck, UserCheck } from 'lucide-react';

interface DataPolicyPageProps {
  onBack: () => void;
}

export const DataPolicyPage: React.FC<DataPolicyPageProps> = ({ onBack }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const commitmentPoints = [
    {
      lead: 'Minimal & Purposeful Storage:',
      text: 'We collect and retain only essential profile, KYC, and shipment records required to fulfill your bookings.',
    },
    {
      lead: 'Trip-Specific GPS Tracking:',
      text: 'Live location telemetry is activated strictly during active consignments for real-time tracking and route optimization.',
    },
    {
      lead: 'Zero Unauthorized Sharing:',
      text: 'Your contact numbers, business details, and freight rates are never sold or exposed to unverified third parties.',
    },
    {
      lead: 'End-to-End Encrypted Transactions:',
      text: 'All digital invoices, payment flows, and in-app communications are protected with enterprise-grade encryption.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#475569] flex flex-col overflow-x-hidden">
      {/* Minimal White Top Header Bar */}
      <header className="bg-[#FFFFFF] border-b border-[#E2E8F0] sticky top-0 z-20">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-9 h-9 rounded-full border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#ECFDF5] hover:border-[#10B981]/50 text-[#0F172A] hover:text-[#059669] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-base sm:text-lg font-bold text-[#0F172A] tracking-tight">
            Data &amp; Privacy
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-[780px] mx-auto space-y-6">
          {/* Header Card */}
          <section
            className={`bg-[#FFFFFF] border border-[#E2E8F0] rounded-[16px] shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-6 sm:p-10 text-center transition-all duration-500 ease-out ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center mb-4 shadow-xs">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
              Data &amp; Privacy Center
            </h1>
            <p className="mt-2.5 text-sm sm:text-[15px] text-[#64748B] max-w-lg mx-auto leading-relaxed">
              How Transport King safeguards your account, shipment, and location information
            </p>
          </section>

          {/* Main Policy Card */}
          <section
            style={{ transitionDelay: '90ms' }}
            className={`bg-[#FFFFFF] border border-[#E2E8F0] rounded-[16px] shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-6 sm:p-8 transition-all duration-500 ease-out ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                Security &amp; Privacy Commitment
              </h2>
            </div>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#475569] mb-5">
              At Transport King, protecting your operational and personal data is built into every step
              of our logistics network:
            </p>

            <ul className="space-y-3.5 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
              {commitmentPoints.map((item) => (
                <li key={item.lead} className="flex items-start gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] mt-2 shrink-0" />
                  <span>
                    <strong className="font-semibold text-[#0F172A]">{item.lead}</strong>{' '}
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>

            {/* Account & Data Removal Policy Callout Box */}
            <div className="mt-7 rounded-xl bg-[#ECFDF5] border border-emerald-200 p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-[#FFFFFF] border border-emerald-200 text-[#059669] flex items-center justify-center shrink-0 mt-0.5">
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-[15px] font-bold text-[#0F172A]">
                  Account &amp; Data Removal Policy
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-[#475569]">
                  Registered shippers and fleet partners can initiate permanent account deletion
                  anytime directly from their Profile &amp; Security Settings on Transport King. Every
                  deletion request includes a 7-day recovery window—simply sign back in within 7
                  days if you wish to restore your account and trip history.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
