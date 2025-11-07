import React, { useEffect, useState } from 'react';
import './Profile.css';
import { apiGet } from '../lib/api';

function Stat({ value, label }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function Profile() {
  const [activeTab, setActiveTab] = useState('Post');
  const [profile, setProfile] = useState(null);
  const gallery = profile?.gallery?.map((g) => ({ id: g.id, src: g.imageUrl || '', placeholder: !g.imageUrl })) || [
    { id: 1, src: '', placeholder: true }
  ];

  useEffect(() => {
    apiGet('/profile').then(setProfile).catch(() => {});
  }, []);

  return (
    <main className="profile-container">
      <section className="profile-header">
        <div className="profile-top">
          <img className="profile-avatar-lg" src={profile?.user?.avatarUrl || 'https://i.pravatar.cc/150?img=12'} alt={profile?.user?.name || 'User'} />
          <div className="profile-info">
            <h1 className="profile-name">{profile?.user?.name || 'Sarah Johnson'}</h1>
            <div className="profile-bio">
              {profile?.user?.bio || 'Vintage enthusiast | Memory collector | Nostalgia lover'}
            </div>
            <div className="profile-meta">
              <span className="meta-item"><i className="fas fa-map-marker-alt"></i> {profile?.user?.location || 'Central Park,NYC'}</span>
              <span className="meta-dot">•</span>
              <span className="meta-item"><i className="far fa-calendar"></i> May 15,2024</span>
            </div>
          </div>
        </div>

        <div className="profile-stats">
          <Stat value={String(profile?.counts?.posts ?? 156)} label="Post" />
          <Stat value={String(profile?.counts?.followers ?? 892)} label="Followers" />
          <Stat value={String(profile?.counts?.following ?? 421)} label="Following" />
        </div>
      </section>

      <section className="profile-achievements">
        <h3 className="section-heading">Achievements</h3>
        <div className="badges-row">
          {(profile?.achievements || [
            { id: 1, icon: 'fa-camera' },
            { id: 2, icon: 'fa-palette' },
            { id: 3, icon: 'fa-brain' }
          ]).map((a) => (
            <span key={a.id} className="badge-emoji"><i className={`fas ${a.icon}`}></i></span>
          ))}
        </div>
      </section>

      <div className="profile-tabs">
        {['Post', 'Memories', 'Groups'].map((t) => (
          <button
            key={t}
            className={`p-tab ${activeTab === t ? 'active' : ''}`}
            onClick={() => setActiveTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <section className="profile-gallery">
        {gallery.map((g, idx) => {
          if (idx === 0) {
            return (
              <div key="new-post" className="new-post-tile">
                <div className="np-icon"><i className="fas fa-camera"></i></div>
                <div className="np-text">New post</div>
              </div>
            );
          }
          return (
            <div key={g.id} className="gallery-item">
              {g.src ? (
                <img src={g.src} alt="" />
              ) : (
                <div className="gallery-ph" />
              )}
            </div>
          );
        })}
      </section>
    </main>
  );
}

export default Profile;


