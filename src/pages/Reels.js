import React, { useEffect, useMemo, useRef, useState } from 'react';
import './Reels.css';

function useSessionId() {
  return useMemo(() => {
    const s = localStorage.getItem('reels_sid') || Math.random().toString(36).slice(2);
    localStorage.setItem('reels_sid', s);
    return s;
  }, []);
}

export default function Reels() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const sid = useSessionId();
  const videoRefs = useRef({});

  async function load(p = 1) {
    setLoading(true);
    try {
      const res = await fetch(`/api/reels?page=${p}&limit=6`, { headers: { 'x-session-id': sid } });
      const data = await res.json();
      setItems((prev) => (p === 1 ? data.items : [...prev, ...data.items]));
      setPage(data.page);
    } catch {}
    setLoading(false);
  }

  useEffect(() => { load(1); }, []); // eslint-disable-line

  // Autoplay videos in view (muted)
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target;
        if (!video) return;
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    }, { threshold: 0.6 });
    const nodes = Object.values(videoRefs.current);
    nodes.forEach((v) => v && observer.observe(v));
    return () => { nodes.forEach((v) => v && observer.unobserve(v)); observer.disconnect(); };
  }, [items]);

  async function toggleLike(id) {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, isLiked: !x.isLiked, likes: x.isLiked ? x.likes - 1 : x.likes + 1 } : x)));
    await fetch(`/api/reels/${id}/like`, { method: 'POST', headers: { 'x-session-id': sid } });
  }
  async function toggleSave(id) {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, isSaved: !x.isSaved } : x)));
    await fetch(`/api/reels/${id}/save`, { method: 'POST', headers: { 'x-session-id': sid } });
  }

  return (
    <div className="reels-page">
      {items.map((r) => (
        <div className="reel-view" key={r.id}>
          <video
            ref={(node) => (videoRefs.current[r.id] = node)}
            className="reel-video-el"
            src={r.videoUrl}
            poster={r.thumbnailUrl}
            loop
            muted
            playsInline
            preload="metadata"
            controls={false}
          />
          <div className="reel-actions-right">
            <button className="fab-btn" onClick={() => toggleLike(r.id)} aria-label="Like">
              <i className={`fas ${r.isLiked ? 'fa-heart' : 'fa-heart'}`} style={{ color: r.isLiked ? '#ff4e6a' : '#fff' }}></i>
            </button>
            <div className="fab-count">{r.likes}</div>
            <button className="fab-btn" onClick={() => toggleSave(r.id)} aria-label="Save">
              <i className={`fas ${r.isSaved ? 'fa-bookmark' : 'fa-bookmark'}`} style={{ color: r.isSaved ? '#7c5cff' : '#fff' }}></i>
            </button>
          </div>
          <div className="reel-overlay">
            <img className="reel-avatar-sm" src={r.user?.avatar} alt={r.user?.username} />
            <div className="reel-meta">
              <div className="reel-username">@{r.user?.username}</div>
              <div className="reel-caption">{r.caption}</div>
            </div>
          </div>
        </div>
      ))}
      <button className="btn reels-loadmore" disabled={loading} onClick={() => load(page + 1)}>{loading ? 'Loading…' : 'Load more'}</button>
    </div>
  );
}


