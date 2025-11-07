import React, { useEffect, useState } from 'react';
import './Discover.css';
import { apiGet } from '../lib/api';

function Discover() {
  const [friendStatus, setFriendStatus] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  const handleAddFriend = (userId) => {
    setFriendStatus(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const [users, setUsers] = useState([
    {
      id: 1,
      initials: 'ET',
      name: 'Emma Thompson',
      username: '@Emmathop.',
      bio: 'Vintage photography enthusiast & collector',
      mutualFriends: '12 mutual friends',
      tags: ['Photography', 'Vintage camera', 'Film'],
    },
    {
      id: 2,
      initials: 'AC',
      name: 'Alex Chen',
      username: '@Alexchn.',
      bio: 'UI/UX designer | Turning ideas into simple, human designs',
      mutualFriends: '10 mutual friends',
      tags: ['Design', 'Minimalism', 'Creativity'],
    },
    {
      id: 3,
      initials: 'AC',
      name: 'Ava Collins',
      username: '@Avacoll.',
      bio: 'Writer of small stories & big emotions. Coffee is my muse.',
      mutualFriends: '8 mutual friends',
      tags: ['Writing', 'Motivation', 'Storytelling'],
    },
    {
      id: 4,
      initials: 'DK',
      name: 'Daniel Kim',
      username: '@Danikim.',
      bio: 'Travel addict | Collecting moments, not things.',
      mutualFriends: '15 mutual friends',
      tags: ['Travel', 'Advanture', 'Photography'],
    },
    {
      id: 5,
      initials: 'LP',
      name: 'Leo Parker',
      username: '@Leopark.',
      bio: 'Wellness coach | Helping people fall in love with movement.',
      mutualFriends: '7 mutual friends',
      tags: ['Fitness', 'Mindfulness', 'Health'],
    },
    {
      id: 6,
      initials: 'AC',
      name: 'Sofia Alvarez',
      username: '@Sofialv.',
      bio: 'Illustrator & visual storyteller | Finding art in everyday life ✏️',
      mutualFriends: '9 mutual friends',
      tags: ['Art', 'Illustration', 'Creativity'],
    },
  ]);

  useEffect(() => {
    let mounted = true;
    apiGet('/users')
      .then((data) => {
        if (!mounted) return;
        const normalized = data.map((u) => ({
          id: u.id,
          initials: (u.name?.split(' ').map(s=>s[0]).join('') || 'U').slice(0,2),
          name: u.name,
          username: `@${u.username}`,
          bio: u.bio ?? '',
          mutualFriends: `${Math.floor(5 + Math.random()*10)} mutual friends`,
          tags: ['Design','Creativity','Minimalism']
        }));
        setUsers(normalized);
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.bio.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <main className="discover-container">
      <div className="discover-header">
        <h1 className="discover-title">Discover New Connections</h1>
        <p className="discover-subtitle">
          Find friends, join groups, and explore trending memories from around the world
        </p>
      </div>

      <div className="discover-search-section">
        <div className="friend-search-container">
          <i className="fas fa-search friend-search-icon"></i>
          <input
            type="text"
            placeholder="Search friend"
            className="friend-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <button className="filter-btn">Filter</button>
      </div>

      <div className="users-container">
        {filteredUsers.map((user) => (
          <div key={user.id} className="user-card">
            <div className="user-card-content">
              <div className="user-card-main">
                <div className="user-card-avatar">{user.initials}</div>
                <div className="user-card-info">
                  <h3 className="user-card-name">{user.name}</h3>
                  <p className="user-card-username">{user.username}</p>
                  <p className="user-card-bio">{user.bio}</p>
                  <p className="user-card-mutual">{user.mutualFriends}</p>
                  <div className="user-card-tags">
                    {user.tags.map((tag, index) => (
                      <span key={index} className="user-tag">{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="user-card-actions">
                <button className="view-profile-btn">View Profile</button>
                <button
                  className={`add-friend-card-btn ${friendStatus[user.id] ? 'added' : ''}`}
                  onClick={() => handleAddFriend(user.id)}
                >
                  {friendStatus[user.id] ? 'Added' : 'Add Friend'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default Discover;

