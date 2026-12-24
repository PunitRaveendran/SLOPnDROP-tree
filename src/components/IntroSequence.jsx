import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import AcmLogo from './AcmLogo.jsx';

export default function IntroSequence({ onWalkInStart, onComplete }) {
  const rootRef = useRef(null);
  const veilRef = useRef(null);
  const auraSapphireRef = useRef(null);
  const auraGoldRef = useRef(null);
  const acmStageRef = useRef(null);
  const acmLogoWrapRef = useRef(null);
  const acmCaptionRef = useRef(null);
  const titleStageRef = useRef(null);
  const eyebrowRef = useRef(null);
  const mainTitleRef = useRef(null);
  const ruleRef = useRef(null);
  const subtitleRef = useRef(null);
  const skipBtnRef = useRef(null);

  const tlRef = useRef(null);
  const walkInCalledRef = useRef(false);
  const completedRef = useRef(false);

  const onWalkInStartRef = useRef(onWalkInStart);
  const onCompleteRef = useRef(onComplete);
  onWalkInStartRef.current = onWalkInStart;
  onCompleteRef.current = onComplete;

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }
    onCompleteRef.current?.(true);
  };

  useEffect(() => {
    walkInCalledRef.current = false;
    completedRef.current = false;

    const ctx = gsap.context(() => {
      const root = rootRef.current;
      if (!root) return;

      const frameLight = root.querySelectorAll('.acm-frame-light');
      const frameDark = root.querySelectorAll('.acm-frame-dark');
      const letters = root.querySelectorAll('.acm-letters');

      // Initial pitch-black state — Stage 2 completely hidden (autoAlpha: 0) until Stage 1 fully exits!
      gsap.set(veilRef.current, { opacity: 1 });
      gsap.set(auraSapphireRef.current, { opacity: 0, scale: 0.72 });
      gsap.set(auraGoldRef.current, { opacity: 0, scale: 0.78 });
      gsap.set(acmStageRef.current, { autoAlpha: 1, scale: 1, filter: 'blur(0px)' });
      gsap.set(acmLogoWrapRef.current, {
        opacity: 0,
        scale: 0.9,
        filter: 'drop-shadow(0 0 0px rgba(48, 134, 255, 0))',
      });
      gsap.set(acmCaptionRef.current, { opacity: 0, y: 10 });
      if (frameLight.length) gsap.set(frameLight, { opacity: 0 });
      if (frameDark.length) gsap.set(frameDark, { opacity: 0 });
      if (letters.length) gsap.set(letters, { opacity: 0 });

      gsap.set(titleStageRef.current, { autoAlpha: 0, y: 10 });
      gsap.set(eyebrowRef.current, { opacity: 0, y: 10, letterSpacing: '0.42em' });
      gsap.set(mainTitleRef.current, {
        opacity: 0,
        scale: 0.95,
        letterSpacing: '0.2em',
        backgroundPosition: '120% 50%',
      });
      gsap.set(ruleRef.current, { scaleX: 0, opacity: 0 });
      gsap.set(subtitleRef.current, { opacity: 0, y: 8, letterSpacing: '0.32em' });
      gsap.set(skipBtnRef.current, { opacity: 0, y: 8 });

      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
      tlRef.current = tl;

      tl.to(skipBtnRef.current, { opacity: 0.85, y: 0, duration: 0.6 }, 0.3);

      // ======================================================================
      // STAGE 1 (0.0s – 2.65s): Pitch-black -> ONLY ACM Logo glows & exits completely
      // ======================================================================
      tl.to(auraSapphireRef.current, { opacity: 0.92, scale: 1.05, duration: 1.6 }, 0.15);

      tl.to(
        acmLogoWrapRef.current,
        {
          opacity: 1,
          scale: 1.02,
          duration: 1.8,
          filter: 'drop-shadow(0 0 34px rgba(56, 148, 255, 0.65))',
        },
        0.18
      );

      if (frameDark.length) tl.to(frameDark, { opacity: 1, duration: 0.8 }, 0.22);
      if (frameLight.length) tl.to(frameLight, { opacity: 1, duration: 0.85 }, 0.38);
      if (letters.length) tl.to(letters, { opacity: 1, duration: 0.8 }, 0.55);

      tl.to(acmCaptionRef.current, { opacity: 0.72, y: 0, duration: 0.75 }, 0.85);

      // Pulse sapphire radiance then cleanly fade ACM completely OUT before SLOP & DROP enters!
      tl.to(
        acmLogoWrapRef.current,
        { filter: 'drop-shadow(0 0 52px rgba(96, 185, 255, 0.9))', duration: 0.5, ease: 'sine.inOut' },
        1.35
      );

      tl.to(
        acmStageRef.current,
        {
          autoAlpha: 0,
          scale: 1.06,
          filter: 'blur(8px)',
          duration: 0.58,
          ease: 'power2.in',
        },
        2.05
      );

      tl.to(
        auraSapphireRef.current,
        { opacity: 0, scale: 1.25, duration: 0.6, ease: 'power2.in' },
        2.05
      );

      // ======================================================================
      // STAGE 2 (2.75s – 5.2s): Pure Brushed-Gold SLOP & DROP (ZERO overlap, ZERO box!)
      // ======================================================================
      tl.to(auraGoldRef.current, { opacity: 0.85, scale: 1.04, duration: 1.3 }, 2.75);
      tl.to(titleStageRef.current, { autoAlpha: 1, y: 0, duration: 0.45 }, 2.78);

      tl.to(
        eyebrowRef.current,
        { opacity: 0.92, y: 0, letterSpacing: '0.34em', duration: 0.85, ease: 'power3.out' },
        2.85
      );

      tl.to(
        mainTitleRef.current,
        {
          opacity: 1,
          scale: 1.0,
          letterSpacing: '0.1em',
          duration: 1.15,
          ease: 'power3.out',
        },
        2.98
      );

      // Clean text-clipped metallic sheen sweep directly along the text gradient (zero background box!)
      tl.to(
        mainTitleRef.current,
        {
          backgroundPosition: '-20% 50%',
          duration: 1.35,
          ease: 'power2.inOut',
        },
        3.45
      );

      tl.to(ruleRef.current, { scaleX: 1, opacity: 0.85, duration: 0.75 }, 3.35);
      tl.to(
        subtitleRef.current,
        { opacity: 0.86, y: 0, letterSpacing: '0.24em', duration: 0.85 },
        3.5
      );

      // ======================================================================
      // STAGE 3 (5.15s – 6.5s): Walk-In into the Cozy Cabin Living Room!
      // ======================================================================
      tl.add(() => {
        if (!walkInCalledRef.current && !completedRef.current) {
          walkInCalledRef.current = true;
          onWalkInStartRef.current?.();
        }
      }, 5.15);

      tl.to(
        titleStageRef.current,
        { autoAlpha: 0, y: -16, scale: 1.04, filter: 'blur(6px)', duration: 0.85, ease: 'power2.inOut' },
        5.15
      );
      tl.to(auraGoldRef.current, { opacity: 0, scale: 1.28, duration: 1.0 }, 5.2);
      tl.to(skipBtnRef.current, { opacity: 0, duration: 0.4 }, 5.2);
      tl.to(veilRef.current, { opacity: 0, duration: 1.32, ease: 'power2.inOut' }, 5.18);

      tl.add(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current?.(false);
        }
      }, 6.55);
    }, rootRef);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleSkip();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      tlRef.current = null;
      ctx.revert();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="intro-sequence"
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      {/* Pure Pitch-Black Backdrop */}
      <div
        ref={veilRef}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at center, #08090e 0%, #030406 60%, #000000 100%)',
          pointerEvents: 'auto',
        }}
      />

      {/* Stage 1 Volumetric Sapphire Aura */}
      <div
        ref={auraSapphireRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: 'min(520px, 84vw)',
          height: 'min(520px, 84vw)',
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(32, 138, 240, 0.34) 0%, rgba(12, 68, 162, 0.14) 40%, rgba(0, 0, 0, 0) 72%)',
          filter: 'blur(28px)',
          pointerEvents: 'none',
        }}
      />

      {/* Stage 2 Warm Antique-Gold Aura */}
      <div
        ref={auraGoldRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: 'min(640px, 90vw)',
          height: 'min(360px, 54vw)',
          borderRadius: '50%',
          background:
            'radial-gradient(ellipse at center, rgba(226, 174, 82, 0.22) 0%, rgba(154, 96, 28, 0.09) 45%, rgba(0, 0, 0, 0) 74%)',
          filter: 'blur(32px)',
          pointerEvents: 'none',
        }}
      />

      {/* STAGE 1: Glowing ACM Logo */}
      <div
        ref={acmStageRef}
        style={{
          position: 'absolute',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '20px',
          pointerEvents: 'none',
        }}
      >
        <div ref={acmLogoWrapRef} style={{ width: 'min(260px, 56vw)' }}>
          <AcmLogo id="intro-acm-logo" />
        </div>
        <div
          ref={acmCaptionRef}
          style={{
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '0.72rem',
            letterSpacing: '0.34em',
            textTransform: 'uppercase',
            color: '#9ec9f2',
          }}
        >
          Association for Computing Machinery
        </div>
      </div>

      {/* STAGE 2: Clean Brushed-Gold SLOP & DROP Reveal (NO rectangle shimmer box!) */}
      <div
        ref={titleStageRef}
        style={{
          position: 'absolute',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: '0 24px',
          pointerEvents: 'none',
        }}
      >
        <div
          ref={eyebrowRef}
          style={{
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '0.75rem',
            fontWeight: 600,
            textTransform: 'uppercase',
            color: '#d8b064',
            marginBottom: '12px',
          }}
        >
          ACM Presents
        </div>

        <h1
          ref={mainTitleRef}
          style={{
            margin: 0,
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontWeight: 700,
            fontSize: 'clamp(3.2rem, 8.2vw, 6.6rem)',
            lineHeight: 1.02,
            backgroundImage:
              'linear-gradient(110deg, #b88433 0%, #e7c276 28%, #fff6d9 48%, #e4bc6c 64%, #a87428 100%)',
            backgroundSize: '240% 100%',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            filter: 'drop-shadow(0 8px 28px rgba(216, 166, 74, 0.28))',
          }}
        >
          SLOP &amp; DROP
        </h1>

        <div
          ref={ruleRef}
          style={{
            width: 'min(260px, 55vw)',
            height: '1px',
            margin: '18px 0 14px',
            background: 'linear-gradient(90deg, transparent, rgba(232, 194, 118, 0.85), transparent)',
            transformOrigin: 'center',
          }}
        />

        <div
          ref={subtitleRef}
          style={{
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '0.82rem',
            fontWeight: 500,
            textTransform: 'uppercase',
            color: '#e8dcc7',
          }}
        >
          The Holiday AI Game Tree
        </div>
      </div>

      {/* Skip Intro Button */}
      <button
        ref={skipBtnRef}
        type="button"
        onClick={handleSkip}
        style={{
          position: 'fixed',
          right: '26px',
          bottom: '24px',
          zIndex: 70,
          pointerEvents: 'auto',
          cursor: 'pointer',
          padding: '8px 16px',
          borderRadius: '999px',
          border: '1px solid rgba(212, 173, 99, 0.34)',
          background: 'rgba(14, 10, 8, 0.72)',
          backdropFilter: 'blur(10px)',
          color: '#e8d7b8',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '0.76rem',
          fontWeight: 500,
          letterSpacing: '0.08em',
        }}
      >
        Skip Intro →
      </button>
    </div>
  );
}
