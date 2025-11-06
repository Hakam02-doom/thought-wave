import React, { useState } from 'react';
import './RightSidebar.css';

function RightSidebar() {
  const [friendStatus, setFriendStatus] = useState({});

  const highlights = [
    { label: 'Memories Shared', value: '127' },
    { label: 'Friends Connected', value: '89' },
    { label: 'Visitors Counts', value: '901' },
    { label: 'Groups Joined', value: '12' },
  ];

  const suggestions = [
    { initials: 'ET', name: 'Alex Chen', mutual: '6 mutual friends' },
    { initials: 'MP', name: 'Maya Patel', mutual: '4 mutual friends' },
    { initials: 'SM', name: 'Sam Rodgriguez', mutual: '8 mutual friends' },
  ];

  const handleAddFriend = (name) => {
    setFriendStatus(prev => ({
      ...prev,
      [name]: !prev[name]
    }));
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
          {suggestions.map((friend, index) => (
            <div key={index} className="friend-item">
              <div className="friend-avatar">{friend.initials}</div>
              <div className="friend-info">
                <span className="friend-name">{friend.name}</span>
                <span className="mutual-friends">{friend.mutual}</span>
              </div>
              <button 
                className={`add-friend-btn ${friendStatus[friend.name] ? 'added' : ''}`}
                onClick={() => handleAddFriend(friend.name)}
              >
                {friendStatus[friend.name] ? 'Added' : 'Add'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

export default RightSidebar;

