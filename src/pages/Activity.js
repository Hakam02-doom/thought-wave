import React, { useEffect, useMemo, useState } from 'react';
import './Activity.css';
import { apiGet } from '../lib/api';
import getSocket from '../lib/socket';

const TABS = ['Recent', 'Saved', 'Badges'];

const ACTIVITIES = [];

function Activity() {
  const [activeTab, setActiveTab] = useState('Recent');
  const [activities, setActivities] = useState(ACTIVITIES);

  function formatRelativeTime(input) {
    const date = new Date(input);
    if (Number.isNaN(date.getTime())) return '';
    const diffMs = Date.now() - date.getTime();
    const sec = Math.floor(diffMs / 1000);
    if (sec < 5) return 'just now';
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hrs = Math.floor(min / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  useEffect(() => {
    let mounted = true;
    apiGet('/activities')
      .then((data) => {
        if (!mounted) return;
        const normalized = data.map((a) => {
          const userFromApi = a.user || null;
          const derivedAvatar =
            userFromApi?.avatar ||
            (userFromApi?.id ? `https://i.pravatar.cc/64?u=${userFromApi.id}` : '');
          const user = userFromApi
            ? { name: userFromApi.name || 'User', avatar: derivedAvatar }
            : { name: 'System', avatar: '' };
          return {
            id: a.id,
            tab: a.type === 'badge' ? 'Badges' : 'Recent',
            user,
            text: a.text,
            time: formatRelativeTime(a.createdAt),
            icon:
              a.type === 'comment'
                ? 'fa-comment-dots'
                : a.type === 'badge'
                ? 'fa-award'
                : 'fa-camera',
          };
        });
        setActivities(normalized);
      })
      .catch(() => {});
    const socket = getSocket();
    socket.on('notification:new', (n) => {
      const socketUser =
        n.user
          ? { name: n.user.name || 'User', avatar: n.user.avatar || (n.user.id ? `https://i.pravatar.cc/64?u=${n.user.id}` : '') }
          : n.userId
          ? { name: `User ${n.userId}`, avatar: `https://i.pravatar.cc/64?u=${n.userId}` }
          : { name: 'System', avatar: '' };
      setActivities((prev) => [
        {
          id: Date.now(),
          tab: n.type === 'badge' ? 'Badges' : 'Recent',
          user: socketUser,
          text: n.type === 'follow' ? 'You have a new follower' : 'New notification',
          time: formatRelativeTime(Date.now()),
          icon: 'fa-bell',
        },
        ...prev,
      ]);
    });
    return () => { mounted = false; };
  }, []);

  const list = useMemo(
    () => activities.filter((a) => a.tab === activeTab),
    [activeTab, activities]
  );

  return (
    <main className="activity-container">
      <section className="activity-hero">
        <h1 className="activity-title">Your Activity</h1>
        <p className="activity-subtitle">
          Join groups that shares your passions and interests. Connect with like-minded people and
          build lasting Friendships
        </p>
      </section>

      <div className="activity-tabs">
        {TABS.map((tab) => (
          <button
            key={tab}
            className={`tab-pill ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <section className="activity-list">
        {list.map((item) => (
          <div key={item.id} className="activity-card">
            <div className="activity-left">
              <div className="avatar">
                {item.user.avatar ? (
                  <img src={item.user.avatar} alt={item.user.name} />
                ) : (
                  <div className="avatar-placeholder">
                    <i className="fas fa-user"></i>
                  </div>
                )}
              </div>
              <div className="activity-info">
                <div className="activity-text">
                  <span className="user-name">{item.user.name}</span> {item.text}
                </div>
                <div className="activity-time">{item.time}</div>
              </div>
            </div>
            <div className="activity-right">
              <div className="icon-pill">
                <i className={`fas ${item.icon}`}></i>
              </div>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}

export default Activity;


