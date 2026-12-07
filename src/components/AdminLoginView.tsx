import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Truck,
  Users,
  Zap,
  Lock,
  Sparkles,
  RotateCcw,
} from 'lucide-react';

interface AdminLoginViewProps {
  onSuccessLogin: () => void;
  onBackToWebsite: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  onSuccessLogin,
  onBackToWebsite,
}) => {
  const [mobileNumber, setMobileNumber] = useState('9876543210');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Handle Send OTP
  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNumber = mobileNumber.replace(/\D/g, '');
    if (cleanNumber.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setError('');
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setStep('otp');
    }, 400);
  };

  // Handle OTP Input Changes
  const handleOtpChange = (index: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const newOtp = [...otp];
    newOtp[index] = val.slice(-1);
    setOtp(newOtp);

    // Auto-advance
    if (val && index < 3) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-input-${index - 1}`);
      prevInput?.focus();
    }
  };

  // Handle Verify OTP
  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const enteredOtp = otp.join('');
    if (enteredOtp.length < 4) {
      setError('Please enter the 4-digit OTP.');
      return;
    }
    setIsLoading(true);
    setError('');
    setTimeout(() => {
      setIsLoading(false);
      onSuccessLogin();
    }, 400);
  };

  // Quick 1-Click Demo Login
  const handleQuickDemo = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onSuccessLogin();
    }, 300);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ebf7f2] via-[#f7fbf9] to-[#e4f6ed] text-slate-900 flex flex-col items-center p-3 sm:p-5 lg:p-7 relative overflow-x-hidden overflow-y-auto font-sans selection:bg-emerald-600 selection:text-white">
      {/* High-Tech Circuit Traces & Glow in Background (Matches Reference Image) */}
      {/* Top Right Circuit Traces */}
      <div className="absolute top-0 right-0 w-80 sm:w-96 h-80 pointer-events-none opacity-45 z-0">
        <svg className="w-full h-full" viewBox="0 0 300 250" fill="none">
          <path d="M 50 20 L 150 20 L 220 90 L 300 90" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.45" />
          <path d="M 100 50 L 180 50 L 240 110 L 300 110" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.35" />
          <path d="M 140 80 L 200 80 L 260 140 L 300 140" stroke="#10b981" strokeWidth="1" strokeOpacity="0.3" strokeDasharray="4 4" />
          <circle cx="50" cy="20" r="3.5" fill="#10b981" />
          <circle cx="220" cy="90" r="3" fill="#34d399" />
          <circle cx="100" cy="50" r="3" fill="#10b981" />
          <circle cx="240" cy="110" r="3" fill="#34d399" />
        </svg>
      </div>

      {/* Bottom Right Circuit Traces */}
      <div className="absolute bottom-0 right-0 w-72 sm:w-96 h-72 pointer-events-none opacity-40 z-0">
        <svg className="w-full h-full" viewBox="0 0 300 250" fill="none">
          <path d="M 300 180 L 220 180 L 160 230 L 80 230" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.45" />
          <path d="M 300 210 L 240 210 L 190 250" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.35" />
          <circle cx="220" cy="180" r="3" fill="#34d399" />
          <circle cx="160" cy="230" r="3" fill="#10b981" />
        </svg>
      </div>

      {/* Ambient Lighting Halos */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[350px] bg-emerald-400/15 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-1/3 right-1/4 w-[450px] h-[350px] bg-teal-400/12 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Floating Top Navigation Header */}
      <header className="w-full max-w-md md:max-w-lg lg:max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4 relative z-20 mt-auto">
        <button
          onClick={onBackToWebsite}
          className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-slate-700 hover:text-emerald-700 bg-white/90 hover:bg-white px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full border border-slate-200/90 shadow-sm transition-all cursor-pointer group active:scale-95 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 group-hover:-translate-x-0.5 transition-transform shrink-0" />
          <span>Back to Public Website</span>
        </button>

        <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-emerald-100/80 border border-emerald-300 text-emerald-900 text-[10px] sm:text-[11px] font-black uppercase tracking-wider shadow-2xs whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span>Admin Access Portal</span>
        </div>
      </header>

      {/* Main Unified Container (Matches media_1795600456788_761bd077.jpg Structure & UI) */}
      <div className="w-full max-w-md md:max-w-lg lg:max-w-6xl mx-auto mb-auto bg-white/95 rounded-2xl sm:rounded-[32px] border border-slate-200/90 shadow-2xl shadow-emerald-900/10 overflow-hidden relative z-10 grid grid-cols-1 lg:grid-cols-12 min-h-0 lg:min-h-[600px]">
        {/* =======================================================================
            LEFT COLUMN: THE AUTHENTIC TRANSBHARAT VISUAL HERO ARTWORK (Desktop Only)
            ======================================================================= */}
        <div className="hidden lg:flex lg:col-span-7 relative overflow-hidden bg-gradient-to-br from-[#f8fdfa] via-white to-[#edf8f3] border-b lg:border-b-0 lg:border-r border-slate-200/80 items-center justify-center lg:h-auto lg:min-h-full">
          <img
            src="/trucks/admin_login_left_hero.jpg"
            alt="Transport King - We Drive Your Trust"
            className="w-full h-auto lg:h-full object-contain lg:object-cover object-center lg:object-left select-none pointer-events-none"
          />
        </div>

        {/* =======================================================================
            RIGHT COLUMN: WELCOME BACK SIGN IN CARD (Matches Reference Image)
            ======================================================================= */}
        <div className="lg:col-span-5 p-5 sm:p-7 lg:p-9 flex flex-col justify-center bg-white relative z-10">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile-Only Transport King Brand Logo */}
            <div className="lg:hidden flex items-center gap-3 mb-5 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-2xl bg-white p-0.5 border border-slate-200 flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
                <img
                  src="/transport-king-logo.jpg"
                  alt="TK Transport King"
                  className="w-full h-full object-contain rounded-[13px]"
                />
              </div>
              <div className="min-w-0">
                <div className="font-black text-xl tracking-tight text-slate-950 leading-tight">
                  Transport <span className="text-emerald-600">King</span>
                </div>
                <p className="text-[11px] font-bold text-slate-500 tracking-tight truncate">
                  We Drive Your Trust
                </p>
              </div>
            </div>

            {/* Header */}
            <div className="mb-5 sm:mb-6">
              <h2 className="text-2xl sm:text-[28px] font-black text-slate-950 tracking-tight leading-tight">
                Welcome back.
              </h2>
              <p className="text-xs sm:text-[13px] text-slate-600 font-normal mt-1 leading-relaxed">
                Sign in to access your Transport King transportation network.
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* STEP 1: MOBILE NUMBER FORM */}
            {step === 'phone' ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-[10.5px] font-black text-slate-600 uppercase tracking-wider mb-1.5">
                    Mobile Number
                  </label>
                  <div className="flex items-center gap-2">
                    {/* Country Code Pill */}
                    <div className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 shrink-0 select-none">
                      +91
                    </div>
                    {/* Input Field */}
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      maxLength={10}
                      required
                      placeholder="Enter 10-digit number"
                      className="w-full px-3.5 sm:px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                    />
                  </div>
                </div>

                {/* Send OTP Button (Solid Vibrant Emerald Green) */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 sm:py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                >
                  <span>{isLoading ? 'Sending OTP...' : 'Send OTP'}</span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </button>
              </form>
            ) : (
              /* STEP 2: OTP VERIFICATION FORM */
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[10.5px] font-black text-slate-600 uppercase tracking-wider">
                      Enter 4-Digit Code
                    </label>
                    <span className="text-[10px] text-emerald-600 font-bold">Demo OTP: 1234</span>
                  </div>
                  <div className="flex items-center justify-center sm:justify-between gap-2 sm:gap-2.5">
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`otp-input-${idx}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="w-11 h-11 min-[360px]:w-12 min-[360px]:h-12 sm:w-13 sm:h-13 text-center text-lg font-black bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-slate-900"
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 sm:py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                >
                  <Lock className="w-4 h-4 text-white" />
                  <span>{isLoading ? 'Verifying...' : 'Verify & Enter Dashboard'}</span>
                </button>

                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => setStep('phone')}
                    className="text-slate-500 hover:text-slate-800 transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Change Number</span>
                  </button>
                  <span className="text-slate-400">Resend in 30s</span>
                </div>
              </form>
            )}

            {/* Trust Note under Button (Matches Reference) */}
            <div className="flex items-start gap-1.5 text-[11px] text-slate-500 mt-2.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>Secure mobile verification. Your number is used only for authentication.</span>
            </div>

            {/* VERIFIED TRANSBHARAT NETWORK STATUS CARD (Matches Reference Image) */}
            <div className="bg-slate-50 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 mt-5">
              {/* Card Header with Active Pulsing Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-200/70">
                <span className="text-[10px] sm:text-[10.5px] font-black text-slate-700 tracking-wider uppercase">
                  Verified Transport King Network
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100/90 text-emerald-800 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  <span>Active</span>
                </span>
              </div>

              {/* Two Roles Grid: Customers & Truck Owners */}
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3 mb-3">
                {/* Customers Column */}
                <div className="flex items-start gap-2">
                  <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Customers</div>
                    <div className="text-[10.5px] text-slate-500 leading-tight">
                      Post & book verified trucks
                    </div>
                  </div>
                </div>

                {/* Truck Owners Column */}
                <div className="flex items-start gap-2">
                  <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Truck className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Truck Owners</div>
                    <div className="text-[10.5px] text-slate-500 leading-tight">
                      Discover freight & return trips
                    </div>
                  </div>
                </div>
              </div>

              {/* Direct Connection Note */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-600 pt-2 border-t border-slate-200/70">
                <Zap className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>Direct connection</span>
                <span className="text-slate-300">•</span>
                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>No unnecessary middlemen</span>
              </div>
            </div>

            {/* Quick 1-Click Demo Shortcut */}
            <div className="mt-4 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleQuickDemo}
                className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Quick 1-Click Demo Sign In</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
