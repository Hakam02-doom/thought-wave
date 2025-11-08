import React from 'react';
import './chat.css';

export default function MessageBubble({ me, msg }) {
  const isMine = msg.senderId === me?.id;
  return (
    <div className={`msg-row ${isMine ? 'mine' : ''}`}>
      <div className="msg-bubble">
        {msg.type === 'text' && <span>{msg.content}</span>}
        {msg.mediaUrl && msg.type?.startsWith('image') && (
          <img className="msg-img" alt="" src={msg.mediaUrl} />
        )}
        {msg.mediaUrl && msg.type?.startsWith('video') && (
          <video className="msg-video" src={msg.mediaUrl} controls />
        )}
        <div className="msg-meta">
          <span>{new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          {msg.status === 'read' ? <i className="fas fa-check-double" style={{ color: '#38bdf8' }} /> : <i className="fas fa-check" />}
        </div>
      </div>
    </div>
  );
}


