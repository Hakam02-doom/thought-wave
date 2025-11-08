import React, { useEffect, useState } from 'react';
import './RightSidebar.css';
import { apiGet, apiPost } from '../lib/api';
import getSocket from '../lib/socket';

function RightSidebar() {
  const [friendStatus, setFriendStatus] = useState({});

  const [highlights, setHighlights] = useState([
    { label: 'Memories Shared', value: '127' },
    { label: 'Friends Connected', value: '89' },
    { label: 'Visitors Counts', value: '901' },
    { label: 'Groups Joined', value: '12' },
  ]);

  useEffect(() => {
    let mounted = true;
    apiGet('/highlights').then((data) => {
      if (!mounted) return;
      setHighlights([
        { label: 'Memories Shared', value: String(data.memoriesShared) },
        { label: 'Friends Connected', value: String(data.friendsConnected) },
        { label: 'Visitors Counts', value: String(data.visitorsCounts) },
        { label: 'Groups Joined', value: String(data.groupsJoined) },
      ]);
    }).catch(() => {});

    const socket = getSocket();
    socket.on('highlights:update', (data) => {
      setHighlights([
        { label: 'Memories Shared', value: String(data.memoriesShared) },
        { label: 'Friends Connected', value: String(data.friendsConnected) },
        { label: 'Visitors Counts', value: String(data.visitorsCounts) },
        { label: 'Groups Joined', value: String(data.groupsJoined) },
      ]);
    });
    return () => { mounted = false; };
  }, []);

  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    let mounted = true;
    apiGet('/users')
      .then((users) => {
        if (!mounted) return;
        let me = {};
        try { me = JSON.parse(localStorage.getItem('tw_user') || '{}'); } catch {}
        const meId = Number(me?.id);
        const normalized = (users || [])
          .filter((u) => Number(u.id) !== meId)
          .slice(0, 3)
          .map((u) => ({
            id: u.id,
            name: u.name,
            initials: (u.name || 'U').split(' ').map(s => s[0]).join('').slice(0,2).toUpperCase(),
            avatarUrl: u.avatarUrl || '',
            mutual: `${Math.floor(3 + Math.random()*6)} mutual friends`,
          }));
        setSuggestions(normalized);
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  const handleAddFriend = async (userId) => {
    try {
      const data = await apiPost('/follow/toggle', { userId });
      setFriendStatus(prev => ({ ...prev, [userId]: Boolean(data.following) }));
    } catch {
      setFriendStatus(prev => ({ ...prev, [userId]: !prev[userId] }));
    }
  };

  return (
    <aside className="right-sidebar">
      <div className="sidebar-section">
        <h3 className="section-title">Your Highlights</h3>
        <div className="highlights-list">
          {highlights.map((highlight, index) => (
            <div key={index} className="highlight-item">
              <span className="highlight-label">{highlight.label}</span>
              <span className="highlight-value">{highlight.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">Quick Actions</h3>
        <div className="quick-actions">
          <button className="quick-action-btn">
            <i className="fas fa-heart"></i>
            <span>Liked Posts</span>
          </button>
          <button className="quick-action-btn">
            <i className="fas fa-comment"></i>
            <span>Share Memory</span>
          </button>
        </div>
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">Friends Suggestions</h3>
        <div className="friends-list">
          {suggestions.map((friend) => (
            <div key={friend.id} className="friend-item">
              <div className="friend-avatar">
                {friend.avatarUrl ? (
                  <img src={friend.avatarUrl} alt={friend.name} className="friend-avatar-img" />
                ) : friend.initials}
              </div>
              <div className="friend-info">
                <span className="friend-name">{friend.name}</span>
                <span className="mutual-friends">{friend.mutual}</span>
              </div>
              <button 
                className={`add-friend-btn ${friendStatus[friend.id] ? 'added' : ''}`}
                onClick={() => handleAddFriend(friend.id)}
              >
                {friendStatus[friend.id] ? 'Added' : 'Add'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

export default RightSidebar;

