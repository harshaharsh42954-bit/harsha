import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import heroPlateImg from '../assets/images/hero_smart_meal_1797530137509.jpg';
import { useAuth } from '../context/AuthContext';

type EmailMode = 'login' | 'signup' | 'reset';

const FloatingTomato: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 64 64"
    className={`drop-shadow-[0_12px_18px_rgba(220,38,38,0.28)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="tomatoGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ff8a65" />
        <stop offset="45%" stopColor="#ef4444" />
        <stop offset="100%" stopColor="#991b1b" />
      </radialGradient>
    </defs>
    <ellipse cx="32" cy="36" rx="22" ry="20" fill="url(#tomatoGrad)" />
    <ellipse cx="24" cy="28" rx="6" ry="3.5" transform="rotate(-24 24 28)" fill="white" fillOpacity="0.45" />
    <path
      d="M32 18C28 12 22 14 20 18C25 18 28 19 32 21C36 19 39 18 44 18C42 14 36 12 32 18Z"
      fill="#15803d"
    />
    <path d="M32 10V20" stroke="#166534" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

const FloatingAvocado: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 64 64"
    className={`drop-shadow-[0_12px_18px_rgba(21,128,61,0.24)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="avoSkin" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#166534" />
        <stop offset="100%" stopColor="#0d2818" />
      </linearGradient>
      <radialGradient id="avoFlesh" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#ecfccb" />
        <stop offset="65%" stopColor="#bef264" />
        <stop offset="100%" stopColor="#65a30d" />
      </radialGradient>
      <radialGradient id="avoPit" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#d97706" />
        <stop offset="60%" stopColor="#92400e" />
        <stop offset="100%" stopColor="#451a03" />
      </radialGradient>
    </defs>
    <path
      d="M32 8C23 8 15 24 15 39C15 50 22.5 57 32 57C41.5 57 49 50 49 39C49 24 41 8 32 8Z"
      fill="url(#avoSkin)"
    />
    <path
      d="M32 11.5C25 11.5 18.5 25 18.5 38.5C18.5 48 24.5 53.5 32 53.5C39.5 53.5 45.5 48 45.5 38.5C45.5 25 39 11.5 32 11.5Z"
      fill="url(#avoFlesh)"
    />
    <circle cx="32" cy="40" r="8.5" fill="url(#avoPit)" />
    <circle cx="29.5" cy="37.5" r="2.2" fill="white" fillOpacity="0.45" />
  </svg>
);

const FloatingBroccoli: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 64 64"
    className={`drop-shadow-[0_12px_18px_rgba(21,128,61,0.25)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="brocCrown" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#4ade80" />
        <stop offset="55%" stopColor="#16a34a" />
        <stop offset="100%" stopColor="#14532d" />
      </radialGradient>
    </defs>
    <path d="M27 34H37L39 54C39 55.5 36 57 32 57C28 57 25 55.5 25 54L27 34Z" fill="#86efac" />
    <circle cx="22" cy="27" r="11" fill="url(#brocCrown)" />
    <circle cx="42" cy="27" r="11" fill="url(#brocCrown)" />
    <circle cx="32" cy="20" r="13" fill="url(#brocCrown)" />
    <ellipse cx="28" cy="15" rx="4" ry="2.2" fill="white" fillOpacity="0.32" />
  </svg>
);

const FloatingApple: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 64 64"
    className={`drop-shadow-[0_12px_18px_rgba(234,88,12,0.25)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="appleGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#fb923c" />
        <stop offset="45%" stopColor="#ef4444" />
        <stop offset="100%" stopColor="#991b1b" />
      </radialGradient>
    </defs>
    <path
      d="M32 19C26 16 14 20 14 35C14 48 22 56 28 56C30.5 56 31.5 54.5 32 54.5C32.5 54.5 33.5 56 36 56C42 56 50 48 50 35C50 20 38 16 32 19Z"
      fill="url(#appleGrad)"
    />
    <ellipse cx="23" cy="28" rx="4.5" ry="7" transform="rotate(-18 23 28)" fill="white" fillOpacity="0.35" />
    <path d="M32 19C32 14 33 10 36 8" stroke="#78350f" strokeWidth="3" strokeLinecap="round" fill="none" />
    <path d="M33 14C37 9 43 9 46 13C41 16 36 16 33 14Z" fill="#22c55e" />
  </svg>
);

const FloatingCarrot: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 64 64"
    className={`drop-shadow-[0_12px_18px_rgba(249,115,22,0.26)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="carrotBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fdba74" />
        <stop offset="50%" stopColor="#f97316" />
        <stop offset="100%" stopColor="#c2410c" />
      </linearGradient>
    </defs>
    <path d="M40 16C44 9 50 9 52 12C48 16 44 18 40 16Z" fill="#22c55e" />
    <path d="M37 15C38 8 43 6 46 9C44 14 40 16 37 15Z" fill="#15803d" />
    <path
      d="M42 22C46 26 30 48 14 55C12 56 10 54 11 52C18 36 38 18 42 22Z"
      fill="url(#carrotBody)"
    />
    <path d="M29 31L33 34M23 38L26 40" stroke="#fed7aa" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const LoginScreen: React.FC = () => {
  const {
    loginWithGoogle,
    loginAsGuest,
    loginWithEmail,
    signupWithEmail,
    sendPasswordReset,
    loadingAction,
    authError,
    authNotice,
    clearFeedback,
  } = useAuth();

  const [emailExpanded, setEmailExpanded] = useState(false);
  const [emailMode, setEmailMode] = useState<EmailMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const isBusy = loadingAction !== null;

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (emailMode === 'login') {
      await loginWithEmail(email, password);
    } else if (emailMode === 'signup') {
      await signupWithEmail(name, email, password);
    } else {
      await sendPasswordReset(email);
    }
  };

  const switchMode = (mode: EmailMode) => {
    setEmailMode(mode);
    clearFeedback();
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#0d2818] via-[#133822] to-[#1a4a2b] text-[#14221b] flex items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
      {/* Ambient Cream, Fresh Green & Soft Orange Gradient Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 w-96 h-96 rounded-full bg-[#22c55e]/20 blur-3xl animate-orbit-drift"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-[#fb923c]/20 blur-3xl animate-orbit-drift"
        style={{ animationDelay: '2.2s' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[42rem] h-[42rem] rounded-full bg-[#faf9f5]/5 blur-3xl"
      />

      {/* Subtle Floating Food Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute top-[14%] left-[12%] w-2.5 h-2.5 rounded-full bg-[#fb923c]/60 animate-particle" />
        <span
          className="absolute top-[24%] right-[16%] w-2 h-2 rounded-full bg-[#bbf7d0]/70 animate-particle"
          style={{ animationDelay: '1.1s' }}
        />
        <span
          className="absolute bottom-[18%] left-[18%] w-3 h-3 rounded-full bg-[#86efac]/50 animate-particle"
          style={{ animationDelay: '2.1s' }}
        />
        <span
          className="absolute bottom-[22%] right-[11%] w-2.5 h-2.5 rounded-full bg-[#fdba74]/60 animate-particle"
          style={{ animationDelay: '0.7s' }}
        />
      </div>

      {/* Main Responsive Container */}
      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center animate-page-enter">
        {/* Left Showcase: Rotating Food Plate, AI Scanning Ring & Floating 3D Produce */}
        <section className="lg:col-span-6 flex flex-col items-center text-center lg:text-left lg:items-start text-[#faf9f5]">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-xs font-semibold tracking-wide text-[#bbf7d0] mb-4">
            <Sparkles className="w-3.5 h-3.5 text-[#fb923c]" />
            <span>SMART NUTRITION & FOOD INTELLIGENCE</span>
          </div>

          <img
            src="/assets/aistudio/smart_meal_logo_light.png"
            alt="SMART MEAL"
            className="h-16 sm:h-20 w-auto object-contain mb-3 drop-shadow-[0_4px_16px_rgba(0,0,0,0.35)]"
          />
          <h1 className="sr-only">SMART MEAL ANALYZER</h1>
          <p className="text-base sm:text-lg text-[#dcfce7]/90 font-medium">
            Discover What&apos;s On Your Plate.
          </p>

          {/* Animated Food Plate Stage */}
          <div className="relative mt-7 sm:mt-9 w-[260px] h-[260px] sm:w-[340px] sm:h-[340px] lg:w-[370px] lg:h-[370px] flex items-center justify-center self-center lg:self-start lg:ml-6 select-none">
            {/* Outer Glowing AI Scanning Halo */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#22c55e]/25 via-transparent to-[#fb923c]/25 blur-xl animate-ai-ring"
            />

            {/* Dashed Rotating AI Scanner Ring */}
            <div
              aria-hidden="true"
              className="absolute inset-2 rounded-full border-2 border-dashed border-[#86efac]/45 animate-spin-reverse-slow"
            />

            {/* Solid Accent Calibration Arc */}
            <div
              aria-hidden="true"
              className="absolute inset-5 rounded-full border border-[#fb923c]/40 animate-spin-slow"
            />

            {/* Ceramic Plate Frame */}
            <div className="relative w-[76%] h-[76%] rounded-full p-2.5 bg-gradient-to-b from-[#faf9f5] to-[#e7ece4] shadow-[0_24px_60px_rgba(0,0,0,0.45)] overflow-hidden">
              <div className="relative w-full h-full rounded-full overflow-hidden ring-2 ring-[#15803d]/20">
                <img
                  src={heroPlateImg}
                  alt="Balanced healthy meal plate rotating under Smart Meal AI nutrition ring"
                  className="w-full h-full object-cover animate-spin-slow"
                />
                {/* Moving AI Scan Beam Across Plate */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-[#4ade80]/40 to-transparent border-b-2 border-[#bbf7d0]/80 animate-plate-scan"
                />
              </div>
            </div>

            {/* Floating 3D Fruits & Vegetables */}
            <div className="absolute -top-3 left-4 sm:left-2 w-12 h-12 sm:w-14 sm:h-14 animate-float-a">
              <FloatingTomato className="w-full h-full" />
            </div>
            <div
              className="absolute top-6 -right-3 sm:-right-4 w-12 h-12 sm:w-15 sm:h-15 animate-float-b"
              style={{ animationDelay: '0.8s' }}
            >
              <FloatingAvocado className="w-full h-full" />
            </div>
            <div
              className="hidden sm:block absolute bottom-8 -left-5 w-14 h-14 animate-float-c"
              style={{ animationDelay: '1.2s' }}
            >
              <FloatingBroccoli className="w-full h-full" />
            </div>
            <div
              className="absolute -bottom-3 right-6 sm:right-4 w-11 h-11 sm:w-14 sm:h-14 animate-float-a"
              style={{ animationDelay: '1.7s' }}
            >
              <FloatingApple className="w-full h-full" />
            </div>
            <div
              className="hidden sm:block absolute bottom-1/2 -right-8 w-12 h-12 animate-float-b"
              style={{ animationDelay: '2.3s' }}
            >
              <FloatingCarrot className="w-full h-full" />
            </div>
          </div>

          <p className="hidden lg:block mt-5 max-w-md text-sm text-[#cde2d4] leading-relaxed">
            Sign in to save personalized meal logs, scan nutrition labels, inspect food appearance, and monitor daily calories on your dashboard.
          </p>
        </section>

        {/* Right Card: Glassmorphism Authentication Panel */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="rounded-3xl bg-[#faf9f5]/95 backdrop-blur-xl border border-white/60 shadow-[0_24px_70px_rgba(6,24,14,0.42)] p-6 sm:p-8 space-y-5">
            {/* Compact Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/smart_meal_logo_dark.png"
                  alt="SMART MEAL"
                  className="h-11 w-auto object-contain shrink-0"
                />
                <div>
                  <h2 className="font-display text-xl font-bold text-[#14221b] leading-tight">
                    Sign in to continue
                  </h2>
                  <p className="text-xs text-[#4a5d52]">
                    Choose Google, Guest access, or Email login
                  </p>
                </div>
              </div>
              <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-[#fff7ed] border border-[#fed7aa] text-[#c2410c] text-[11px] font-semibold shrink-0">
                Secure Auth
              </span>
            </div>

            {/* Feedback Alerts */}
            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl bg-[#fef2f2] border border-[#fecaca] p-3.5 text-xs sm:text-sm text-[#991b1b]"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#dc2626]" />
                <span>{authError}</span>
              </div>
            )}

            {authNotice && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-2xl bg-[#f0fdf4] border border-[#bbf7d0] p-3.5 text-xs sm:text-sm text-[#166534]"
              >
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#15803d]" />
                <span>{authNotice}</span>
              </div>
            )}

            {/* Option 1: Continue with Google */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={loginWithGoogle}
                disabled={isBusy}
                className="btn-spring w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-2xl bg-white border border-[#dce3db] hover:border-[#15803d]/50 hover:bg-[#f7faf7] shadow-sm text-[#14221b] font-semibold text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {loadingAction === 'google' ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-[#15803d]" />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span className="whitespace-nowrap">Continue with Google</span>
                  </>
                )}
              </button>

              {/* Option 2: Continue as Guest */}
              <button
                type="button"
                onClick={loginAsGuest}
                disabled={isBusy}
                className="btn-spring w-full flex items-center justify-between gap-3 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#15803d] to-[#166534] hover:from-[#166534] hover:to-[#14532d] text-white font-semibold text-sm sm:text-base shadow-[0_10px_24px_rgba(21,128,61,0.28)] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  {loadingAction === 'guest' ? (
                    <Loader2 className="w-5 h-5 animate-spin text-[#bbf7d0]" />
                  ) : (
                    <UserCheck className="w-5 h-5 text-[#bbf7d0]" />
                  )}
                  <span className="whitespace-nowrap">
                    {loadingAction === 'guest' ? 'Starting Guest Session...' : 'Continue as Guest'}
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-[#bbf7d0] shrink-0" />
              </button>
              <p className="text-[11px] text-[#55695e] text-center leading-snug">
                Guest sessions provide full access to food &amp; nutrition analysis while keeping your session separate from registered Google or email accounts.
              </p>
            </div>

            {/* Option 3: Email Login (Optional) */}
            <div className="pt-2 border-t border-[#e4e8e1]">
              <button
                type="button"
                onClick={() => {
                  setEmailExpanded((prev) => !prev);
                  clearFeedback();
                }}
                aria-expanded={emailExpanded}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#2d4035] hover:bg-[#edf3ec] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#f97316]" />
                  <span>Email Login (Optional)</span>
                </span>
                {emailExpanded ? (
                  <ChevronUp className="w-4 h-4 text-[#55695e]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#55695e]" />
                )}
              </button>

              {emailExpanded && (
                <div className="mt-3 space-y-3 animate-page-enter">
                  {/* Mode Switcher */}
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#eef2ec] text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                        emailMode === 'login'
                          ? 'bg-white text-[#14221b] shadow-sm'
                          : 'text-[#4a5d52] hover:text-[#14221b]'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                        emailMode === 'signup'
                          ? 'bg-white text-[#14221b] shadow-sm'
                          : 'text-[#4a5d52] hover:text-[#14221b]'
                      }`}
                    >
                      Sign Up
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                        emailMode === 'reset'
                          ? 'bg-white text-[#14221b] shadow-sm'
                          : 'text-[#4a5d52] hover:text-[#14221b]'
                      }`}
                    >
                      Reset
                    </button>
                  </div>

                  <form onSubmit={handleEmailSubmit} className="space-y-3">
                    {emailMode === 'signup' && (
                      <div>
                        <label
                          htmlFor="auth-name"
                          className="block text-xs font-semibold text-[#394b41] mb-1"
                        >
                          Full Name
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-[#697d72] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="auth-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                            autoComplete="name"
                            required
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#dce3db] text-sm text-[#14221b] placeholder:text-[#8a9a90] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="auth-email"
                        className="block text-xs font-semibold text-[#394b41] mb-1"
                      >
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#697d72] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="auth-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="student@example.com"
                          autoComplete="email"
                          required
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#dce3db] text-sm text-[#14221b] placeholder:text-[#8a9a90] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                        />
                      </div>
                    </div>

                    {emailMode !== 'reset' && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label
                            htmlFor="auth-password"
                            className="block text-xs font-semibold text-[#394b41]"
                          >
                            Password
                          </label>
                          {emailMode === 'login' && (
                            <button
                              type="button"
                              onClick={() => switchMode('reset')}
                              className="text-[11px] font-semibold text-[#c2410c] hover:underline cursor-pointer"
                            >
                              Forgot password?
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-[#697d72] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="auth-password"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={emailMode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                            autoComplete={emailMode === 'signup' ? 'new-password' : 'current-password'}
                            required
                            minLength={6}
                            className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-white border border-[#dce3db] text-sm text-[#14221b] placeholder:text-[#8a9a90] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5c7065] hover:text-[#14221b] cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isBusy}
                      className="btn-spring w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white text-sm font-semibold shadow-sm disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {(loadingAction === 'email' || loadingAction === 'reset') && (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      )}
                      <span>
                        {emailMode === 'login'
                          ? 'Sign In with Email'
                          : emailMode === 'signup'
                          ? 'Create Account'
                          : 'Send Reset Link'}
                      </span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
