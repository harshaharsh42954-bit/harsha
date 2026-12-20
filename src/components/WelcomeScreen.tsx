import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, LogOut, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface WelcomeScreenProps {
  onStartAnalyzing: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStartAnalyzing }) => {
  const { user, logout, loadingAction } = useAuth();
  const [imgFailed, setImgFailed] = useState(false);

  if (!user) return null;

  const initials = (user.displayName || 'S')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const accountLabel =
    user.provider === 'google'
      ? 'Google Account'
      : user.isGuest
      ? 'Guest Session'
      : 'Email Account';

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#0d2818] via-[#153f25] to-[#1a4a2b] flex items-center justify-center px-4 py-10">
      {/* Soft Glow Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-[#22c55e]/20 blur-3xl animate-orbit-drift"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-[#fb923c]/20 blur-3xl animate-orbit-drift"
        style={{ animationDelay: '1.6s' }}
      />

      <div className="relative z-10 max-w-lg w-full rounded-3xl bg-[#faf9f5]/95 backdrop-blur-xl border border-white/60 shadow-[0_28px_80px_rgba(6,24,14,0.48)] p-7 sm:p-10 text-center space-y-6 animate-welcome-pop">
        {/* Profile Avatar with Animated AI Ring */}
        <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-dashed border-[#15803d]/50 animate-spin-slow"
          />
          <div
            aria-hidden="true"
            className="absolute -inset-1 rounded-full bg-gradient-to-tr from-[#22c55e]/25 to-[#fb923c]/25 blur-md animate-ai-ring"
          />
          {user.photoURL && !imgFailed ? (
            <img
              src={user.photoURL}
              alt={user.displayName}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="relative w-20 h-20 rounded-full object-cover border-2 border-white shadow-md"
            />
          ) : (
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-[#15803d] to-[#0d2818] text-white flex items-center justify-center font-display text-2xl font-bold border-2 border-white shadow-md">
              {user.isGuest ? <UserCheck className="w-9 h-9 text-[#bbf7d0]" /> : initials}
            </div>
          )}
          <span
            aria-hidden="true"
            className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-[#15803d] text-white flex items-center justify-center border-2 border-white shadow"
          >
            <CheckCircle2 className="w-4 h-4" />
          </span>
        </div>

        {/* Account Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold border bg-white/80 border-[#dce3db] text-[#294032]">
          {user.isGuest ? (
            <>
              <UserCheck className="w-3.5 h-3.5 text-[#f97316]" />
              <span>{accountLabel} &bull; Temporary Access</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-3.5 h-3.5 text-[#15803d]" />
              <span>
                {accountLabel}
                {user.email ? ` (${user.email})` : ''}
              </span>
            </>
          )}
        </div>

        {/* Welcome Message */}
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#15803d] flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#f97316]" />
            <span>Hello, {user.displayName}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#14221b]">
            Welcome to Smart Meal Analyzer!
          </h1>
          <p className="text-sm sm:text-base font-medium text-[#4a5d52]">
            Your food. Your health. Your insights.
          </p>
        </div>

        {/* Primary CTA */}
        <div className="space-y-3 pt-2">
          <button
            type="button"
            onClick={onStartAnalyzing}
            className="btn-spring w-full flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-gradient-to-r from-[#15803d] to-[#166534] hover:from-[#166534] hover:to-[#14532d] text-white font-semibold text-base shadow-[0_12px_28px_rgba(21,128,61,0.3)] cursor-pointer"
          >
            <span>Start Analyzing Food</span>
            <ArrowRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={logout}
            disabled={loadingAction === 'logout'}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#55695e] hover:text-[#14221b] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch account or sign out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
