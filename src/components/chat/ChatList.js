import React from 'react';
import './chat.css';

export default function ChatList({ chats, currentChatId, onSelect }) {
  return (
    <div className="chat-list">
      {chats.map((c) => {
        const last = c.lastMessage;
        return (
          <button
            key={c.id}
            className={`chat-row ${currentChatId === c.id ? 'active' : ''}`}
            onClick={() => onSelect(c.id)}
          >
            <div className="chat-avatar">
              <i className="fas fa-user" />
            </div>
            <div className="chat-info">
              <div className="chat-title">{c.title || (c.participants || []).map((p) => p.name).join(', ')}</div>
              <div className="chat-preview">{last ? (last.content || last.type) : 'No messages yet'}</div>
            </div>
            {c.unreadCount > 0 && <div className="chat-unread">{c.unreadCount}</div>}
          </button>
        );
      })}
    </div>
  );
}


