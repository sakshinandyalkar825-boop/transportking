import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, Mail, Phone } from 'lucide-react';

interface ContactPageProps {
  onBack: () => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({ onBack }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const contactMethods = [
    {
      title: 'Call Us',
      value: '+91 98765 43210',
      hint: 'Tap to call',
      href: 'tel:+919876543210',
      icon: Phone,
    },
    {
      title: 'Email Us (Gmail)',
      value: 'transportking.support@gmail.com',
      hint: 'Tap to send email',
      href: 'mailto:transportking.support@gmail.com',
      icon: Mail,
    },
    {
      title: 'Email Us (Official)',
      value: 'support@transportking.in',
      hint: 'Tap to send email',
      href: 'mailto:support@transportking.in',
      icon: Mail,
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
            Contact Us
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-[780px] mx-auto space-y-6">
          {/* Get in Touch Header Card */}
          <section
            className={`bg-[#FFFFFF] border border-[#E2E8F0] rounded-[16px] shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-6 sm:p-10 text-center transition-all duration-500 ease-out ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center mb-4 shadow-xs">
              <Phone className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
              Get in Touch
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] text-[#64748B] leading-relaxed">
              We&apos;re here to help! Reach out to us anytime
            </p>
          </section>

          {/* Contact Methods List */}
          <section
            style={{ transitionDelay: '70ms' }}
            className={`space-y-3.5 transition-all duration-500 ease-out ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] px-0.5">
              Contact Methods
            </h2>

            <div className="space-y-3">
              {contactMethods.map((method) => {
                const Icon = method.icon;
                return (
                  <a
                    key={method.title}
                    href={method.href}
                    className="group bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#10B981]/60 rounded-[16px] shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_6px_22px_rgba(5,150,105,0.08)] p-4 sm:p-5 flex items-center justify-between gap-4 transition-all duration-200"
                  >
                    <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm sm:text-[15px] font-bold text-[#0F172A]">
                          {method.title}
                        </div>
                        <div className="text-sm sm:text-[15px] font-semibold text-[#059669] truncate mt-0.5">
                          {method.value}
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5">{method.hint}</div>
                      </div>
                    </div>

                    <span className="w-9 h-9 rounded-full bg-[#059669] group-hover:bg-[#047857] text-[#FFFFFF] flex items-center justify-center shrink-0 transition-colors shadow-xs">
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </a>
                );
              })}
            </div>
          </section>

          {/* Support Hours Card */}
          <section
            style={{ transitionDelay: '130ms' }}
            className={`bg-[#FFFFFF] border border-[#E2E8F0] rounded-[16px] shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-6 sm:p-8 space-y-4 transition-all duration-500 ease-out ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">Support Hours</h2>

            <div className="space-y-2.5 text-sm sm:text-[15px]">
              <div className="flex items-center gap-3 text-[#0F172A] font-medium">
                <Phone className="w-4 h-4 text-[#059669] shrink-0" />
                <span>Phone Support: 24/7</span>
              </div>
              <div className="flex items-center gap-3 text-[#0F172A] font-medium">
                <Mail className="w-4 h-4 text-[#059669] shrink-0" />
                <span>Email Support: We respond within 48 hours</span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#64748B] pt-1">
              Our team is always ready to assist you with any questions or concerns about Transport King
              services.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};
