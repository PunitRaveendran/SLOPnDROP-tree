import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, List, Shuffle, Sparkles, Star, TreePine, Volume2, VolumeX, ArrowUp, RotateCcw } from 'lucide-react';
import AcmLogo from './components/AcmLogo.jsx';
import SlopDropWordmark from './components/SlopDropWordmark.jsx';
import IntroSequence from './components/IntroSequence.jsx';
import GameModal from './components/GameModal.jsx';
import StarFinaleModal from './components/StarFinaleModal.jsx';
import DirectoryDrawer from './components/DirectoryDrawer.jsx';
import { LivingRoomScene } from './three/LivingRoomScene.js';
import { soundEngine } from './audio/soundEngine.js';

const VISITED_STORAGE_KEY = 'acm_slop_drop_visited_v2';
const MY_RATINGS_STORAGE_KEY = 'acm_slop_drop_my_ratings_v1';

function loadVisited() {
  try {
    const raw = localStorage.getItem(VISITED_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function loadMyRatings() {
  try {
    const raw = localStorage.getItem(MY_RATINGS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);

  const [config, setConfig] = useState(null);
  const [games, setGames] = useState([]);
  const [visitedIds, setVisitedIds] = useState(loadVisited);
  const [playStats, setPlayStats] = useState({});
  const [ratingStats, setRatingStats] = useState({});
  const [myRatings, setMyRatings] = useState(loadMyRatings);
  const [wishes, setWishes] = useState([]);
  const [wishesLoading, setWishesLoading] = useState(true);

  const [showIntro, setShowIntro] = useState(true);
  const [introKey, setIntroKey] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const [activeCam, setActiveCam] = useState('overview');
  const [hoverInfo, setHoverInfo] = useState(null);
  const [activeGameIdx, setActiveGameIdx] = useState(-1);
  const [isGamePlaying, setIsGamePlaying] = useState(false);
  const [starOpen, setStarOpen] = useState(false);
  const [dirOpen, setDirOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const gamesRef = useRef(games);
  gamesRef.current = games;
  const visitedRef = useRef(visitedIds);
  visitedRef.current = visitedIds;
  const modalOpenRef = useRef(false);
  modalOpenRef.current = activeGameIdx >= 0 || starOpen || dirOpen || showIntro;

  const toastTimer = useRef(null);
  const pushToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  // Persist visited progress locally per visitor while global plays & wishes live on the backend
  const markVisited = useCallback((gameId) => {
    setVisitedIds((prev) => {
      if (prev.has(gameId)) return prev;
      const next = new Set(prev);
      next.add(gameId);
      try {
        localStorage.setItem(VISITED_STORAGE_KEY, JSON.stringify([...next]));
      } catch { /* ignore */ }

      const total = gamesRef.current.length;
      if (total > 0 && next.size >= total) {
        soundEngine.playStarChord();
        sceneRef.current?.launchCelebrationSparkles();
        pushToast('✦ Every ornament is lit! The ACM Christmas Star is at full power!');
      }
      return next;
    });
  }, [pushToast]);

  const refreshLiveData = useCallback(async () => {
    try {
      const [wishRes, statRes] = await Promise.all([
        fetch('/api/wishes', { cache: 'no-store' }),
        fetch('/api/stats', { cache: 'no-store' })
      ]);
      if (wishRes.ok) {
        const wData = await wishRes.json();
        setWishes(wData.wishes || []);
      }
      if (statRes.ok) {
        const sData = await statRes.json();
        setPlayStats(sData.plays || {});
        setRatingStats(sData.ratings || {});
      }
    } catch { /* silent background refresh */ }
  }, []);

  // Load config, server wishes, and global play/rating stats from backend + poll live updates!
  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const [cfgRes, wishRes, statRes] = await Promise.all([
          fetch('/api/config', { cache: 'no-store' }),
          fetch('/api/wishes', { cache: 'no-store' }),
          fetch('/api/stats', { cache: 'no-store' })
        ]);
        if (!active) return;

        if (cfgRes.ok) {
          const cfg = await cfgRes.json();
          setConfig(cfg);
          setGames(cfg.games || []);
        }
        if (wishRes.ok) {
          const wData = await wishRes.json();
          setWishes(wData.wishes || []);
        }
        if (statRes.ok) {
          const sData = await statRes.json();
          setPlayStats(sData.plays || {});
          setRatingStats(sData.ratings || {});
        }
      } catch (err) {
        console.error('Failed to reach backend API:', err);
        pushToast('⚠️ Backend API unreachable — check server');
      } finally {
        if (active) setWishesLoading(false);
      }
    }
    bootstrap();

    const interval = window.setInterval(refreshLiveData, 15000);
    const onVis = () => {
      if (document.visibilityState === 'visible') refreshLiveData();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [pushToast, refreshLiveData]);

  // Mount Three.js Cozy Living Room 3D Scene
  useEffect(() => {
    if (!containerRef.current) return undefined;

    const scene = new LivingRoomScene(containerRef.current, {
      onHover: (info) => {
        if (!info || modalOpenRef.current || info.screen?.behind) {
          setHoverInfo(null);
          return;
        }
        setHoverInfo(info);
      },
      onOrnamentClick: (idx) => {
        const g = gamesRef.current[idx];
        if (!g) return;
        const ratio = gamesRef.current.length > 1 ? idx / (gamesRef.current.length - 1) : 0.5;
        soundEngine.playOrnamentChime(ratio);
        setHoverInfo(null);
        setActiveCam('ornament');
        markVisited(g.id);
        setTimeout(() => setActiveGameIdx(idx), 420);
      },
      onStarClick: () => {
        soundEngine.playStarChord();
        setHoverInfo(null);
        setActiveCam('star');
        setTimeout(() => {
          setStarOpen(true);
          scene.launchCelebrationSparkles();
        }, 460);
      },
      onFireworkPop: () => soundEngine.playFireworkPop(),
      onEnvInteract: (envId, info) => {
        // Distinct realistic Foley sound effect for every single room object!
        if (envId === 'fireplace') soundEngine.playFireStoke(false);
        else if (envId === 'kindling') soundEngine.playFireStoke(true);
        else if (envId === 'lamp' || envId === 'chandelier') soundEngine.playLightSwitch(info?.isOn);
        else if (envId === 'candles') soundEngine.playCandleSound(info?.isOn);
        else if (envId === 'stockings') soundEngine.playStockingJingle();
        else if (envId === 'gifts') soundEngine.playGiftRustle();
        else if (envId === 'cocoa') soundEngine.playCocoaSip();
        else if (envId === 'window') soundEngine.playWinterWind();
        else if (envId === 'cookies') soundEngine.playCookieCrunch();

        if (info?.message) pushToast(info.message);
        if (info?.openSurpriseGame && gamesRef.current.length > 0) {
          const idx = Math.floor(Math.random() * gamesRef.current.length);
          setTimeout(() => {
            setActiveCam('ornament');
            markVisited(gamesRef.current[idx].id);
            scene.focusOrnament(idx);
            setTimeout(() => setActiveGameIdx(idx), 450);
          }, 550);
        }
      }
    });

    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
      soundEngine.stopFireplaceAmbience();
      soundEngine.stopMusicBox();
    };
  }, [markVisited]);

  // Sync 15 games into 3D tree whenever loaded
  useEffect(() => {
    if (sceneRef.current && games.length > 0) {
      sceneRef.current.setGames(games, visitedRef.current);
    }
  }, [games]);

  // Sync visited state glow to 3D ornaments & stardust path
  useEffect(() => {
    if (sceneRef.current && games.length > 0) {
      sceneRef.current.updatePlayedState(visitedIds);
    }
  }, [visitedIds, games.length]);

  // Disable 3D OrbitControls / WASD whenever any modal, drawer, or intro is open so scrolling works 100% smoothly!
  useEffect(() => {
    const blocked = activeGameIdx >= 0 || starOpen || dirOpen || showIntro;
    sceneRef.current?.setInteractionBlocked(blocked);
  }, [activeGameIdx, starOpen, dirOpen, showIntro]);

  // Pause background 3D cabin render loop while a participant's game is actively running inside the iframe
  // so 100% of GPU/WebGL budget goes to heavy 3D games like Kaiju Intern, Tinsel Rush, Slop Fighter & Haunted Factory!
  useEffect(() => {
    sceneRef.current?.setPaused(isGamePlaying && activeGameIdx >= 0);
  }, [isGamePlaying, activeGameIdx]);

  // Keyboard Escape closes open modals
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (activeGameIdx >= 0) setActiveGameIdx(-1);
        else if (starOpen) handleCloseStar();
        else if (dirOpen) setDirOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeGameIdx, starOpen, dirOpen]);

  // Intro Callbacks
  const handleWalkInStart = useCallback(() => {
    if (soundOn) soundEngine.startFireplaceAmbience();
    sceneRef.current?.setInteractionBlocked(false);
    sceneRef.current?.playWalkIn();
  }, [soundOn]);

  const handleIntroComplete = useCallback((skipped) => {
    setShowIntro(false);
    sceneRef.current?.setInteractionBlocked(false);
    if (skipped) {
      sceneRef.current?.skipToHero();
      if (soundOn) soundEngine.startFireplaceAmbience();
    }
  }, [soundOn]);

  const handleReplayIntro = () => {
    setActiveGameIdx(-1);
    setStarOpen(false);
    setDirOpen(false);
    setIntroKey((k) => k + 1);
    setShowIntro(true);
  };

  // Camera & Navigation Actions
  const openGameAtIndex = (idx) => {
    const g = games[idx];
    if (!g) return;
    setDirOpen(false);
    setStarOpen(false);
    setHoverInfo(null);
    setActiveCam('ornament');
    markVisited(g.id);
    soundEngine.playOrnamentChime(idx / Math.max(1, games.length - 1));
    sceneRef.current?.focusOrnament(idx);
    setTimeout(() => setActiveGameIdx(idx), 440);
  };

  const handleClimbNext = () => {
    const nextIdx = games.findIndex((g) => !visitedIds.has(g.id));
    if (nextIdx === -1) {
      handleOpenStar();
    } else {
      openGameAtIndex(nextIdx);
    }
  };

  const handleRandomGame = () => {
    if (!games.length) return;
    const idx = Math.floor(Math.random() * games.length);
    openGameAtIndex(idx);
  };

  const handleOpenStar = () => {
    setActiveGameIdx(-1);
    setDirOpen(false);
    setHoverInfo(null);
    setActiveCam('star');
    soundEngine.playStarChord();
    sceneRef.current?.focusStar();
    setTimeout(() => {
      setStarOpen(true);
      sceneRef.current?.launchCelebrationSparkles();
    }, 450);
  };

  const handleCloseStar = () => {
    soundEngine.stopMusicBox();
    setMusicPlaying(false);
    setStarOpen(false);
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next);
    if (next) {
      soundEngine.playSparkle();
      soundEngine.startFireplaceAmbience();
      pushToast('🔊 Cozy fireplace & festive chimes on');
    } else {
      soundEngine.stopFireplaceAmbience();
      setMusicPlaying(false);
      pushToast('🔇 Audio muted');
    }
  };

  const handleToggleMusic = () => {
    if (!soundOn) {
      setSoundOn(true);
      soundEngine.setEnabled(true);
    }
    soundEngine.toggleMusicBox((playing) => setMusicPlaying(playing));
  };

  const handleLaunchPlay = async (gameId) => {
    soundEngine.playSparkle();
    markVisited(gameId);
    try {
      const res = await fetch(`/api/plays/${encodeURIComponent(gameId)}`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setPlayStats(data.plays || {});
        if (data.ratings) setRatingStats(data.ratings);
      }
    } catch { /* non-blocking */ }
  };

  const handleRateGame = async (gameId, stars) => {
    const previousRating = myRatings[gameId] || null;
    try {
      const res = await fetch(`/api/ratings/${encodeURIComponent(gameId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: stars, previousRating })
      });
      if (!res.ok) {
        pushToast('⚠️ Could not save rating right now');
        return;
      }
      const data = await res.json();
      if (data.ratings) setRatingStats(data.ratings);
      if (data.plays) setPlayStats(data.plays);

      const nextMine = { ...myRatings, [gameId]: stars };
      setMyRatings(nextMine);
      try {
        localStorage.setItem(MY_RATINGS_STORAGE_KEY, JSON.stringify(nextMine));
      } catch { /* ignore */ }

      soundEngine.playSparkle();
      const avg = data.rating?.average ? data.rating.average.toFixed(1) : stars.toFixed(1);
      pushToast(`★ Rated ${stars}/5! Community average is now ★ ${avg}`);
    } catch {
      pushToast('⚠️ Network error saving rating');
    }
  };

  const handleSubmitWish = async ({ name, text }) => {
    try {
      const res = await fetch('/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, text })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        pushToast(err.error || 'Could not save wish');
        return;
      }
      const data = await res.json();
      setWishes(data.wishes || []);
      soundEngine.playSparkle();
      sceneRef.current?.launchCelebrationSparkles();
      pushToast('🏮 Wish saved to server & added to the Christmas Wall!');
    } catch {
      pushToast('⚠️ Network error saving wish');
    }
  };

  const handleLightAll = () => {
    const all = new Set(games.map((g) => g.id));
    setVisitedIds(all);
    try {
      localStorage.setItem(VISITED_STORAGE_KEY, JSON.stringify([...all]));
    } catch { /* ignore */ }
    soundEngine.playStarChord();
    sceneRef.current?.launchCelebrationSparkles();
    pushToast(`✦ All ${games.length} ornaments illuminated!`);
  };

  const handleResetVisited = () => {
    setVisitedIds(new Set());
    try {
      localStorage.removeItem(VISITED_STORAGE_KEY);
    } catch { /* ignore */ }
    setDirOpen(false);
    sceneRef.current?.focusOverview();
    pushToast('✦ Your tree lights have been reset');
  };

  const litCount = games.filter((g) => visitedIds.has(g.id)).length;
  const totalGames = games.length || 15;
  const progressPct = Math.round((litCount / totalGames) * 100);

  const hoveredGame = hoverInfo && typeof hoverInfo.ornamentIndex === 'number'
    ? games[hoverInfo.ornamentIndex]
    : null;

  return (
    <div className="app-root">
      {/* Full-Viewport 3D Cozy Brown Home & Christmas Tree */}
      <div className="canvas-wrap">
        <div ref={containerRef} className="scene-container" />
        <div className="scene-vignette" />
      </div>

      {/* Cinematic Opening: Black -> ACM Logo Glow -> SLOP & DROP -> Walk-In */}
      {showIntro && (
        <IntroSequence
          key={introKey}
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          onWalkInStart={handleWalkInStart}
          onComplete={handleIntroComplete}
        />
      )}

      {/* Minimal Floating Warm-Walnut Cinema HUD */}
      {!showIntro && (
        <div className="hud">
          <header className="hud-top">
            <button
              className="hud-brand"
              onClick={handleReplayIntro}
              title="Replay the ACM · Slop & Drop cinematic walk-in"
              style={{ cursor: 'pointer', textAlign: 'left' }}
            >
              <AcmLogo className="hud-brand-logo" id="hud-acm-logo" />
              <span className="hud-brand-divider" />
              <span className="hud-brand-text">
                <SlopDropWordmark size="hud" />
                <span className="hud-brand-sub">{config?.event?.subtitle || 'The Holiday AI Game Tree'}</span>
              </span>
            </button>

            <div className="hud-progress" title="Light up ornaments from bottom to top to charge the Big Star">
              <div className="hud-progress-label">
                <span>✦ STAR POWER</span>
                <span>{litCount} / {totalGames} LIT</span>
              </div>
              <div className="hud-progress-track">
                <div className="hud-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            <div className="hud-actions">
              <button className="hud-btn hud-btn--gold" onClick={handleClimbNext}>
                <span>{litCount >= totalGames ? 'Big Star' : 'Climb Next'}</span>
                {litCount >= totalGames ? <Star size={14} /> : <ArrowUp size={14} />}
              </button>
              <button className="hud-btn" onClick={handleRandomGame} title="Play a random participant game">
                <Shuffle size={14} />
                <span>Random</span>
              </button>
              <button className="hud-btn" onClick={() => setDirOpen(true)} title="Browse all 15 games">
                <List size={14} />
                <span>All {totalGames}</span>
              </button>
              <button
                className="hud-btn hud-btn--icon"
                onClick={handleReplayIntro}
                title="Replay intro walk-in"
                aria-label="Replay intro walk-in"
              >
                <RotateCcw size={15} />
              </button>
              <button
                className={`hud-btn hud-btn--icon ${soundOn ? 'hud-btn--active' : ''}`}
                onClick={handleToggleSound}
                title={soundOn ? 'Mute audio' : 'Enable fireplace & chimes'}
                aria-label="Toggle audio"
              >
                {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>
            </div>
          </header>

          {/* Bottom Floating Room Camera Dock */}
          <div className="hud-bottom">
            <div className="hud-hint">
              Drag to look 360° · WASD to walk · Scroll to zoom · Click ornaments, fireplace, candles, lamp, cocoa, gifts &amp; window
            </div>
            <nav className="camera-dock" aria-label="Living room camera presets">
              <button
                className={`cam-btn ${activeCam === 'fireplace' ? 'active' : ''}`}
                onClick={() => {
                  setActiveCam('fireplace');
                  sceneRef.current?.focusFireplace();
                }}
              >
                <Flame size={14} />
                <span>Fireplace</span>
              </button>
              <button
                className={`cam-btn ${activeCam === 'base' ? 'active' : ''}`}
                onClick={() => {
                  setActiveCam('base');
                  sceneRef.current?.focusBase();
                }}
              >
                <span>Base (#01)</span>
              </button>
              <button
                className={`cam-btn ${activeCam === 'overview' ? 'active' : ''}`}
                onClick={() => {
                  setActiveCam('overview');
                  sceneRef.current?.focusOverview();
                }}
              >
                <TreePine size={14} />
                <span>Full Tree</span>
              </button>
              <button
                className={`cam-btn ${activeCam === 'star' ? 'active' : ''}`}
                onClick={handleOpenStar}
              >
                <Sparkles size={14} />
                <span>The Star</span>
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* 3D-Projected Hover Tooltip Card */}
      {hoverInfo && !modalOpenRef.current && (
        <div
          className="hover-card"
          style={{
            left: `${Math.max(145, Math.min(window.innerWidth - 145, hoverInfo.screen.x))}px`,
            top: `${Math.max(135, Math.min(window.innerHeight - 105, hoverInfo.screen.y))}px`
          }}
        >
          {hoverInfo.isStar ? (
            <>
              <div className="hover-card-header">
                <span className="hover-card-dot" style={{ background: '#f5d27a' }} />
                <span className="hover-card-title">The Christmas Star</span>
              </div>
              <div className="hover-card-meta">
                <span className="hover-card-author">ACM · Slop &amp; Drop Summit</span>
                <span className="hover-card-plays">✦ Finale</span>
              </div>
              <div className="hover-card-tagline">
                Meet Santa, leave a live wish on our wall, and celebrate all {totalGames} builders!
              </div>
              <div className="hover-card-hint">Click star to open finale ✦</div>
            </>
          ) : hoverInfo.type === 'env' ? (
            <>
              <div className="hover-card-header">
                <span className="hover-card-dot" style={{ background: '#f0b860' }} />
                <span className="hover-card-title">{hoverInfo.title}</span>
              </div>
              <div className="hover-card-meta">
                <span className="hover-card-author">{hoverInfo.subtitle}</span>
                <span className="hover-card-plays">Room Object</span>
              </div>
              <div className="hover-card-hint">{hoverInfo.hint}</div>
            </>
          ) : hoveredGame ? (
            <>
              <div className="hover-card-header">
                <span className="hover-card-dot" style={{ background: hoveredGame.accent || '#d99b26' }} />
                <span className="hover-card-title">{hoveredGame.title}</span>
              </div>
              <div className="hover-card-meta">
                <span className="hover-card-author">
                  #{String(hoverInfo.ornamentIndex + 1).padStart(2, '0')} · {hoveredGame.creator}
                </span>
                <span className="hover-card-plays">
                  {ratingStats[hoveredGame.id]?.count > 0
                    ? `★ ${ratingStats[hoveredGame.id].average.toFixed(1)} (${ratingStats[hoveredGame.id].count}) · `
                    : ''}
                  {playStats[hoveredGame.id] || 0} plays
                </span>
              </div>
              <div className="hover-card-tagline">{hoveredGame.tagline}</div>
              <div className="hover-card-hint">
                {visitedIds.has(hoveredGame.id) ? '✓ Lit · Click to play again ▶' : 'Click ornament to play ▶'}
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* All 15 Games Directory Drawer */}
      <DirectoryDrawer
        open={dirOpen}
        games={games}
        visitedIds={visitedIds}
        playStats={playStats}
        ratingStats={ratingStats}
        onClose={() => setDirOpen(false)}
        onSelectGame={openGameAtIndex}
        onResetVisited={handleResetVisited}
      />

      {/* Playable Game Modal */}
      {activeGameIdx >= 0 && games[activeGameIdx] && (
        <GameModal
          game={games[activeGameIdx]}
          index={activeGameIdx}
          total={games.length}
          isVisited={visitedIds.has(games[activeGameIdx].id)}
          playCount={playStats[games[activeGameIdx].id] || 0}
          ratingInfo={ratingStats[games[activeGameIdx].id]}
          userRating={myRatings[games[activeGameIdx].id] || 0}
          onClose={() => setActiveGameIdx(-1)}
          onPrev={() => activeGameIdx > 0 && openGameAtIndex(activeGameIdx - 1)}
          onNext={() => activeGameIdx < games.length - 1 && openGameAtIndex(activeGameIdx + 1)}
          onReachStar={handleOpenStar}
          onLaunchPlay={handleLaunchPlay}
          onRateGame={handleRateGame}
          onPlayingChange={setIsGamePlaying}
        />
      )}

      {/* Restructured Big Star Finale Modal with Cozy Santa on the Left & Live Backend Wish Wall */}
      <StarFinaleModal
        open={starOpen}
        config={config}
        games={games}
        visitedIds={visitedIds}
        playStats={playStats}
        ratingStats={ratingStats}
        wishes={wishes}
        wishesLoading={wishesLoading}
        musicPlaying={musicPlaying}
        onClose={handleCloseStar}
        onToggleMusic={handleToggleMusic}
        onLaunchFireworks={() => {
          sceneRef.current?.launchCelebrationSparkles();
        }}
        onLightAll={handleLightAll}
        onSubmitWish={handleSubmitWish}
        onSelectGame={openGameAtIndex}
        onPullFortune={() => {
          soundEngine.playSparkle();
          sceneRef.current?.launchCelebrationSparkles();
        }}
      />

      {/* Toast Notifications */}
      {toast && (
        <div className="toast-container" role="status" aria-live="polite">
          <div className="toast">{toast}</div>
        </div>
      )}
    </div>
  );
}
