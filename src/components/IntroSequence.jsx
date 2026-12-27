import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import AcmLogo from './AcmLogo.jsx';
import SlopDropWordmark from './SlopDropWordmark.jsx';
import { soundEngine } from '../audio/soundEngine.js';

/**
 * Strict React-staged Cinematic Opening Sequence (ZERO overlap ever possible!):
 *  - stage 'acm'    : ONLY the ACM logo is mounted on pure black -> glows in sapphire -> fades completely out
 *  - stage 'title'  : ACM is unmounted -> ONLY the custom-designed SLOP & DROP wordmark reveals -> fades out
 *  - stage 'exiting': Black veil dissolves into the cozy brown cabin as the 3D walk-in begins (immediately interruptible!)
 */
export default function IntroSequence({ soundOn = true, onToggleSound, onWalkInStart, onComplete }) {
  const [stage, setStage] = useState('acm'); // 'acm' | 'title' | 'exiting'
  const [jingleState, setJingleState] = useState(soundOn ? 'pending' : 'muted'); // 'pending' | 'playing' | 'blocked' | 'muted'
  const stageRef = useRef(null);
  const veilRef = useRef(null);
  const skipRef = useRef(null);
  const soundBtnRef = useRef(null);
  const completedRef = useRef(false);
  const walkInCalledRef = useRef(false);
  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;

  const onWalkInStartRef = useRef(onWalkInStart);
  const onCompleteRef = useRef(onComplete);
  onWalkInStartRef.current = onWalkInStart;
  onCompleteRef.current = onComplete;

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    soundEngine.stopIntroJingleBells(0.35);
    onCompleteRef.current?.(true);
  };

  // Start festive "Jingle Bells" during ACM + SLOP & DROP intro (with instant tap-to-unlock if browser blocks autoplay)
  useEffect(() => {
    if (!soundOn) {
      soundEngine.stopIntroJingleBells(0.2);
      setJingleState('muted');
      return undefined;
    }

    let cancelled = false;
    let unlocked = false;

    const tryStartJingle = async () => {
      if (cancelled || unlocked || completedRef.current || !soundOnRef.current) return;
      const started = await soundEngine.startIntroJingleBells();
      if (cancelled) return;
      if (started) {
        unlocked = true;
        setJingleState('playing');
      } else {
        setJingleState('blocked');
      }
    };

    tryStartJingle();

    const onFirstGesture = (e) => {
      // Ignore clicks directly on Skip or the Mute button itself
      if (skipRef.current?.contains(e.target) || soundBtnRef.current?.contains(e.target)) return;
      tryStartJingle();
    };

    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener('pointerdown', onFirstGesture);
    };
  }, [soundOn]);

  // Ensure intro Jingle Bells stops cleanly on unmount
  useEffect(() => {
    return () => {
      soundEngine.stopIntroJingleBells(0.45);
    };
  }, []);

  const handleSoundPillClick = async (e) => {
    e.stopPropagation();
    if (jingleState === 'blocked') {
      const started = await soundEngine.startIntroJingleBells();
      if (started) setJingleState('playing');
      return;
    }
    onToggleSound?.();
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Animate each stage in strict isolation — impossible for ACM and SLOP & DROP to ever overlap!
  useEffect(() => {
    if (completedRef.current) return undefined;

    const ctx = gsap.context(() => {
      const el = stageRef.current;

      if (stage === 'acm' && el) {
        const logo = el.querySelector('.intro-acm-wrap');
        const cap = el.querySelector('.intro-acm-cap');
        const aura = el.querySelector('.intro-aura-sapphire');

        gsap.set(aura, { opacity: 0, scale: 0.72 });
        gsap.set(logo, { opacity: 0, scale: 0.9, filter: 'drop-shadow(0 0 0px rgba(0,133,202,0))' });
        gsap.set(cap, { opacity: 0, y: 10 });

        const tl = gsap.timeline({
          onComplete: () => {
            if (!completedRef.current) setStage('title');
          },
        });

        tl.to(aura, { opacity: 0.9, scale: 1.05, duration: 1.1, ease: 'power2.out' }, 0.1)
          .to(
            logo,
            {
              opacity: 1,
              scale: 1.02,
              filter: 'drop-shadow(0 0 42px rgba(32, 148, 255, 0.75))',
              duration: 1.15,
              ease: 'power2.out',
            },
            0.12
          )
          .to(cap, { opacity: 0.78, y: 0, duration: 0.65, ease: 'power2.out' }, 0.55)
          .to(
            [logo, cap, aura],
            {
              opacity: 0,
              scale: 1.06,
              duration: 0.52,
              ease: 'power2.in',
            },
            1.85
          );
      } else if (stage === 'title' && el) {
        const eyebrow = el.querySelector('.intro-eyebrow-text');
        const wordmark = el.querySelector('.intro-wordmark-wrap');
        const rule = el.querySelector('.intro-gold-rule');
        const sub = el.querySelector('.intro-sub-text');
        const aura = el.querySelector('.intro-aura-gold');

        gsap.set(aura, { opacity: 0, scale: 0.8 });
        gsap.set(eyebrow, { opacity: 0, y: 10 });
        gsap.set(wordmark, { opacity: 0, scale: 0.92, y: 14 });
        gsap.set(rule, { opacity: 0, scaleX: 0 });
        gsap.set(sub, { opacity: 0, y: 8 });

        const tl = gsap.timeline({
          onComplete: () => {
            if (!completedRef.current) setStage('exiting');
          },
        });

        tl.to(aura, { opacity: 0.88, scale: 1.05, duration: 1.0, ease: 'power2.out' }, 0.05)
          .to(eyebrow, { opacity: 0.92, y: 0, duration: 0.6, ease: 'power2.out' }, 0.08)
          .to(wordmark, { opacity: 1, scale: 1.0, y: 0, duration: 0.9, ease: 'power3.out' }, 0.18)
          .to(rule, { opacity: 0.85, scaleX: 1, duration: 0.65, ease: 'power2.out' }, 0.55)
          .to(sub, { opacity: 0.85, y: 0, duration: 0.65, ease: 'power2.out' }, 0.68)
          .to(
            [eyebrow, wordmark, rule, sub, aura],
            {
              opacity: 0,
              y: -14,
              duration: 0.55,
              ease: 'power2.in',
            },
            2.15
          );
      } else if (stage === 'exiting') {
        if (!walkInCalledRef.current && !completedRef.current) {
          walkInCalledRef.current = true;
          soundEngine.stopIntroJingleBells(1.05);
          onWalkInStartRef.current?.();
        }
        gsap.to([skipRef.current, soundBtnRef.current], { opacity: 0, duration: 0.25 });
        gsap.to(veilRef.current, {
          opacity: 0,
          duration: 0.85,
          ease: 'power2.out',
          onComplete: () => {
            if (!completedRef.current) {
              completedRef.current = true;
              onCompleteRef.current?.(false);
            }
          },
        });
      }
    });

    return () => ctx.revert();
  }, [stage]);

  return (
    <div
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        pointerEvents: stage === 'exiting' ? 'none' : 'auto',
        userSelect: 'none',
      }}
    >
      {/* Pure Pitch-Black Backdrop */}
      <div
        ref={veilRef}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at center, #08090f 0%, #020305 62%, #000000 100%)',
        }}
      />

      {/* STAGE 1 ONLY: ACM Logo */}
      {stage === 'acm' && (
        <div
          ref={stageRef}
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '22px',
          }}
        >
          <div
            className="intro-aura-sapphire"
            aria-hidden="true"
            style={{
              position: 'absolute',
              width: 'min(480px, 84vw)',
              height: 'min(480px, 84vw)',
              borderRadius: '50%',
              background:
                'radial-gradient(circle, rgba(0, 133, 202, 0.36) 0%, rgba(0, 85, 150, 0.14) 44%, rgba(0,0,0,0) 72%)',
              filter: 'blur(26px)',
              pointerEvents: 'none',
            }}
          />
          <div className="intro-acm-wrap" style={{ width: 'min(260px, 56vw)', position: 'relative' }}>
            <AcmLogo id="intro-acm-logo" />
          </div>
          <div
            className="intro-acm-cap"
            style={{
              position: 'relative',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: '0.72rem',
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              color: '#9ec9f2',
            }}
          >
            Association for Computing Machinery
          </div>
        </div>
      )}

      {/* STAGE 2 ONLY: Custom-Designed SLOP & DROP Wordmark */}
      {stage === 'title' && (
        <div
          ref={stageRef}
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            padding: '0 24px',
          }}
        >
          <div
            className="intro-aura-gold"
            aria-hidden="true"
            style={{
              position: 'absolute',
              width: 'min(640px, 90vw)',
              height: 'min(340px, 52vw)',
              borderRadius: '50%',
              background:
                'radial-gradient(ellipse at center, rgba(226, 174, 82, 0.24) 0%, rgba(166, 28, 44, 0.12) 48%, rgba(0,0,0,0) 75%)',
              filter: 'blur(32px)',
              pointerEvents: 'none',
            }}
          />
          <div
            className="intro-eyebrow-text"
            style={{
              position: 'relative',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: '0.75rem',
              fontWeight: 600,
              letterSpacing: '0.34em',
              textTransform: 'uppercase',
              color: '#d8b064',
              marginBottom: '6px',
            }}
          >
            ACM Presents
          </div>

          <div className="intro-wordmark-wrap" style={{ position: 'relative' }}>
            <SlopDropWordmark size="hero" />
          </div>

          <div
            className="intro-gold-rule"
            style={{
              position: 'relative',
              width: 'min(260px, 56vw)',
              height: '1px',
              margin: '10px 0 14px',
              background: 'linear-gradient(90deg, transparent, rgba(232, 194, 118, 0.85), transparent)',
            }}
          />

          <div
            className="intro-sub-text"
            style={{
              position: 'relative',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: '0.82rem',
              fontWeight: 500,
              letterSpacing: '0.26em',
              textTransform: 'uppercase',
              color: '#e8dcc7',
            }}
          >
            The Holiday AI Game Tree
          </div>
        </div>
      )}

      {/* Festive Jingle Bells Audio Pill (Bottom-Left) */}
      <button
        ref={soundBtnRef}
        type="button"
        onClick={handleSoundPillClick}
        style={{
          position: 'fixed',
          left: '16px',
          bottom: 'max(18px, env(safe-area-inset-bottom))',
          zIndex: 70,
          pointerEvents: 'auto',
          cursor: 'pointer',
          padding: '8px 14px',
          borderRadius: '999px',
          border:
            jingleState === 'blocked'
              ? '1px solid rgba(242, 200, 114, 0.72)'
              : '1px solid rgba(212, 173, 99, 0.36)',
          background:
            jingleState === 'blocked'
              ? 'rgba(138, 28, 42, 0.78)'
              : 'rgba(14, 10, 8, 0.76)',
          boxShadow:
            jingleState === 'blocked'
              ? '0 0 22px rgba(232, 176, 84, 0.32)'
              : 'none',
          backdropFilter: 'blur(10px)',
          color: jingleState === 'blocked' ? '#fff4d8' : '#e8d7b8',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '0.74rem',
          fontWeight: 600,
          letterSpacing: '0.04em',
          transition: 'all 0.25s ease',
        }}
      >
        {jingleState === 'blocked'
          ? '🔔 Tap for Jingle Bells'
          : jingleState === 'muted'
          ? '🔇 Sound Off'
          : '🔔 Jingle Bells ♪'}
      </button>

      {/* Skip Intro Button */}
      <button
        ref={skipRef}
        type="button"
        onClick={handleSkip}
        style={{
          position: 'fixed',
          right: '16px',
          bottom: 'max(18px, env(safe-area-inset-bottom))',
          zIndex: 70,
          pointerEvents: 'auto',
          cursor: 'pointer',
          padding: '8px 14px',
          borderRadius: '999px',
          border: '1px solid rgba(212, 173, 99, 0.36)',
          background: 'rgba(14, 10, 8, 0.76)',
          backdropFilter: 'blur(10px)',
          color: '#e8d7b8',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '0.74rem',
          fontWeight: 500,
          letterSpacing: '0.06em',
        }}
      >
        Skip Intro →
      </button>
    </div>
  );
}
