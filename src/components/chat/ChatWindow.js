import React, { useEffect, useMemo, useRef } from 'react';
import './chat.css';
import MessageBubble from './MessageBubble';

export default function ChatWindow({ me, chatId, chatTitle, messages, typingUser, onSend, onTypingStart, onTypingStop }) {
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typingUser]);

  const title = useMemo(() => chatTitle || `Chat ${chatId}`, [chatId, chatTitle]);

  return (
    <div className="chat-window">
      <div className="chat-header">
        <div className="chat-title">{title}</div>
      </div>
      <div className="msg-list">
        {(messages || []).map((m) => (
          <MessageBubble key={m.id} me={me} msg={m} />
        ))}
        {typingUser && <div className="typing">typing...</div>}
        <div ref={endRef} />
      </div>
    </div>
  );
}


