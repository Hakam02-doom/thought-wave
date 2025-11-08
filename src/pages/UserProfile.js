import React, { useEffect, useState, useContext } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './Profile.css';
import { apiGet, apiPost } from '../lib/api';
import { AuthContext } from '../context/AuthContext';

function Stat({ value, label }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export default function UserProfile() {
  const { username } = useParams();
  const [profile, setProfile] = useState(null);
  const [following, setFollowing] = useState(false);
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();

  async function fetchProfile() {
    try {
      const p = await apiGet(`/users/${encodeURIComponent(username)}/profile`);
      setProfile(p);
      if (typeof p.isFollowing === 'boolean') setFollowing(p.isFollowing);
    } catch {}
  }

  useEffect(() => {
    let mounted = true;
    if (!username) return;
    fetchProfile();
    return () => { mounted = false; };
  }, [username]);

  const toggleFollow = async () => {
    if (!token || !profile?.user?.id) return;
    const data = await apiPost('/follow/toggle', { userId: profile.user.id }).catch(() => ({}));
    setFollowing(Boolean(data.following));
    // refresh counts to reflect new follower total
    await fetchProfile();
  };

  const startChat = async () => {
    if (!token || !profile?.user?.id) return;
    try {
      const chat = await apiPost('/chats/ensure', { userId: profile.user.id });
      const cid = chat?.id || chat?.chat?.id || null;
      if (cid) navigate(`/chat?chatId=${cid}`);
      else navigate('/chat');
    } catch {
      navigate('/chat');
    }
  };

  return (
    <main className="profile-container">
      <section className="profile-header">
        <div className="profile-top">
          <div style={{ position: 'relative' }}>
            <img className="profile-avatar-lg" src={profile?.user?.avatarUrl || 'https://i.pravatar.cc/150?img=12'} alt={profile?.user?.name || 'User'} />
          </div>
          <div className="profile-info">
            <>
              <h1 className="profile-name">{profile?.user?.name || username}</h1>
              <div className="profile-bio">
                {profile?.user?.bio || 'No bio yet'}
              </div>
              <div className="profile-meta">
                <span className="meta-item"><i className="fas fa-map-marker-alt"></i> {profile?.user?.location || 'Unknown'}</span>
                <span className="meta-dot">•</span>
                <span className="meta-item"><i className="far fa-calendar"></i> Joined</span>
                {token && profile?.user?.id && (
                  <>
                    <button onClick={toggleFollow} style={{ marginLeft: 'auto', background: '#8b5cf6', color: '#fff', border: 'none', padding: '6px 10px', borderRadius: 8, cursor: 'pointer' }}>
                      {following ? 'Following' : 'Follow'}
                    </button>
                    <button onClick={startChat} style={{ marginLeft: 8, background: '#111827', color: '#fff', border: 'none', padding: '6px 10px', borderRadius: 8, cursor: 'pointer' }}>
                      Message
                    </button>
                  </>
                )}
              </div>
            </>
          </div>
        </div>

        <div className="profile-stats">
          <Stat value={String(profile?.counts?.posts ?? 0)} label="Post" />
          <Stat value={String(profile?.counts?.followers ?? 0)} label="Followers" />
          <Stat value={String(profile?.counts?.following ?? 0)} label="Following" />
        </div>
      </section>

      <section className="profile-gallery">
        {(profile?.gallery || []).map((g) => (
          <div key={g.id} className="gallery-item">
            {g.imageUrl ? <img src={g.imageUrl} alt="" /> : <div className="gallery-ph" />}
          </div>
        ))}
      </section>
    </main>
  );
}


