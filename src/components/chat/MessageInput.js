import React, { useEffect, useRef, useState } from 'react';
import './chat.css';

export default function MessageInput({ onSend, onTypingStart, onTypingStop, chatId }) {
  const [text, setText] = useState('');
  const typingTimer = useRef(null);

  useEffect(() => () => { if (typingTimer.current) clearTimeout(typingTimer.current); }, []);

  const handleChange = (e) => {
    setText(e.target.value);
    onTypingStart?.(chatId);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => onTypingStop?.(chatId), 1200);
  };

  const handleSend = async () => {
    const t = text.trim();
    if (!t) return;
    await onSend({ type: 'text', content: t });
    setText('');
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="msg-input-row">
      <button className="icon-btn" title="Attach"><i className="fas fa-paperclip" /></button>
      <textarea
        rows={1}
        value={text}
        onChange={handleChange}
        onKeyDown={handleKey}
        placeholder="Type a message"
        className="msg-input"
      />
      <button className="send-btn" onClick={handleSend}><i className="fas fa-paper-plane" /></button>
    </div>
  );
}


