import React, { useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, Maximize2, Play, RotateCcw, X, ChevronUp, ChevronDown, Flame, Github } from 'lucide-react';

export default function GameModal({
  game,
  index,
  total,
  isVisited,
  playCount,
  onClose,
  onPrev,
  onNext,
  onReachStar,
  onLaunchPlay
}) {
  const [playing, setPlaying] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const iframeRef = useRef(null);

  useEffect(() => {
    setPlaying(false);
    setIframeKey(0);
  }, [game?.id]);

  if (!game) return null;

  const handlePlay = () => {
    setPlaying(true);
    if (onLaunchPlay) onLaunchPlay(game.id);
  };

  const handleFullscreen = () => {
    const el = iframeRef.current;
    if (el && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  const accent = game.accent || '#d99b26';

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="game-modal-card" role="dialog" aria-modal="true" aria-labelledby="gm-heading">
        {/* Top Bar */}
        <div className="gm-topbar">
          <div className="gm-title-group">
            <div
              className="gm-accent-orb"
              style={{
                background: `radial-gradient(circle at 32% 28%, #fffdf8 0%, ${accent} 40%, #140a0d 100%)`,
                boxShadow: `0 0 18px ${accent}88`
              }}
            />
            <div>
              <h2 className="gm-title" id="gm-heading">{game.title}</h2>
              <div className="gm-creator">
                #{String(index + 1).padStart(2, '0')} · Tier {game.tier || 1} · Crafted by {game.creator}
                {isVisited ? ' · ✓ Lit' : ''}
              </div>
            </div>
          </div>

          <div className="gm-topbar-right">
            <span className="gm-plays-badge" title="Total global plays recorded on server">
              <Flame size={13} />
              <span>{playCount || 0} plays</span>
            </span>

            <div className="gm-actions">
              {playing && (
                <>
                  <button
                    className="gm-action-btn"
                    onClick={() => setIframeKey((k) => k + 1)}
                    title="Restart game"
                  >
                    <RotateCcw size={13} />
                    <span>Restart</span>
                  </button>
                  <button
                    className="gm-action-btn"
                    onClick={handleFullscreen}
                    title="Fullscreen"
                  >
                    <Maximize2 size={13} />
                    <span>Fullscreen</span>
                  </button>
                </>
              )}
              {game.repoUrl && (
                <a
                  className="gm-action-btn"
                  href={game.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="View source on GitHub"
                >
                  <Github size={13} />
                  <span>GitHub</span>
                </a>
              )}
              <a
                className="gm-action-btn"
                href={game.url}
                target="_blank"
                rel="noopener noreferrer"
                title={game.downloadable ? 'Download Windows build' : 'Open game in a new tab'}
              >
                {game.downloadable ? <Download size={13} /> : <ExternalLink size={13} />}
                <span>{game.downloadable ? 'Download' : 'New Tab'}</span>
              </a>
              <button className="icon-close-btn" onClick={onClose} aria-label="Close game">
                <X size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Preview OR Live Playable Stage */}
        {!playing ? (
          <div className="gm-preview">
            <div
              className="gm-preview-emblem"
              style={{
                background: `radial-gradient(circle at 32% 28%, #fffdf8 0%, ${accent} 38%, #10080c 100%)`,
                boxShadow: `0 14px 40px rgba(0,0,0,0.6), 0 0 42px ${accent}66`
              }}
            />
            <div className="gm-preview-eyebrow">
              ORNAMENT #{String(index + 1).padStart(2, '0')} OF {total} · ACM SLOP &amp; DROP
            </div>
            <h3 className="gm-preview-title">{game.tagline || game.title}</h3>
            <p className="gm-preview-desc">{game.description}</p>

            <div className="gm-tags">
              {(game.tags || ['AI Game']).map((t) => (
                <span className="gm-tag" key={t}>{t}</span>
              ))}
              {game.controls && <span className="gm-tag">🎮 {game.controls}</span>}
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '8px' }}>
              {game.downloadable ? (
                <>
                  <a
                    className="gm-launch-btn"
                    href={game.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onLaunchPlay && onLaunchPlay(game.id)}
                  >
                    <Download size={16} />
                    <span>Download {game.platform || 'Build'}</span>
                  </a>
                  {game.repoUrl && (
                    <a
                      className="gm-action-btn"
                      style={{ padding: '12px 20px', borderRadius: '999px' }}
                      href={game.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Github size={15} />
                      <span>View on GitHub</span>
                    </a>
                  )}
                </>
              ) : (
                <>
                  <button className="gm-launch-btn" onClick={handlePlay}>
                    <Play size={16} fill="currentColor" />
                    <span>Play Right Here</span>
                  </button>
                  <a
                    className="gm-action-btn"
                    style={{ padding: '12px 20px', borderRadius: '999px' }}
                    href={game.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink size={15} />
                    <span>Open in New Tab</span>
                  </a>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="gm-stage">
            <iframe
              key={`${game.id}-${iframeKey}`}
              ref={iframeRef}
              className="gm-iframe"
              src={game.url}
              title={game.title}
              allow="autoplay; fullscreen; gamepad"
              allowFullScreen
            />
          </div>
        )}

        {/* Footer Bottom-to-Top Navigation */}
        <div className="gm-footer">
          <div className="gm-nav">
            <button
              className="gm-nav-btn"
              onClick={onPrev}
              disabled={index <= 0}
              style={{ opacity: index <= 0 ? 0.42 : 1 }}
            >
              <ChevronDown size={14} />
              <span>Previous</span>
            </button>
          </div>

          <span className="gm-hint">
            {playing
              ? 'Game not embedding cleanly? Use New Tab above.'
              : `Climbing the tree · Ornament ${index + 1} of ${total}`}
          </span>

          <div className="gm-nav">
            {index < total - 1 ? (
              <button className="gm-nav-btn" onClick={onNext}>
                <span>Next Up</span>
                <ChevronUp size={14} />
              </button>
            ) : (
              <button className="gm-nav-btn" onClick={onReachStar}>
                <span>✦ Reach the Big Star</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
