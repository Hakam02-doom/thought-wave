import React, { useEffect, useMemo, useState } from 'react';
import './Activity.css';
import { apiGet } from '../lib/api';

const TABS = ['Recent', 'Saved', 'Badges'];

const ACTIVITIES = [
  {
    id: 1,
    tab: 'Recent',
    user: { name: 'Emma Thompson', avatar: 'https://i.pravatar.cc/64?img=12' },
    text: 'liked your post “Vintage Camera Collections”',
    time: '12 hours ago',
    icon: 'fa-camera',
  },
  {
    id: 2,
    tab: 'Recent',
    user: { name: 'Emma Thompson', avatar: 'https://i.pravatar.cc/64?img=12' },
    text: 'commented on “Vintage Camera Collections”',
    time: '12 hours ago',
    icon: 'fa-comment-dots',
  },
  {
    id: 3,
    tab: 'Recent',
    user: { name: 'Emma Joseph', avatar: '' },
    text: 'liked your post “Vintage Camera Collections”',
    time: '3 hours ago',
    icon: 'fa-camera',
  },
  {
    id: 4,
    tab: 'Badges',
    user: { name: 'You', avatar: 'https://i.pravatar.cc/64?img=68' },
    text: 'You earned the “Memory keeper” badge',
    time: '12 hours ago',
    icon: 'fa-award',
  },
  {
    id: 5,
    tab: 'Recent',
    user: { name: 'Emma Thompson', avatar: 'https://i.pravatar.cc/64?img=12' },
    text: 'liked your post “Vintage Camera Collections”',
    time: '12 hours ago',
    icon: 'fa-camera',
  },
];

function Activity() {
  const [activeTab, setActiveTab] = useState('Recent');
  const [activities, setActivities] = useState(ACTIVITIES);

  useEffect(() => {
    let mounted = true;
    apiGet('/activities')
      .then((data) => {
        if (!mounted) return;
        const normalized = data.map((a) => ({
          id: a.id,
          tab: a.type === 'badge' ? 'Badges' : 'Recent',
          user: { name: 'System', avatar: '' },
          text: a.text,
          time: 'just now',
          icon: a.type === 'comment' ? 'fa-comment-dots' : a.type === 'badge' ? 'fa-award' : 'fa-camera'
        }));
        setActivities(normalized);
      })
      .catch(() => {});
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


