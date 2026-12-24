import React, { useState } from 'react';
import { Music, Sparkles, Star, Send, Shuffle, Trophy, X, MessageSquareHeart } from 'lucide-react';
import SantaArt from './SantaArt.jsx';

function formatRelativeTime(iso) {
  if (!iso) return 'Just now';
  try {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 45) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return new Date(iso).toLocaleDateString();
  } catch {
    return '';
  }
}

export default function StarFinaleModal({
  open,
  config,
  games,
  visitedIds,
  playStats,
  ratingStats = {},
  wishes,
  wishesLoading,
  musicPlaying,
  onClose,
  onToggleMusic,
  onLaunchFireworks,
  onLightAll,
  onSubmitWish,
  onSelectGame,
  onPullFortune
}) {
  const [activeTab, setActiveTab] = useState('celebrate');
  const [fortune, setFortune] = useState(
    'Pull a holiday fortune from Santa’s Slop & Drop sack!'
  );
  const [wishName, setWishName] = useState('');
  const [wishText, setWishText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const sf = config?.starFinale || {};
  const total = games.length;
  const litCount = games.filter((g) => visitedIds.has(g.id)).length;
  const pct = total ? Math.round((litCount / total) * 100) : 0;

  const handleFortune = () => {
    const pool = sf.wishes || ['Merry Christmas from ACM & Slop & Drop!'];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setFortune(`“${pick}”`);
    if (onPullFortune) onPullFortune();
  };

  const handleWishSubmit = async (e) => {
    e.preventDefault();
    const trimmed = wishText.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onSubmitWish({ name: wishName.trim(), text: trimmed });
      setWishText('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      style={{ background: 'rgba(6, 4, 3, 0.56)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="star-modal-card" role="dialog" aria-modal="true" aria-labelledby="star-finale-title">
        <button
          className="icon-close-btn"
          style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 10 }}
          onClick={onClose}
          aria-label="Close Big Star Finale"
        >
          <X size={16} />
        </button>

        {/* LEFT COLUMN: Cozy Fireside Santa Claus + Star Power + Holiday Controls */}
        <div className="star-left-col">
          <SantaArt />

          <p className="santa-quote">
            “{sf.santaGreeting || 'Ho, ho, ho! Welcome to the summit of the ACM Slop & Drop Christmas Tree!'}”
          </p>

          <div className="star-power-badge">
            <span className="star-power-label">
              {pct >= 100 ? '✦ SUPERNOVA CHARGED' : '✦ STAR POWER'}
            </span>
            <span className="star-power-value">
              {litCount} / {total} ({pct}%)
            </span>
          </div>

          <div className="star-quick-actions">
            <button
              className="star-action-btn star-action-btn--primary"
              onClick={onToggleMusic}
            >
              <Music size={15} />
              <span>{musicPlaying ? 'Stop Music Box' : 'Play Christmas Music Box'}</span>
            </button>

            <button className="star-action-btn" onClick={onLaunchFireworks}>
              <Sparkles size={15} />
              <span>Launch Celebration Sparkles</span>
            </button>

            {litCount < total && (
              <button className="star-action-btn" onClick={onLightAll}>
                <Star size={15} />
                <span>Light Up All {total} Ornaments</span>
              </button>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Structured Holiday Message, Server Wish Wall & Hall of Fame */}
        <div className="star-right-col">
          <div className="star-header">
            <div className="star-eyebrow">ACM PRESENTS · SLOP &amp; DROP FINALE</div>
            <h2 className="star-title" id="star-finale-title">
              {sf.title || 'Merry Christmas from ACM & Slop & Drop!'}
            </h2>
            <p className="star-message">{sf.message}</p>
          </div>

          <div className="star-tabs" role="tablist">
            <button
              role="tab"
              aria-selected={activeTab === 'celebrate'}
              className={`star-tab-btn ${activeTab === 'celebrate' ? 'active' : ''}`}
              onClick={() => setActiveTab('celebrate')}
            >
              <MessageSquareHeart size={14} />
              <span>Wishes &amp; Wall ({wishes.length})</span>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'credits'}
              className={`star-tab-btn ${activeTab === 'credits' ? 'active' : ''}`}
              onClick={() => setActiveTab('credits')}
            >
              <Trophy size={14} />
              <span>Creators Hall of Fame ({total})</span>
            </button>
          </div>

          {activeTab === 'celebrate' ? (
            <>
              {/* Santa's Dev Fortune */}
              <div className="star-card star-fortune">
                <div className="star-card-head">
                  <span className="star-card-title">🎁 Santa’s Dev Fortune</span>
                  <button className="fortune-btn" onClick={handleFortune}>
                    <Shuffle size={13} />
                    <span>Pull Fortune</span>
                  </button>
                </div>
                <p className="fortune-text">{fortune}</p>
              </div>

              {/* Real Backend-Persisted Shared Wish Wall */}
              <div className="star-card wish-wall">
                <div className="wish-wall-header">
                  <span className="star-card-title">🏮 Community Christmas Wish Wall</span>
                  <span className="server-badge" title="Saved persistently in our Express backend database">
                    <span className="server-dot" />
                    <span>Live Backend Synced</span>
                  </span>
                </div>

                <form className="wish-form" onSubmit={handleWishSubmit}>
                  <div className="wish-input-row">
                    <input
                      className="wish-input"
                      type="text"
                      maxLength={28}
                      placeholder="Your name (optional)"
                      value={wishName}
                      onChange={(e) => setWishName(e.target.value)}
                      style={{ flex: '0 1 155px' }}
                    />
                    <input
                      className="wish-input"
                      type="text"
                      maxLength={160}
                      placeholder="Write a Christmas wish for the ACM Slop & Drop builders..."
                      value={wishText}
                      onChange={(e) => setWishText(e.target.value)}
                      required
                      style={{ flex: '1 1 220px' }}
                    />
                    <button className="wish-submit-btn" type="submit" disabled={submitting}>
                      <Send size={14} />
                      <span>{submitting ? 'Saving...' : 'Post'}</span>
                    </button>
                  </div>
                </form>

                <div className="wish-list">
                  {wishesLoading ? (
                    <div className="wish-empty">Loading community wishes from server...</div>
                  ) : wishes.length === 0 ? (
                    <div className="wish-empty">Be the first to leave a Christmas wish!</div>
                  ) : (
                    wishes.map((w) => (
                      <div className="wish-item" key={w.id}>
                        <div className="wish-item-head">
                          <span className="wish-author">{w.name}</span>
                          <span className="wish-time">{formatRelativeTime(w.createdAt)}</span>
                        </div>
                        <p className="wish-text">{w.text}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="star-card hall-of-fame">
              <div className="star-card-head">
                <span className="star-card-title">🏆 All {total} Slop &amp; Drop Creators</span>
                <span className="wish-time">Click any card to fly to their ornament</span>
              </div>
              <div className="hof-grid">
                {games.map((g, idx) => (
                  <button
                    className="hof-card"
                    key={g.id}
                    onClick={() => onSelectGame(idx)}
                  >
                    <span
                      className="hof-dot"
                      style={{ background: g.accent || '#d99b26' }}
                    />
                    <span className="hof-info">
                      <span className="hof-creator">
                        #{String(idx + 1).padStart(2, '0')} · {g.creator}
                      </span>
                      <span className="hof-game">{g.title}</span>
                    </span>
                    <span className="hof-plays">
                      {ratingStats[g.id]?.count > 0
                        ? `★ ${ratingStats[g.id].average.toFixed(1)} · `
                        : ''}
                      {playStats[g.id] || 0} plays
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
