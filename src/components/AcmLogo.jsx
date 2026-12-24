import React from 'react';

/**
 * Faithful geometric SVG of the official ACM blue diamond logo.
 * Designed for GSAP cinematic intro choreography on a pitch-black stage:
 *  - .acm-frame-light : Top-left & bottom-left open diamond arms (#0085CA)
 *  - .acm-frame-dark  : Bold right diamond chevron (#005596)
 *  - .acm-letters     : Custom geometric lowercase "acm" wordmark (#0085CA)
 */
export function AcmLogo({ className = '', id = 'acm-logo-svg' }) {
  const glowId = `${id}-sapphire-glow`;
  const sheenLightId = `${id}-light-grad`;
  const sheenDarkId = `${id}-dark-grad`;

  return (
    <svg
      id={id}
      className={`acm-logo-svg ${className}`.trim()}
      viewBox="0 0 360 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="ACM — Association for Computing Machinery"
    >
      <defs>
        {/* Subtle sapphire optical drop-glow for pitch-black cinematic presentation */}
        <filter id={glowId} x="-22%" y="-22%" width="144%" height="144%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blurSoft" />
          <feColorMatrix
            in="blurSoft"
            type="matrix"
            values="
              0 0 0 0 0.00
              0 0 0 0 0.56
              0 0 0 0 0.90
              0 0 0 0.42 0"
            result="sapphireHalo"
          />
          <feMerge>
            <feMergeNode in="sapphireHalo" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Official ACM Light Blue (#0085CA) with ultra-subtle specular finish */}
        <linearGradient id={sheenLightId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1699DE" />
          <stop offset="48%" stopColor="#0085CA" />
          <stop offset="100%" stopColor="#0073B1" />
        </linearGradient>

        {/* Official ACM Deep Navy Blue (#005596) with crisp architectural depth */}
        <linearGradient id={sheenDarkId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0066B2" />
          <stop offset="50%" stopColor="#005596" />
          <stop offset="100%" stopColor="#004175" />
        </linearGradient>
      </defs>

      <g filter={`url(#${glowId})`}>
        {/* Bold right chevron '>' in deeper ACM navy blue (#005596) */}
        <g className="acm-frame-dark">
          <path
            d="M 220 14 L 316 110 L 220 206 L 220 176 L 286 110 L 220 44 Z"
            fill={`url(#${sheenDarkId})`}
          />
        </g>

        {/* Open-left angled top & bottom diamond arms in official ACM light blue (#0085CA) */}
        <g className="acm-frame-light">
          <path
            d="M 220 14 L 172 62 L 187 77 L 220 44 Z"
            fill={`url(#${sheenLightId})`}
          />
          <path
            d="M 220 206 L 172 158 L 187 143 L 220 176 Z"
            fill={`url(#${sheenLightId})`}
          />
        </g>

        {/* Geometric bold lowercase "acm" wordmark extending cleanly across the open left side */}
        <g className="acm-letters" fill={`url(#${sheenLightId})`}>
          {/* Letter 'a' */}
          <path
            fillRule="evenodd"
            d="M 90 84 L 90 136 L 78 136 L 78 131.91 A 26 26 0 1 1 78 88.09 L 78 84 Z M 77.5 110 A 13.5 13.5 0 1 0 50.5 110 A 13.5 13.5 0 1 0 77.5 110 Z"
          />
          {/* Letter 'c' */}
          <path
            d="M 148.8 94.4 A 26 26 0 1 0 148.8 125.6 L 138.8 118.1 A 13.5 13.5 0 1 1 138.8 101.9 Z"
          />
          {/* Letter 'm' */}
          <path
            d="M 162 84 L 174 84 L 174 87.22 A 24 24 0 0 1 204 92.13 A 24 24 0 0 1 246 108 L 246 136 L 234 136 L 234 108 A 12 12 0 0 0 210 108 L 210 136 L 198 136 L 198 108 A 12 12 0 0 0 174 108 L 174 136 L 162 136 Z"
          />
        </g>
      </g>
    </svg>
  );
}

export default AcmLogo;
