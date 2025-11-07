import React, { useEffect, useMemo, useState } from 'react';
import './Group.css';
import { apiGet } from '../lib/api';

const ALL_CATEGORIES = ['All', 'Music', 'Fashion', 'Technology', 'Places'];

const GROUPS = [
  {
    id: 'retro-rewind',
    name: 'The Retro Rewind',
    category: 'Technology',
    members: 1234,
    desc:
      'A space for lovers of retro fashion, 80s/90s tech, cassette tapes, and all things throwback.',
    image:
      'https://images.unsplash.com/photo-1520974735194-7b1f2a07e569?q=80&w=1200&auto=format&fit=crop',
    featured: true,
  },
  {
    id: 'forgotten-places',
    name: 'The Forgotten Places',
    category: 'Places',
    members: 1345,
    desc:
      'Abandoned spaces. Untold stories. Photographers and explorers sharing hauntingly beautiful shots of forgotten...',
    image:
      'https://images.unsplash.com/photo-1558985212-90f5bc09f3a7?q=80&w=1200&auto=format&fit=crop',
    featured: true,
  },
  {
    id: 'sketchbook-circle',
    name: 'The Sketchbook Circle',
    category: 'Art',
    members: 1234,
    desc:
      'A relaxed space to share art in progress — no pressure, just creativity.',
    image: '',
  },
  {
    id: 'sunday-slowdown',
    name: 'Sunday Slowdown',
    category: 'Lifestyle',
    members: 1234,
    desc:
      'Join fellow members who embrace slow living, mindful rituals, and weekend rest.',
    image: '',
  },
  {
    id: 'postcard-exchange',
    name: 'The Postcard Exchange',
    category: 'Places',
    members: 1234,
    desc:
      'A space for lovers of retro fashion, 80s/90s tech, cassette tapes, and all things throwback.',
    image:
      'https://images.unsplash.com/photo-1517274180316-b8d2e37683e0?q=80&w=1200&auto=format&fit=crop',
  },
  {
    id: 'lofi-lounge',
    name: 'Lo-fi Lounge',
    category: 'Music',
    members: 1234,
    desc:
      'A group for lo-fi lovers; study session soundtracks, and chill beats.',
    image:
      'https://images.unsplash.com/photo-1497032205916-ac775f0649ae?q=80&w=1200&auto=format&fit=crop',
  },
  {
    id: 'time-travelers-cafe',
    name: "Time Travelers' Café",
    category: 'Technology',
    members: 1234,
    desc:
      'Connect with those who collect memories, vintage films, and timeless styles.',
    image:
      'https://images.unsplash.com/photo-1514933651103-005eec06c04b?q=80&w=1200&auto=format&fit=crop',
  },
  // Compact list examples (right design)
  {
    id: 'vintage-collectors',
    name: 'Vintage collectors',
    category: 'Fashion',
    members: 24533,
    desc: '—',
    image:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'nostalgia-lovers',
    name: 'Nostalgia lovers',
    category: 'Fashion',
    members: 24533,
    desc: '—',
    image:
      'https://images.unsplash.com/photo-1538895190944-9b0f62a4a5d4?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'memory-keeper',
    name: 'Memory keeper',
    category: 'Places',
    members: 24993,
    desc: '—',
    image:
      'https://images.unsplash.com/photo-1487528278747-ba99ed528ebc?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'retro-photography',
    name: 'Retro photography',
    category: 'Technology',
    members: 23433,
    desc: '—',
    image:
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?q=80&w=800&auto=format&fit=crop',
  },
];

function Group() {
  const [active, setActive] = useState('All');
  const [joined, setJoined] = useState({});
  const [groups, setGroups] = useState(GROUPS);

  useEffect(() => {
    let mounted = true;
    apiGet('/groups')
      .then((data) => {
        if (!mounted) return;
        setGroups(
          data.map((g) => ({
            id: String(g.id),
            name: g.name,
            category: g.category,
            members: g.members,
            desc: g.desc,
            image: g.imageUrl,
            featured: g.id < 3
          }))
        );
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  const filtered = useMemo(() => {
    const data = groups || [];
    if (active === 'All') return data;
    return data.filter((g) => g.category === active);
  }, [active, groups]);

  return (
    <main className="group-container">
      <section className="group-hero">
        <div className="hero-line"><span>★</span></div>
        <h1 className="group-title">Discover New Communities</h1>
        <p className="group-subtitle">
          Join groups that share your passion and interests. Connect with like-minded people and
          build lasting friendships.
        </p>
      </section>

      <div className="group-categories">
        {ALL_CATEGORIES.map((c) => (
          <button
            key={c}
            className={`cat-pill ${active === c ? 'active' : ''}`}
            onClick={() => setActive(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Featured row */}
      <section className="featured-grid">
        {filtered
          .filter((g) => g.featured)
          .slice(0, 2)
          .map((g) => (
            <article key={g.id} className="group-card featured">
              <div className="group-media">
                {g.image ? (
                  <img src={g.image} alt={g.name} />
                ) : (
                  <div className="media-placeholder" />
                )}
              </div>
              <div className="group-card-body">
                <h3 className="group-name">{g.name}</h3>
                <p className="group-desc">{g.desc}</p>
                <div className="group-meta">
                  <span className="members"><i className="fas fa-user-friends" /> {g.members} members</span>
                  <button
                    className={`join-btn ${joined[g.id] ? 'joined' : ''}`}
                    onClick={() => setJoined((p) => ({ ...p, [g.id]: !p[g.id] }))}
                  >
                    {joined[g.id] ? 'Joined' : 'Join'}
                  </button>
                </div>
              </div>
            </article>
          ))}
      </section>

      {/* Archive grid - card style (left mock) */}
      <section className="groups-grid">
        {filtered
          .filter((g) => !g.featured)
          .slice(0, 6)
          .map((g) => (
            <article key={g.id} className="group-card">
              <div className="group-media">
                {g.image ? (
                  <img src={g.image} alt={g.name} />
                ) : (
                  <div className="media-placeholder" />
                )}
              </div>
              <h4 className="group-name-sm">{g.name}</h4>
              <p className="group-desc-sm">{g.desc}</p>
              <div className="group-meta-sm">
                <span className="members"><i className="fas fa-user-friends" /> {g.members} members</span>
                <button
                  className={`join-btn ${joined[g.id] ? 'joined' : ''}`}
                  onClick={() => setJoined((p) => ({ ...p, [g.id]: !p[g.id] }))}
                >
                  {joined[g.id] ? 'Joined' : 'Join'}
                </button>
              </div>
            </article>
          ))}
      </section>

      {/* Compact list - right mock, appears on narrower screens */}
      <section className="groups-list">
        {filtered.slice(0, 5).map((g) => (
          <div key={g.id} className="list-item">
            <div className="list-left">
              <div className="list-thumb">
                {g.image ? <img src={g.image} alt={g.name} /> : <div className="media-placeholder" />}
              </div>
              <div className="list-info">
                <div className="list-name">{g.name}</div>
                <div className="list-members">{g.members.toLocaleString()} members</div>
              </div>
            </div>
            <button className="view-btn">view</button>
          </div>
        ))}
      </section>
    </main>
  );
}

export default Group;


