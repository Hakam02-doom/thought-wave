import React, { useEffect, useMemo, useState } from 'react';
import './ReelsDemo.css';

function formatNum(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return String(n);
}

export default function ReelsDemo() {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const sid = useMemo(() => {
    const s = localStorage.getItem('reels_sid') || Math.random().toString(36).slice(2);
    localStorage.setItem('reels_sid', s);
    return s;
  }, []);

  async function load(p = 1) {
    setLoading(true);
    try {
      const res = await fetch(`/api/reels?page=${p}&limit=6`, { headers: { 'x-session-id': sid } });
      const data = await res.json();
      setItems((prev) => (p === 1 ? data.items : [...prev, ...data.items]));
      setPage(data.page);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(1); }, []); // eslint-disable-line

  async function toggleLike(id) {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, isLiked: !x.isLiked, likes: x.isLiked ? x.likes - 1 : x.likes + 1 } : x)));
    await fetch(`/api/reels/${id}/like`, { method: 'POST', headers: { 'x-session-id': sid } });
  }
  async function toggleSave(id) {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, isSaved: !x.isSaved } : x)));
    await fetch(`/api/reels/${id}/save`, { method: 'POST', headers: { 'x-session-id': sid } });
  }

  return (
    <div className="reels-demo">
      {items.map((r) => (
        <div className="reel-card" key={r.id}>
          <div className="reel-header">
            <img className="reel-avatar" src={r.user?.avatar} alt={r.user?.username} />
            <div className="reel-username">@{r.user?.username}</div>
          </div>
          <video className="reel-video" src={r.videoUrl} poster={r.thumbnailUrl} controls playsInline />
          <div className="reel-caption">{r.caption}</div>
          <div className="reel-actions">
            <button className="btn primary" onClick={() => toggleLike(r.id)}>{r.isLiked ? '♥ Liked' : '♡ Like'}</button>
            <button className="btn" onClick={() => toggleSave(r.id)}>{r.isSaved ? 'Saved' : 'Save'}</button>
            <div className="metrics">
              {formatNum(r.likes)} likes · {formatNum(r.views)} views
            </div>
          </div>
        </div>
      ))}
      <button className="btn load-more" disabled={loading} onClick={() => load(page + 1)}>{loading ? 'Loading…' : 'Load more'}</button>
    </div>
  );
}


