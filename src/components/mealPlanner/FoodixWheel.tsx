import React, { useId } from 'react';

export type FoodixMode = 'idle' | 'hover' | 'listening' | 'analyzing' | 'responding';

interface FoodixWheelProps {
  mode?: FoodixMode;
  size?: number;
  variant?: 'floating' | 'avatar';
  className?: string;
}

const CX = 110;
const CY = 110;
const WHEEL_R = 64;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Number((cx + r * Math.cos(rad)).toFixed(2)),
    y: Number((cy + r * Math.sin(rad)).toFixed(2)),
  };
}

function wedgePath(startAngle: number, endAngle: number, r = WHEEL_R): string {
  const start = polarToCartesian(CX, CY, r, endAngle);
  const end = polarToCartesian(CX, CY, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${CX} ${CY} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

// 5 harmonious wedges matching the FOODIX AI reference wheel
const WEDGES = {
  fruits: wedgePath(0, 72),      // Top-right: coral / orange
  grains: wedgePath(72, 144),    // Bottom-right: golden yellow
  dairy: wedgePath(144, 216),    // Bottom: soft sky blue
  protein: wedgePath(216, 288),  // Bottom-left: rich berry-purple
  veggies: wedgePath(288, 360),  // Top-left: vibrant emerald / lime
};

const DIVIDER_ANGLES = [0, 72, 144, 216, 288];

export const FoodixWheel: React.FC<FoodixWheelProps> = ({
  mode = 'idle',
  size = 86,
  variant = 'floating',
  className = '',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const isFloating = variant === 'floating';
  const isHovered = mode === 'hover';
  const isListening = mode === 'listening';
  const isAnalyzing = mode === 'analyzing';
  const isResponding = mode === 'responding';

  const glowIntensity = isAnalyzing
    ? 'opacity-100 scale-110'
    : isHovered
    ? 'opacity-95 scale-105'
    : isListening
    ? 'opacity-90 scale-105'
    : isResponding
    ? 'opacity-80 scale-102'
    : 'opacity-70 scale-100';

  const wheelMotionClass = isAnalyzing
    ? 'foodix-wheel-analyzing'
    : isListening
    ? 'foodix-wheel-listening'
    : isHovered
    ? 'foodix-wheel-hover'
    : isResponding
    ? 'foodix-wheel-responding'
    : 'foodix-wheel-idle';

  return (
    <div
      className={`foodix-stage relative inline-flex items-center justify-center aspect-square select-none pointer-events-none ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Ambient emerald halo behind the wheel */}
      <span
        className={`absolute inset-[-18%] rounded-full transition-[opacity,transform] duration-500 ease-out ${glowIntensity} ${
          isFloating ? 'foodix-ambient-breathe' : ''
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(16,185,129,0.52) 0%, rgba(52,211,153,0.22) 42%, rgba(16,185,129,0) 72%)',
        }}
      />

      {/* Listening pulse ripple rings */}
      {(isListening || isAnalyzing) && (
        <>
          <span
            className={`absolute inset-[4%] rounded-full border-2 ${
              isAnalyzing ? 'border-emerald-300/75 foodix-pulse-fast' : 'border-emerald-400/75 foodix-listen-ring'
            }`}
          />
          <span
            className={`absolute inset-[-4%] rounded-full border ${
              isAnalyzing ? 'border-teal-200/60 foodix-pulse-fast-delay' : 'border-emerald-300/55 foodix-listen-ring-delay'
            }`}
          />
        </>
      )}

      {/* Main 3D perspective container */}
      <div
        className={`relative w-full h-full flex items-center justify-center ${
          isFloating ? 'foodix-float-3d' : ''
        } ${wheelMotionClass}`}
      >
        <svg
          viewBox="0 0 220 220"
          className="w-full h-full overflow-visible drop-shadow-[0_10px_22px_rgba(4,120,87,0.42)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Wedge gradients */}
            <radialGradient id={`${uid}-g-veg`} cx="36%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#a3e635" />
              <stop offset="55%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#15803d" />
            </radialGradient>
            <radialGradient id={`${uid}-g-fruit`} cx="68%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#fdba74" />
              <stop offset="52%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#ea580c" />
            </radialGradient>
            <radialGradient id={`${uid}-g-grain`} cx="70%" cy="62%" r="75%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#d97706" />
            </radialGradient>
            <radialGradient id={`${uid}-g-dairy`} cx="50%" cy="76%" r="72%">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </radialGradient>
            <radialGradient id={`${uid}-g-protein`} cx="28%" cy="62%" r="75%">
              <stop offset="0%" stopColor="#f0abfc" />
              <stop offset="52%" stopColor="#c026d3" />
              <stop offset="100%" stopColor="#6b21a8" />
            </radialGradient>

            {/* Outer glowing rim gradient */}
            <linearGradient id={`${uid}-rim`} x1="20" y1="20" x2="200" y2="200" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#d1fae5" />
              <stop offset="40%" stopColor="#34d399" />
              <stop offset="75%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#a7f3d0" />
            </linearGradient>

            {/* Center hub gradient */}
            <radialGradient id={`${uid}-hub`} cx="45%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="65%" stopColor="#047857" />
              <stop offset="100%" stopColor="#022c22" />
            </radialGradient>

            {/* Orbital beam gradient */}
            <linearGradient id={`${uid}-orbit-a`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.1" />
              <stop offset="45%" stopColor="#a7f3d0" stopOpacity="0.95" />
              <stop offset="75%" stopColor="#10b981" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id={`${uid}-orbit-b`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.08" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="80%" stopColor="#10b981" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.05" />
            </linearGradient>

            {/* Gloss highlight */}
            <linearGradient id={`${uid}-gloss`} x1="60" y1="45" x2="155" y2="160" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
              <stop offset="48%" stopColor="#ffffff" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#022c22" stopOpacity="0.16" />
            </linearGradient>

            {/* Individual wedge clips */}
            <clipPath id={`${uid}-c-veg`}><path d={WEDGES.veggies} /></clipPath>
            <clipPath id={`${uid}-c-fruit`}><path d={WEDGES.fruits} /></clipPath>
            <clipPath id={`${uid}-c-grain`}><path d={WEDGES.grains} /></clipPath>
            <clipPath id={`${uid}-c-dairy`}><path d={WEDGES.dairy} /></clipPath>
            <clipPath id={`${uid}-c-protein`}><path d={WEDGES.protein} /></clipPath>
            <clipPath id={`${uid}-c-wheel`}><circle cx={CX} cy={CY} r={WHEEL_R} /></clipPath>

            <filter id={`${uid}-soft-glow`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Back orbital ring (floating variant only) */}
          {isFloating && (
            <g className={isAnalyzing ? 'foodix-orbit-fast-a' : 'foodix-orbit-a'} style={{ transformOrigin: `${CX}px ${CY}px` }}>
              <ellipse
                cx={CX}
                cy={CY}
                rx="96"
                ry="34"
                transform={`rotate(-26 ${CX} ${CY})`}
                stroke={`url(#${uid}-orbit-a)`}
                strokeWidth={isHovered || isAnalyzing ? '2.8' : '2'}
                fill="none"
                filter={`url(#${uid}-soft-glow)`}
              />
              <circle cx="24" cy="147" r="3.4" fill="#d1fae5" filter={`url(#${uid}-soft-glow)`} />
              <circle cx="195" cy="72" r="2.6" fill="#34d399" />
            </g>
          )}

          {/* Subtle dark rim pedestal for depth */}
          <circle cx={CX} cy={CY + 3} r={WHEEL_R + 6} fill="rgba(2, 44, 34, 0.42)" />

          {/* Main glowing circular nutrition plate */}
          <g className={isAnalyzing ? 'foodix-plate-spin-fast' : 'foodix-plate-drift'} style={{ transformOrigin: `${CX}px ${CY}px` }}>
            {/* Outer luminous bevel ring */}
            <circle
              cx={CX}
              cy={CY}
              r={WHEEL_R + 4.5}
              fill="#03261c"
              stroke={`url(#${uid}-rim)`}
              strokeWidth="4"
            />
            <circle cx={CX} cy={CY} r={WHEEL_R + 1} fill="#ecfdf5" />

            {/* 5 colorful wedges */}
            <g clipPath={`url(#${uid}-c-wheel)`}>
              {/* 1. Vegetables (Top-left: Emerald/Lime) */}
              <path d={WEDGES.veggies} fill={`url(#${uid}-g-veg)`} />
              <g clipPath={`url(#${uid}-c-veg)`}>
                {/* Spinach leaves */}
                <ellipse cx="72" cy="80" rx="9" ry="13" transform="rotate(-38 72 80)" fill="#15803d" />
                <ellipse cx="95" cy="68" rx="7" ry="11" transform="rotate(24 95 68)" fill="#16a34a" />
                {/* Broccoli crown & stem */}
                <rect x="82" y="79" width="7" height="12" rx="3" transform="rotate(-20 85 85)" fill="#bef264" />
                <circle cx="77" cy="74" r="7.5" fill="#166534" />
                <circle cx="86" cy="70" r="8" fill="#15803d" />
                <circle cx="92" cy="77" r="6.5" fill="#16a34a" />
                <circle cx="83" cy="72" r="4" fill="#4ade80" opacity="0.6" />
                {/* Cherry tomatoes */}
                <circle cx="78" cy="96" r="7.2" fill="#ef4444" />
                <circle cx="76" cy="93.5" r="2.2" fill="#fca5a5" opacity="0.85" />
                <path d="M77 89l1-2.5 2 2.5" stroke="#166534" strokeWidth="1.4" strokeLinecap="round" />
                <circle cx="90" cy="97" r="6.2" fill="#dc2626" />
                <circle cx="88.5" cy="95" r="1.8" fill="#fca5a5" opacity="0.8" />
              </g>

              {/* 2. Fruits (Top-right: Coral/Orange) */}
              <path d={WEDGES.fruits} fill={`url(#${uid}-g-fruit)`} />
              <g clipPath={`url(#${uid}-c-fruit)`}>
                {/* Glossy red apple */}
                <circle cx="129" cy="71" r="10.5" fill="#dc2626" />
                <circle cx="126" cy="67.5" r="3" fill="#fecaca" opacity="0.7" />
                <path d="M129 61c0-3 2-5 4-5.5" stroke="#451a03" strokeWidth="1.8" strokeLinecap="round" />
                <ellipse cx="134" cy="59.5" rx="4.5" ry="2.2" transform="rotate(-24 134 59.5)" fill="#22c55e" />
                {/* Orange citrus slice */}
                <path d="M132 95 A15 15 0 0 1 159 91 L145 96 Z" fill="#fef3c7" stroke="#f97316" strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M135 94 L156 91" stroke="#fb923c" strokeWidth="1.1" />
                <path d="M145 95 L140 83" stroke="#fb923c" strokeWidth="1.1" />
                <path d="M146 95 L150 82" stroke="#fb923c" strokeWidth="1.1" />
                {/* Blueberries */}
                <circle cx="126" cy="88" r="4.6" fill="#312e81" />
                <circle cx="135" cy="83" r="4.2" fill="#3730a3" />
                <circle cx="143" cy="77" r="4.4" fill="#1e1b4b" />
                <circle cx="124.5" cy="86.5" r="1.3" fill="#93c5fd" opacity="0.8" />
                <circle cx="133.5" cy="81.5" r="1.1" fill="#93c5fd" opacity="0.8" />
              </g>

              {/* 3. Grains (Bottom-right: Golden Yellow) */}
              <path d={WEDGES.grains} fill={`url(#${uid}-g-grain)`} />
              <g clipPath={`url(#${uid}-c-grain)`}>
                {/* Golden wheat stalk */}
                <path d="M148 145 Q155 124 159 102" stroke="#b45309" strokeWidth="2" strokeLinecap="round" fill="none" />
                {[0, 1, 2, 3].map((i) => (
                  <g key={i}>
                    <ellipse cx={150 + i * 2.5} cy={132 - i * 7} rx="3" ry="5.2" transform={`rotate(-32 ${150 + i * 2.5} ${132 - i * 7})`} fill="#f59e0b" stroke="#fef3c7" strokeWidth="0.6" />
                    <ellipse cx={158 + i * 1.6} cy={130 - i * 7} rx="3" ry="5.2" transform={`rotate(26 ${158 + i * 1.6} ${130 - i * 7})`} fill="#d97706" stroke="#fef08a" strokeWidth="0.6" />
                  </g>
                ))}
                {/* Ceramic oat bowl */}
                <path d="M126 119 A14 11 0 0 0 152 119 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.4" />
                <ellipse cx="139" cy="118.5" rx="13" ry="4.5" fill="#d97706" />
                <ellipse cx="139" cy="118" rx="11" ry="3.2" fill="#fde68a" />
                <circle cx="134" cy="118" r="1.4" fill="#92400e" opacity="0.65" />
                <circle cx="140" cy="117" r="1.4" fill="#92400e" opacity="0.65" />
                <circle cx="145" cy="118.5" r="1.3" fill="#92400e" opacity="0.65" />
              </g>

              {/* 4. Dairy (Bottom: Soft Sky Blue) */}
              <path d={WEDGES.dairy} fill={`url(#${uid}-g-dairy)`} />
              <g clipPath={`url(#${uid}-c-dairy)`}>
                {/* Glass of milk */}
                <path d="M90 132 L106 132 L104 159 L92 159 Z" fill="#e0f2fe" stroke="#ffffff" strokeWidth="1.2" opacity="0.9" />
                <path d="M91.5 139 L104.5 139 L103.5 158 L92.5 158 Z" fill="#ffffff" />
                <ellipse cx="98" cy="139" rx="6.5" ry="1.8" fill="#f0f9ff" />
                <ellipse cx="98" cy="132" rx="8" ry="2" fill="none" stroke="#bae6fd" strokeWidth="1.3" />
                {/* Swiss cheese wedge */}
                <path d="M108 157 L131 151 L126 136 L108 144 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" strokeLinejoin="round" />
                <path d="M108 144 L126 136 L131 151 L108 157 Z" fill="#fde047" opacity="0.65" />
                <circle cx="115" cy="150" r="2.6" fill="#ca8a04" opacity="0.65" />
                <circle cx="123" cy="147" r="2" fill="#ca8a04" opacity="0.6" />
                <circle cx="119" cy="141.5" r="1.4" fill="#ca8a04" opacity="0.55" />
              </g>

              {/* 5. Protein (Bottom-left: Berry/Violet) */}
              <path d={WEDGES.protein} fill={`url(#${uid}-g-protein)`} />
              <g clipPath={`url(#${uid}-c-protein)`}>
                {/* Salmon steak fillet */}
                <path
                  d="M57 115 C57 104 75 103 83 112 C87 117 82 126 71 126 C62 126 57 121 57 115 Z"
                  fill="#fb7185"
                  stroke="#fecdd3"
                  strokeWidth="1.8"
                />
                <path d="M62 110 C67 114 68 120 67 124" stroke="#ffe4e6" strokeWidth="1.4" strokeLinecap="round" fill="none" />
                <path d="M70 108 C75 113 76 119 75 124" stroke="#ffe4e6" strokeWidth="1.4" strokeLinecap="round" fill="none" />
                <path d="M77 110 C80 114 80 119 79 122" stroke="#ffe4e6" strokeWidth="1.2" strokeLinecap="round" fill="none" />
                {/* Boiled egg halves */}
                <ellipse cx="75" cy="136" rx="8.5" ry="7" transform="rotate(-18 75 136)" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
                <circle cx="75" cy="136" r="4" fill="#fbbf24" />
                <circle cx="73.8" cy="134.8" r="1.2" fill="#fef3c7" opacity="0.85" />
                <ellipse cx="86" cy="128" rx="7.2" ry="6" transform="rotate(14 86 128)" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.9" />
                <circle cx="86" cy="128" r="3.4" fill="#f59e0b" />
              </g>

              {/* White glossy wedge dividers */}
              {DIVIDER_ANGLES.map((angle) => {
                const pt = polarToCartesian(CX, CY, WHEEL_R + 1, angle);
                return (
                  <line
                    key={angle}
                    x1={CX}
                    y1={CY}
                    x2={pt.x}
                    y2={pt.y}
                    stroke="#ecfdf5"
                    strokeWidth="2.8"
                    strokeOpacity="0.92"
                  />
                );
              })}

              {/* Soft dome glass sheen */}
              <circle cx={CX} cy={CY} r={WHEEL_R} fill={`url(#${uid}-gloss)`} />
            </g>

            {/* Inner crisp ring */}
            <circle
              cx={CX}
              cy={CY}
              r={WHEEL_R}
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.4"
            />
          </g>

          {/* Analyzing scanning arc ring */}
          {isAnalyzing && (
            <g className="foodix-scan-arc" style={{ transformOrigin: `${CX}px ${CY}px` }}>
              <circle
                cx={CX}
                cy={CY}
                r={WHEEL_R + 10}
                stroke="#6ee7b7"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="96 360"
                fill="none"
                filter={`url(#${uid}-soft-glow)`}
              />
              <circle
                cx={CX}
                cy={CY}
                r={WHEEL_R + 10}
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="34 420"
                strokeDashoffset="-18"
                fill="none"
              />
            </g>
          )}

          {/* Front 3D orbital ring (floating variant only) */}
          {isFloating && (
            <g className={isAnalyzing ? 'foodix-orbit-fast-b' : 'foodix-orbit-b'} style={{ transformOrigin: `${CX}px ${CY}px` }}>
              <ellipse
                cx={CX}
                cy={CY}
                rx="98"
                ry="30"
                transform={`rotate(24 ${CX} ${CY})`}
                stroke={`url(#${uid}-orbit-b)`}
                strokeWidth={isHovered || isAnalyzing ? '2.6' : '1.9'}
                strokeDasharray={isListening ? '16 10' : undefined}
                fill="none"
                filter={`url(#${uid}-soft-glow)`}
              />
              <circle cx="192" cy="144" r="3.6" fill="#ecfdf5" filter={`url(#${uid}-soft-glow)`} />
              <circle cx="30" cy="70" r="2.6" fill="#6ee7b7" />
            </g>
          )}

          {/* Floating mini food accents & glowing particles (floating variant only) */}
          {isFloating && (
            <g>
              {/* Tiny floating emerald leaf (top-right) */}
              <g className={isAnalyzing ? 'foodix-particle-fast-1' : 'foodix-particle-1'} transform="translate(172, 24)">
                <path
                  d="M0 12 C0 3 8 -1 15 0 C15 8 10 15 0 12 Z"
                  fill="#4ade80"
                  stroke="#ecfdf5"
                  strokeWidth="0.9"
                />
                <path d="M2 11 L12 2" stroke="#166534" strokeWidth="1" strokeLinecap="round" />
              </g>

              {/* Tiny floating cherry tomato (top-left) */}
              <g className={isAnalyzing ? 'foodix-particle-fast-2' : 'foodix-particle-2'} transform="translate(22, 34)">
                <circle cx="7" cy="8" r="6.2" fill="#ef4444" stroke="#fee2e2" strokeWidth="0.8" />
                <circle cx="5" cy="5.8" r="1.8" fill="#fca5a5" opacity="0.85" />
                <path d="M5.5 2.5 L7 0.5 L8.5 2.5" stroke="#15803d" strokeWidth="1.2" strokeLinecap="round" />
              </g>

              {/* Tiny floating blueberry (bottom-left) */}
              <g className={isAnalyzing ? 'foodix-particle-fast-3' : 'foodix-particle-3'} transform="translate(16, 166)">
                <circle cx="6" cy="6" r="5" fill="#4f46e5" stroke="#c7d2fe" strokeWidth="0.8" />
                <circle cx="4.5" cy="4.3" r="1.5" fill="#93c5fd" opacity="0.85" />
              </g>

              {/* Ambient luminous emerald particles */}
              <circle cx="46" cy="20" r="2.2" fill="#a7f3d0" className={isAnalyzing ? 'foodix-particle-fast-2' : 'foodix-particle-2'} />
              <circle cx="192" cy="176" r="2.5" fill="#34d399" className={isAnalyzing ? 'foodix-particle-fast-1' : 'foodix-particle-1'} />
              <circle cx="198" cy="108" r="1.8" fill="#ecfdf5" className={isAnalyzing ? 'foodix-particle-fast-3' : 'foodix-particle-3'} />
              <circle cx="14" cy="104" r="2" fill="#6ee7b7" className={isAnalyzing ? 'foodix-particle-fast-1' : 'foodix-particle-1'} />
            </g>
          )}

          {/* Central glowing emerald leaf emblem */}
          <g filter={`url(#${uid}-soft-glow)`}>
            <circle cx={CX} cy={CY} r="20.5" fill="#ecfdf5" />
            <circle cx={CX} cy={CY} r="17.8" fill={`url(#${uid}-hub)`} stroke="#6ee7b7" strokeWidth="1.6" />
            {/* Stylized clean white leaf */}
            <path
              d="M101 118 C100 106 108 100 120 100 C120 112 114 120 103 119.5 Z"
              fill="#ecfdf5"
            />
            <path
              d="M102.5 118.5 Q109 111 117 103"
              stroke="#059669"
              strokeWidth="1.9"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};
