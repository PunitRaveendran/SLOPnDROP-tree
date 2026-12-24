import React from 'react';

/**
 * Custom-designed "SLOP & DROP" event wordmark lockup
 * Sculptural festive gold display lettering, ornamental crimson-gold ampersand,
 * kinetic "dropped" rhythm, and subtle molten-gold sparkle accents.
 */
export default function SlopDropWordmark({ size = 'hero', className = '' }) {
  const isHero = size === 'hero';
  return (
    <div
      className={`slop-drop-wordmark ${isHero ? 'slop-drop-wordmark--hero' : 'slop-drop-wordmark--hud'} ${className}`}
      aria-label="SLOP & DROP"
    >
      <svg
        viewBox="0 0 760 190"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          width: isHero ? 'min(680px, 90vw)' : '136px',
          height: 'auto',
          display: 'block',
          overflow: 'visible',
        }}
      >
        <defs>
          <linearGradient id={`sd-gold-${size}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF7DC" />
            <stop offset="32%" stopColor="#F2CE7A" />
            <stop offset="68%" stopColor="#C9923A" />
            <stop offset="100%" stopColor="#8E5D1A" />
          </linearGradient>
          <linearGradient id={`sd-crimson-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E64A5B" />
            <stop offset="55%" stopColor="#A61C2C" />
            <stop offset="100%" stopColor="#6E101B" />
          </linearGradient>
          <filter id={`sd-shadow-${size}`} x="-12%" y="-18%" width="124%" height="145%">
            <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#000000" floodOpacity="0.65" />
            <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#E4B254" floodOpacity="0.24" />
          </filter>
        </defs>

        <g filter={`url(#sd-shadow-${size})`}>
          {/* "SLOP" — slightly elevated left anchor with sculpted gold fill + warm rim stroke */}
          <text
            x="24"
            y="112"
            fontFamily="'Bricolage Grotesque', 'Inter', sans-serif"
            fontWeight="800"
            fontSize="106"
            letterSpacing="-2"
            fill={`url(#sd-gold-${size})`}
            stroke="#FFF4CF"
            strokeWidth="1.2"
            strokeOpacity="0.45"
          >
            SLOP
          </text>

          {/* Subtle playful golden "slop" drip accent hanging under the P */}
          <path
            d="M 284 111 C 284 123, 276 132, 282 141 C 287 148, 295 142, 292 132 C 290 124, 292 117, 294 111 Z"
            fill={`url(#sd-gold-${size})`}
            opacity="0.92"
          />
          <circle cx="285" cy="155" r="4.2" fill="#F2CE7A" opacity="0.88" />

          {/* Ornamental Holiday Crimson & Gold Seal Ampersand */}
          <g transform="translate(362, 92)">
            <circle
              cx="0"
              cy="0"
              r="38"
              fill={`url(#sd-crimson-${size})`}
              stroke="#F2CE7A"
              strokeWidth="2.5"
            />
            <circle
              cx="0"
              cy="0"
              r="31"
              fill="none"
              stroke="#FFF4CF"
              strokeWidth="0.9"
              strokeDasharray="3 4"
              opacity="0.55"
            />
            <text
              x="0"
              y="19"
              textAnchor="middle"
              fontFamily="'Cormorant Garamond', Georgia, serif"
              fontStyle="italic"
              fontWeight="700"
              fontSize="56"
              fill="#FFF5D6"
            >
              &amp;
            </text>
          </g>

          {/* "DROP" — dynamically stepped slightly lower for kinetic "Drop" feel */}
          <text
            x="426"
            y="138"
            fontFamily="'Bricolage Grotesque', 'Inter', sans-serif"
            fontWeight="800"
            fontSize="106"
            letterSpacing="-2"
            fill={`url(#sd-gold-${size})`}
            stroke="#FFF4CF"
            strokeWidth="1.2"
            strokeOpacity="0.45"
          >
            DROP
          </text>

          {/* Crisp 4-point festive starlight sparks */}
          <path
            d="M 38 30 L 41 40 L 51 43 L 41 46 L 38 56 L 35 46 L 25 43 L 35 40 Z"
            fill="#FFF5D6"
            opacity="0.9"
          />
          <path
            d="M 718 46 L 721 55 L 730 58 L 721 61 L 718 70 L 715 61 L 706 58 L 715 55 Z"
            fill="#F2CE7A"
            opacity="0.92"
          />
          <circle cx="362" cy="34" r="3" fill="#FFF5D6" opacity="0.85" />
          <circle cx="696" cy="154" r="2.6" fill="#F2CE7A" opacity="0.7" />
        </g>
      </svg>
    </div>
  );
}
