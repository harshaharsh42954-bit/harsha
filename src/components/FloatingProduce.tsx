import React, { useId } from 'react';

interface ProduceProps {
  className?: string;
}

export const FloatingTomato: React.FC<ProduceProps> = ({ className = '' }) => {
  const id = useId();
  const gradId = `tomato-${id}`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`drop-shadow-[0_12px_18px_rgba(220,38,38,0.28)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ff8a65" />
          <stop offset="45%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill={`url(#${gradId})`} />
      <ellipse
        cx="24"
        cy="28"
        rx="6"
        ry="3.5"
        transform="rotate(-24 24 28)"
        fill="white"
        fillOpacity="0.45"
      />
      <path
        d="M32 18C28 12 22 14 20 18C25 18 28 19 32 21C36 19 39 18 44 18C42 14 36 12 32 18Z"
        fill="#15803d"
      />
      <path d="M32 10V20" stroke="#166534" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
};

export const FloatingAvocado: React.FC<ProduceProps> = ({ className = '' }) => {
  const id = useId();
  const skinId = `avo-skin-${id}`;
  const fleshId = `avo-flesh-${id}`;
  const pitId = `avo-pit-${id}`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`drop-shadow-[0_12px_18px_rgba(21,128,61,0.26)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={skinId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#166534" />
          <stop offset="100%" stopColor="#0d2818" />
        </linearGradient>
        <radialGradient id={fleshId} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ecfccb" />
          <stop offset="65%" stopColor="#bef264" />
          <stop offset="100%" stopColor="#65a30d" />
        </radialGradient>
        <radialGradient id={pitId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="60%" stopColor="#92400e" />
          <stop offset="100%" stopColor="#451a03" />
        </radialGradient>
      </defs>
      <path
        d="M32 8C23 8 15 24 15 39C15 50 22.5 57 32 57C41.5 57 49 50 49 39C49 24 41 8 32 8Z"
        fill={`url(#${skinId})`}
      />
      <path
        d="M32 11.5C25 11.5 18.5 25 18.5 38.5C18.5 48 24.5 53.5 32 53.5C39.5 53.5 45.5 48 45.5 38.5C45.5 25 39 11.5 32 11.5Z"
        fill={`url(#${fleshId})`}
      />
      <circle cx="32" cy="40" r="8.5" fill={`url(#${pitId})`} />
      <circle cx="29.5" cy="37.5" r="2.2" fill="white" fillOpacity="0.45" />
    </svg>
  );
};

export const FloatingBroccoli: React.FC<ProduceProps> = ({ className = '' }) => {
  const id = useId();
  const crownId = `broc-${id}`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`drop-shadow-[0_12px_18px_rgba(21,128,61,0.25)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={crownId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="55%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#14532d" />
        </radialGradient>
      </defs>
      <path d="M27 34H37L39 54C39 55.5 36 57 32 57C28 57 25 55.5 25 54L27 34Z" fill="#86efac" />
      <circle cx="22" cy="27" r="11" fill={`url(#${crownId})`} />
      <circle cx="42" cy="27" r="11" fill={`url(#${crownId})`} />
      <circle cx="32" cy="20" r="13" fill={`url(#${crownId})`} />
      <ellipse cx="28" cy="15" rx="4" ry="2.2" fill="white" fillOpacity="0.32" />
    </svg>
  );
};

export const FloatingApple: React.FC<ProduceProps> = ({ className = '' }) => {
  const id = useId();
  const gradId = `apple-${id}`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`drop-shadow-[0_12px_18px_rgba(234,88,12,0.25)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="45%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </radialGradient>
      </defs>
      <path
        d="M32 19C26 16 14 20 14 35C14 48 22 56 28 56C30.5 56 31.5 54.5 32 54.5C32.5 54.5 33.5 56 36 56C42 56 50 48 50 35C50 20 38 16 32 19Z"
        fill={`url(#${gradId})`}
      />
      <ellipse
        cx="23"
        cy="28"
        rx="4.5"
        ry="7"
        transform="rotate(-18 23 28)"
        fill="white"
        fillOpacity="0.35"
      />
      <path d="M32 19C32 14 33 10 36 8" stroke="#78350f" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M33 14C37 9 43 9 46 13C41 16 36 16 33 14Z" fill="#22c55e" />
    </svg>
  );
};

export const FloatingCarrot: React.FC<ProduceProps> = ({ className = '' }) => {
  const id = useId();
  const bodyId = `carrot-${id}`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`drop-shadow-[0_12px_18px_rgba(249,115,22,0.26)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bodyId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fdba74" />
          <stop offset="50%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
      </defs>
      <path d="M40 16C44 9 50 9 52 12C48 16 44 18 40 16Z" fill="#22c55e" />
      <path d="M37 15C38 8 43 6 46 9C44 14 40 16 37 15Z" fill="#15803d" />
      <path
        d="M42 22C46 26 30 48 14 55C12 56 10 54 11 52C18 36 38 18 42 22Z"
        fill={`url(#${bodyId})`}
      />
      <path d="M29 31L33 34M23 38L26 40" stroke="#fed7aa" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const FloatingLemon: React.FC<ProduceProps> = ({ className = '' }) => {
  const id = useId();
  const gradId = `lemon-${id}`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`drop-shadow-[0_12px_18px_rgba(250,204,21,0.24)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </radialGradient>
      </defs>
      <ellipse
        cx="32"
        cy="34"
        rx="21"
        ry="15"
        transform="rotate(-22 32 34)"
        fill={`url(#${gradId})`}
      />
      <ellipse
        cx="26"
        cy="27"
        rx="6"
        ry="2.5"
        transform="rotate(-22 26 27)"
        fill="white"
        fillOpacity="0.45"
      />
      <path d="M44 19C49 14 55 15 56 19C51 22 47 22 44 19Z" fill="#22c55e" />
    </svg>
  );
};

/** Ambient non-blocking floating fruits, vegetables, glow orbs & particles */
export const FloatingProduceBackdrop: React.FC = () => (
  <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
    {/* Soft Ambient Glow Orbs */}
    <div className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-[#10b981]/12 blur-3xl animate-orbit-drift" />
    <div
      className="absolute -bottom-32 -right-24 w-[26rem] h-[26rem] rounded-full bg-[#fb923c]/10 blur-3xl animate-orbit-drift"
      style={{ animationDelay: '-3.5s' }}
    />
    <div
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[32rem] h-[32rem] rounded-full bg-[#34d399]/5 blur-3xl animate-ai-ring"
    />

    {/* Subtle Drifting Particles */}
    <span className="absolute top-[18%] left-[12%] w-2 h-2 rounded-full bg-[#fb923c]/45 animate-particle" />
    <span
      className="absolute top-[28%] right-[14%] w-2 h-2 rounded-full bg-[#6ee7b7]/50 animate-particle"
      style={{ animationDelay: '-1.4s' }}
    />
    <span
      className="absolute bottom-[22%] left-[16%] w-2.5 h-2.5 rounded-full bg-[#34d399]/40 animate-particle"
      style={{ animationDelay: '-2.6s' }}
    />
    <span
      className="absolute bottom-[28%] right-[10%] w-2 h-2 rounded-full bg-[#fde047]/45 animate-particle"
      style={{ animationDelay: '-0.8s' }}
    />

    {/* Floating Vegetables & Fruits Positioned Along Edges */}
    <FloatingAvocado className="absolute top-20 right-[3%] sm:right-[5%] w-12 h-12 sm:w-16 sm:h-16 opacity-65 sm:opacity-75 animate-float-a" />
    <FloatingTomato className="hidden md:block absolute top-[38%] left-[1.5%] w-12 h-12 lg:w-14 lg:h-14 opacity-60 animate-float-b" />
    <FloatingBroccoli className="absolute bottom-24 left-[2%] sm:left-[4%] w-11 h-11 sm:w-14 sm:h-14 opacity-55 sm:opacity-70 animate-float-c" />
    <FloatingApple className="hidden sm:block absolute bottom-20 right-[4%] w-12 h-12 lg:w-14 lg:h-14 opacity-65 animate-float-a" />
    <FloatingCarrot className="hidden lg:block absolute top-[22%] left-[2%] w-14 h-14 opacity-65 animate-float-c" />
    <FloatingLemon className="hidden lg:block absolute top-[58%] right-[2%] w-12 h-12 opacity-60 animate-float-b" />
  </div>
);
