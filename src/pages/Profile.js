import React, { useState } from 'react';
import './Profile.css';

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

  const gallery = [
    { id: 1, src: '', placeholder: true },
    { id: 2, src: 'https://images.unsplash.com/photo-1520975894738-36a2488af5bf?w=800&auto=format&fit=crop&q=60' },
    { id: 3, src: 'https://images.unsplash.com/photo-1526178615093-564f1a1a0bb6?w=800&auto=format&fit=crop&q=60' },
    { id: 4, src: 'https://images.unsplash.com/photo-1580892475657-c68d5a3f0a2c?w=800&auto=format&fit=crop&q=60' },
    { id: 5, src: 'https://images.unsplash.com/photo-1494173853739-c21f58b16055?w=800&auto=format&fit=crop&q=60' },
    { id: 6, src: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=800&auto=format&fit=crop&q=60' },
    { id: 7, src: 'https://images.unsplash.com/photo-1532635223-6a9b3d4f3f90?w=800&auto=format&fit=crop&q=60' },
  ];

  return (
    <main className="profile-container">
      <section className="profile-header">
        <div className="profile-top">
          <img
            className="profile-avatar-lg"
            src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=60"
            alt="Sarah Johnson"
          />
          <div className="profile-info">
            <h1 className="profile-name">Sarah Johnson</h1>
            <div className="profile-bio">
              Vintage enthusiast <span className="dot">|</span> Memory collector <span className="dot">|</span> Nostalgia lover
            </div>
            <div className="profile-meta">
              <span className="meta-item"><i className="fas fa-map-marker-alt"></i> Central Park,NYC</span>
              <span className="meta-dot">•</span>
              <span className="meta-item"><i className="far fa-calendar"></i> May 15,2024</span>
            </div>
          </div>
        </div>

        <div className="profile-stats">
          <Stat value="156" label="Post" />
          <Stat value="892" label="Followers" />
          <Stat value="421" label="Following" />
        </div>
      </section>

      <section className="profile-achievements">
        <h3 className="section-heading">Achievements</h3>
        <div className="badges-row">
          {['fa-camera', 'fa-palette', 'fa-brain', 'fa-gamepad', 'fa-compass'].map((icon, idx) => (
            <span key={idx} className="badge-emoji"><i className={`fas ${icon}`}></i></span>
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


