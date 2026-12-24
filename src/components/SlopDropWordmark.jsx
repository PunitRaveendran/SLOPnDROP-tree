import React from 'react';

/**
 * Editorial luxury "SLOP & DROP" typographic wordmark
 * Razor-sharp native HTML/CSS chiseled display capitals (Cinzel) paired with
 * an italic calligraphic champagne-gold ampersand (Cormorant Garamond).
 */
export default function SlopDropWordmark({ size = 'hero', className = '' }) {
  const isHero = size === 'hero';

  if (!isHero) {
    return (
      <span className={`sd-lockup sd-lockup--hud ${className}`} aria-label="SLOP & DROP">
        <span className="sd-word">SLOP</span>
        <span className="sd-amp" aria-hidden="true">&amp;</span>
        <span className="sd-word">DROP</span>
      </span>
    );
  }

  return (
    <div className={`sd-lockup sd-lockup--hero ${className}`} aria-label="SLOP & DROP">
      <div className="sd-hero-crest" aria-hidden="true">
        <span className="sd-crest-line" />
        <span className="sd-crest-diamond">✦</span>
        <span className="sd-crest-line" />
      </div>
      <div className="sd-hero-row">
        <span className="sd-word">SLOP</span>
        <span className="sd-amp-wrap" aria-hidden="true">
          <span className="sd-amp">&amp;</span>
        </span>
        <span className="sd-word">DROP</span>
      </div>
    </div>
  );
}
