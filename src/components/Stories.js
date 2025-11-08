import React, { useEffect, useMemo, useRef, useState } from 'react';
import './Stories.css';
import { apiGet, apiPost } from '../lib/api';

function useMe() {
  try { return JSON.parse(localStorage.getItem('tw_user') || '{}'); } catch { return {}; }
}

export default function Stories() {
  const me = useMe();
  const [stories, setStories] = useState([]); // flat list
  const [openUserId, setOpenUserId] = useState(null);
  const [userStories, setUserStories] = useState([]);
  const [index, setIndex] = useState(0);
  const barRef = useRef(null);
  const tRef = useRef(null);

  const grouped = useMemo(() => {
    const byUser = new Map();
    stories.forEach(s => {
      if (!byUser.has(s.userId)) byUser.set(s.userId, []);
      byUser.get(s.userId).push(s);
    });
    // latest first
    return Array.from(byUser.values()).map(list => {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return list;
    }).sort((a, b) => new Date(b[0].createdAt) - new Date(a[0].createdAt));
  }, [stories]);

  useEffect(() => {
    apiGet('/stories').then(setStories).catch(() => {});
  }, []);

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    try {
      const up = await fetch('/api/upload', { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('tw_token')}` }, body: form });
      const data = await up.json();
      const mediaType = String(file.type || '').startsWith('video') ? 'video' : 'image';
      const created = await apiPost('/stories', { mediaUrl: data.url, mediaType });
      setStories(prev => [created, ...prev]);
    } catch { /* ignore */ }
  };

  const openViewer = async (userId) => {
    setOpenUserId(userId);
    setIndex(0);
    try {
      const list = await apiGet(`/stories/user/${userId}`);
      setUserStories(list);
      if (list[0]) apiPost(`/stories/${list[0].id}/view`, {});
      startProgress();
    } catch { setUserStories([]); }
  };

  const startProgress = () => {
    clearInterval(tRef.current);
    if (!barRef.current) return;
    barRef.current.style.width = '0%';
    let p = 0;
    tRef.current = setInterval(() => {
      p += 1.5; // ~3.3s full
      if (barRef.current) barRef.current.style.width = `${Math.min(100, p)}%`;
      if (p >= 100) { next(); }
    }, 50);
  };

  const closeViewer = () => {
    clearInterval(tRef.current);
    setOpenUserId(null);
    setUserStories([]);
    setIndex(0);
  };

  const next = () => {
    const i = index + 1;
    if (i >= userStories.length) return closeViewer();
    setIndex(i);
    apiPost(`/stories/${userStories[i].id}/view`, {});
    startProgress();
  };
  const prev = () => {
    const i = Math.max(0, index - 1);
    setIndex(i);
    startProgress();
  };

  return (
    <>
      <div className="stories-row">
        <label className="story-item" title="Add to your story" style={{ cursor: 'pointer' }}>
          <div className="story-ring">
            <div className="story-inner story-you">
              {me?.avatarUrl ? <img src={me.avatarUrl} alt="you" /> : <i className="fas fa-camera" style={{ color: '#8b5cf6' }} />}
            </div>
          </div>
          <div className="story-label">You</div>
          <input type="file" accept="image/*,video/*" onChange={onUpload} style={{ display: 'none' }} />
        </label>
        {grouped.map(list => {
          const s = list[0];
          return (
            <button key={s.id} className="story-item" onClick={() => openViewer(s.userId)}>
              <div className="story-ring">
                <div className="story-inner">
                  <img src={s.user?.avatarUrl || 'https://i.pravatar.cc/150?img=14'} alt={s.user?.name || s.userId} />
                </div>
              </div>
              <div className="story-label">{s.user?.name?.split(' ')?.[0] || 'User'}</div>
            </button>
          );
        })}
      </div>

      {openUserId && (
        <div className="stories-modal" onClick={closeViewer}>
          <div className="stories-frame" onClick={(e) => e.stopPropagation()}>
            <div className="stories-bar"><div ref={barRef} className="stories-bar-fill" /></div>
            <button className="stories-close" onClick={closeViewer}><i className="fas fa-times" /></button>
            <div className="stories-viewport" onClick={next} onContextMenu={(e) => { e.preventDefault(); prev(); }}>
              {userStories[index]?.mediaType === 'video'
                ? <video src={userStories[index]?.mediaUrl} autoPlay muted controls={false} />
                : <img src={userStories[index]?.mediaUrl} alt="" />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}


