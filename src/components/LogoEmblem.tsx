import React from 'react';

export const LogoEmblem: React.FC = () => {
  return (
    <div className="brand-header">
      <div className="emblem-ring" aria-hidden="true">
        <div className="emblem-inner">
          <svg
            viewBox="0 0 88 88"
            className="emblem-svg"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="mugBarGrad" x1="0" y1="28" x2="0" y2="74" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
            </defs>

            {/* Mug Handle (O Point rounded mug style) */}
            <path
              d="M58 40H65C69.4183 40 73 43.5817 73 48V56C73 60.4183 69.4183 64 65 64H58"
              stroke="#FFFFFF"
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* Mug Outer Frame */}
            <rect
              x="21"
              y="33"
              width="37"
              height="40"
              rx="8"
              fill="#0D2615"
              stroke="#FFFFFF"
              strokeWidth="4"
            />

            {/* 3 Golden Vertical Beer Stripes (shared iconic element of O Point & P2 Bar) */}
            <rect x="26.5" y="38.5" width="6.5" height="29" rx="2.5" fill="url(#mugBarGrad)" />
            <rect x="36.25" y="38.5" width="6.5" height="29" rx="2.5" fill="url(#mugBarGrad)" />
            <rect x="46" y="38.5" width="6.5" height="29" rx="2.5" fill="url(#mugBarGrad)" />

            {/* Puffy White Foam Cloud (P2 + O Point foam crown) */}
            <path
              d="M19 34.5C15 33.8 14.2 26.8 19.5 25C21 19.2 29 17.5 33.2 21.8C37.2 16 47.5 16.5 50.8 22.4C56.5 21.6 61.5 26.8 58.8 32.5C57.8 34.3 55.4 35.5 52 35.5H21C20.2 35.5 19.5 35 19 34.5Z"
              fill="#FFFFFF"
            />
          </svg>
        </div>
      </div>

      <div className="brand-titles">
        <div className="brand-name-row">
          <span className="brand-point">o Point</span>
          <span className="brand-amp">&amp;</span>
          <span className="brand-p2">P2</span>
          <span className="brand-bar-tag">BAR</span>
        </div>
        {/* O Point signature thin golden divider line with center dot */}
        <div className="brand-divider" aria-hidden="true">
          <span className="divider-line left" />
          <span className="divider-dot" />
          <span className="divider-line right" />
        </div>
        <p className="brand-subtitle">Calculadora de Cervejas da Mesa</p>
      </div>
    </div>
  );
};

