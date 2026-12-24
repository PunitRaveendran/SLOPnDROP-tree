import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';

export default function DirectoryDrawer({
  open,
  games,
  visitedIds,
  playStats,
  ratingStats = {},
  onClose,
  onSelectGame,
  onResetVisited
}) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games
      .map((game, idx) => ({ game, idx }))
      .filter(({ game }) => {
        if (!q) return true;
        return (
          game.title.toLowerCase().includes(q) ||
          game.creator.toLowerCase().includes(q) ||
          (game.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      });
  }, [games, query]);

  if (!open) return null;

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="All Slop & Drop Games">
        <div className="drawer-header">
          <div>
            <h2 className="drawer-title">All {games.length} Games</h2>
            <p className="drawer-sub">Ordered from base ornament (#01) up to the summit</p>
          </div>
          <button className="icon-close-btn drawer-close" onClick={onClose} aria-label="Close directory">
            <X size={16} />
          </button>
        </div>

        <div className="drawer-controls">
          <input
            className="drawer-search"
            type="search"
            placeholder="Search games, creators, or tags..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </div>

        <div className="drawer-list">
          {filtered.map(({ game, idx }) => {
            const isVisited = visitedIds.has(game.id);
            const accent = game.accent || '#d99b26';
            return (
              <button
                key={game.id}
                className={`dir-item ${isVisited ? 'visited' : ''}`}
                onClick={() => onSelectGame(idx)}
              >
                <span
                  className="dir-swatch"
                  style={{
                    background: `radial-gradient(circle at 32% 28%, #fffdf8 0%, ${accent} 42%, #140a0d 100%)`
                  }}
                />
                <span className="dir-info">
                  <span className="dir-title">{game.title}</span>
                  <span className="dir-author">
                    #{String(idx + 1).padStart(2, '0')} · {game.creator}
                  </span>
                </span>
                <span className="dir-meta">
                  <span className="dir-plays">
                    {ratingStats[game.id]?.count > 0
                      ? `★ ${ratingStats[game.id].average.toFixed(1)} · `
                      : ''}
                    {playStats[game.id] || 0} plays
                  </span>
                  <span className="dir-badge">{isVisited ? '✓ Lit' : 'Play'}</span>
                </span>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="wish-empty">No games matched “{query}”.</div>
          )}
        </div>

        <div style={{ paddingTop: '12px', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <button
            className="gm-nav-btn"
            style={{ fontSize: '12px', opacity: 0.78 }}
            onClick={onResetVisited}
          >
            Reset my visited tree lights
          </button>
        </div>
      </aside>
    </div>
  );
}
