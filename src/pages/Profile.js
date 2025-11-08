import React, { useContext, useEffect, useState } from 'react';
import './Profile.css';
import { apiGet, apiPatch, apiPost } from '../lib/api';
import { AuthContext } from '../context/AuthContext';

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
  const { token } = useContext(AuthContext);
  const [edit, setEdit] = useState({ name: '', bio: '', location: '' });
  const [dirty, setDirty] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [following, setFollowing] = useState(false);
  const gallery = profile?.gallery?.map((g) => ({ id: g.id, src: g.imageUrl || '', placeholder: !g.imageUrl })) || [
    { id: 1, src: '', placeholder: true }
  ];

  useEffect(() => {
    if (!token) return;
    apiGet('/profile').then((p) => {
      setProfile(p);
      setEdit({
        name: p?.user?.name || '',
        bio: p?.user?.bio || '',
        location: p?.user?.location || ''
      });
      setDirty(false);
    }).catch(() => {});
  }, [token]);

  const onChangeAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    try {
      const up = await fetch('/api/upload', { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('tw_token')}` }, body: form });
      const data = await up.json();
      const res = await apiPatch('/profile', { avatarUrl: data.url });
      setProfile((p) => ({ ...(p || {}), user: res.user }));
      localStorage.setItem('tw_user', JSON.stringify(res.user));
    } catch {}
  };

  const saveProfile = async () => {
    try {
      const res = await apiPatch('/profile', { name: edit.name, bio: edit.bio, location: edit.location });
      setProfile((p) => ({ ...(p || {}), user: res.user }));
      localStorage.setItem('tw_user', JSON.stringify(res.user));
      setDirty(false);
      setIsEditing(false);
    } catch {}
  };

  const cancelEdit = () => {
    setEdit({
      name: profile?.user?.name || '',
      bio: profile?.user?.bio || '',
      location: profile?.user?.location || ''
    });
    setDirty(false);
    setIsEditing(false);
  };

  const toggleFollow = async () => {
    if (!profile?.user?.id) return;
    const data = await apiPost('/follow/toggle', { userId: profile.user.id }).catch(() => ({}));
    setFollowing(Boolean(data.following));
  };

  const uploadNewPost = async (files) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    const uploads = await Promise.all(list.map(async (file) => {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('tw_token')}` }, body: form });
      const data = await res.json();
      return data.url;
    }));
    const imageUrls = uploads.filter(Boolean);
    if (imageUrls.length) {
      await apiPost('/posts', { text: '', imageUrls }).catch(() => {});
      const refreshed = await apiGet('/profile').catch(() => null);
      if (refreshed) setProfile(refreshed);
    }
  };

  return (
    <main className="profile-container">
      <section className="profile-header">
        <div className="profile-top">
          <div style={{ position: 'relative' }}>
            <img className="profile-avatar-lg" src={profile?.user?.avatarUrl || 'https://i.pravatar.cc/150?img=12'} alt={profile?.user?.name || 'User'} />
            {isEditing && (
              <button onClick={() => document.getElementById('avatar-input').click()} style={{ position: 'absolute', bottom: 6, right: 6, background: '#8b5cf6', color: '#fff', border: 'none', padding: '6px 8px', borderRadius: 6, cursor: 'pointer' }}>
                Change
              </button>
            )}
            <input id="avatar-input" type="file" accept="image/*" onChange={onChangeAvatar} style={{ display: 'none' }} />
          </div>
          <div className="profile-info">
            {!isEditing ? (
              <>
                <h1 className="profile-name">{profile?.user?.name || 'Your name'}</h1>
                <div className="profile-bio">
                  {profile?.user?.bio || 'Set your bio'}
                </div>
                <div className="profile-meta">
                  <span className="meta-item"><i className="fas fa-map-marker-alt"></i> {profile?.user?.location || 'Add location'}</span>
                  <span className="meta-dot">•</span>
                  <span className="meta-item"><i className="far fa-calendar"></i> May 15,2024</span>
                  <button onClick={() => setIsEditing(true)} style={{ marginLeft: 'auto', background: '#e5e7eb', border: 'none', padding: '6px 10px', borderRadius: 8, cursor: 'pointer' }}>
                    Edit
                  </button>
                  {profile?.user?.id && (
                    <button onClick={toggleFollow} style={{ marginLeft: 8, background: '#8b5cf6', color: '#fff', border: 'none', padding: '6px 10px', borderRadius: 8, cursor: 'pointer' }}>
                      {following ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <input
                  value={edit.name}
                  onChange={(e) => { setEdit((x) => ({ ...x, name: e.target.value })); setDirty(true); }}
                  placeholder="Your name"
                  style={{ fontSize: '1.5rem', fontWeight: 800, border: '1px solid #e5e5e5', borderRadius: 8, padding: '6px 10px' }}
                />
                <textarea
                  value={edit.bio}
                  onChange={(e) => { setEdit((x) => ({ ...x, bio: e.target.value })); setDirty(true); }}
                  placeholder="Bio"
                  rows={2}
                  style={{ resize: 'vertical', border: '1px solid #e5e5e5', borderRadius: 8, padding: '8px 10px', marginTop: 6 }}
                />
                <div className="profile-meta" style={{ gap: 8 }}>
                  <span className="meta-item">
                    <i className="fas fa-map-marker-alt"></i>
                    <input
                      value={edit.location}
                      onChange={(e) => { setEdit((x) => ({ ...x, location: e.target.value })); setDirty(true); }}
                      placeholder="Location"
                      style={{ border: '1px solid #e5e5e5', borderRadius: 8, padding: '4px 8px', marginLeft: 6 }}
                    />
                  </span>
                  <span className="meta-dot">•</span>
                  <span className="meta-item"><i className="far fa-calendar"></i> May 15,2024</span>
                  <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                    <button onClick={cancelEdit} style={{ background: '#e5e7eb', border: 'none', padding: '6px 10px', borderRadius: 8, cursor: 'pointer' }}>
                      Cancel
                    </button>
                    <button disabled={!dirty} onClick={saveProfile} style={{ background: '#8b5cf6', color: '#fff', border: 'none', padding: '6px 10px', borderRadius: 8, cursor: dirty ? 'pointer' : 'default', opacity: dirty ? 1 : 0.6 }}>
                      Save
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="profile-stats">
          <Stat value={String(profile?.counts?.posts ?? 0)} label="Post" />
          <Stat value={String(profile?.counts?.followers ?? 0)} label="Followers" />
          <Stat value={String(profile?.counts?.following ?? 0)} label="Following" />
        </div>
      </section>

      <section className="profile-achievements">
        <h3 className="section-heading">Achievements</h3>
        <div className="badges-row">
          {(profile?.achievements || []).map((a) => (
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
              <label key="new-post" className="new-post-tile" style={{ cursor: 'pointer' }}>
                <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => uploadNewPost(e.target.files)} />
                <div className="np-icon"><i className="fas fa-camera"></i></div>
                <div className="np-text">New post</div>
              </label>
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


