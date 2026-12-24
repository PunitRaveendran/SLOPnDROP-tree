import React from 'react';

function HollySprig({ size = 18 }) {
  return (
    <svg
      className="sd-holly"
      width={size}
      height={Math.round(size * 0.65)}
      viewBox="0 0 36 22"
      fill="none"
      aria-hidden="true"
    >
      {/* Left evergreen holly leaf */}
      <path
        d="M17 13 C12 6, 4 6, 1 11 C5 12, 6 16, 4 19 C9 18, 14 17, 17 13 Z"
        fill="#2ea85d"
        stroke="#0f4725"
        strokeWidth="1.1"
      />
      {/* Right evergreen holly leaf */}
      <path
        d="M19 13 C24 6, 32 6, 35 11 C31 12, 30 16, 32 19 C27 18, 22 17, 19 13 Z"
        fill="#248f4d"
        stroke="#0f4725"
        strokeWidth="1.1"
      />
      {/* Three bright crimson holly berries */}
      <circle cx="18" cy="11.5" r="3.1" fill="#e63946" stroke="#7a0d19" strokeWidth="0.9" />
      <circle cx="14.6" cy="15" r="2.7" fill="#ff4d5a" stroke="#7a0d19" strokeWidth="0.8" />
      <circle cx="21.4" cy="15" r="2.7" fill="#d62839" stroke="#7a0d19" strokeWidth="0.8" />
      <circle cx="17.2" cy="10.6" r="0.9" fill="#ffe5e8" />
    </svg>
  );
}

/**
 * Festive Christmas-Themed "SLOP & DROP" Wordmark
 * Snow-frosted holiday crimson "SLOP", gleaming Christmas gold "&" topped with
 * holly leaves & crimson berries, and snow-frosted pine-emerald "DROP" in storybook Fraunces 900.
 */
export default function SlopDropWordmark({ size = 'hero', className = '' }) {
  const isHero = size === 'hero';

  if (!isHero) {
    return (
      <span className={`sd-lockup sd-lockup--hud ${className}`} aria-label="SLOP & DROP">
        <span className="sd-word sd-word--crimson">SLOP</span>
        <span className="sd-amp-badge" aria-hidden="true">
          <HollySprig size={16} />
          <span className="sd-amp">&amp;</span>
        </span>
        <span className="sd-word sd-word--pine">DROP</span>
      </span>
    );
  }

  return (
    <div className={`sd-lockup sd-lockup--hero ${className}`} aria-label="SLOP & DROP">
      <div className="sd-hero-crest" aria-hidden="true">
        <span className="sd-crest-line sd-crest-line--left" />
        <span className="sd-crest-flake">❄</span>
        <HollySprig size={34} />
        <span className="sd-crest-flake">❄</span>
        <span className="sd-crest-line sd-crest-line--right" />
      </div>

      <div className="sd-hero-row">
        <span className="sd-word sd-word--crimson">SLOP</span>
        <span className="sd-amp-wrap" aria-hidden="true">
          <span className="sd-amp">&amp;</span>
        </span>
        <span className="sd-word sd-word--pine">DROP</span>
      </div>

      <div className="sd-fairy-dots" aria-hidden="true">
        <span className="sd-dot sd-dot--red" />
        <span className="sd-dot sd-dot--gold" />
        <span className="sd-dot sd-dot--green" />
        <span className="sd-dot sd-dot--gold" />
        <span className="sd-dot sd-dot--red" />
      </div>
    </div>
  );
}
