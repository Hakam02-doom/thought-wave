import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChatContext } from '../context/ChatContext';
import { AuthContext } from '../context/AuthContext';
import ChatList from '../components/chat/ChatList';
import ChatWindow from '../components/chat/ChatWindow';
import MessageInput from '../components/chat/MessageInput';
import '../components/chat/chat.css';
import CallModal from '../components/chat/CallModal';

export default function Chat() {
  const { user } = useContext(AuthContext);
  const chat = useContext(ChatContext);
  const [currentId, setCurrentId] = useState(null);
  const [params] = useSearchParams();
  const meId = user?.id;

  useEffect(() => {
    if (currentId) chat.joinChat(currentId);
  }, [currentId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const cid = Number(params.get('chatId') || 0);
    if (cid && !currentId) {
      setCurrentId(cid);
      chat.joinChat(cid);
    }
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  const messages = useMemo(() => chat.messagesByChatId[currentId] || [], [chat.messagesByChatId, currentId]);
  const currentChatMeta = useMemo(() => chat.chats.find((c) => c.id === currentId), [chat.chats, currentId]);
  const chatTitle = useMemo(() => {
    if (!currentChatMeta) return currentId ? `Chat ${currentId}` : 'Chat';
    if (currentChatMeta.type === 'group') return currentChatMeta.title || 'Group';
    const other = (currentChatMeta.participants || []).find((p) => p.id !== meId);
    return other?.name || other?.username || 'Chat';
  }, [currentChatMeta, meId, currentId]);

  const onSend = async ({ type, content }) => {
    await chat.sendMessage({ chatId: currentId, type, content });
  };

  return (
    <main style={{ padding: 16 }}>
      <div className={`chat-layout ${currentId ? 'hide-list' : ''}`}>
        <ChatList chats={chat.chats} currentChatId={currentId} onSelect={setCurrentId} />
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          {currentId ? (
            <>
              <ChatWindow
                me={user}
                chatId={currentId}
                chatTitle={chatTitle}
                messages={messages}
                typingUser={chat.typing[currentId]}
                onSend={onSend}
                onTypingStart={chat.startTyping}
                onTypingStop={chat.stopTyping}
              />
              <div className="chat-footer">
                <div className="chat-callbar">
                  <button className="icon-btn" title="Voice call" onClick={() => chat.startVoiceCall({ chatId: currentId })}>
                    <i className="fas fa-phone" />
                  </button>
                  <button className="icon-btn" title="Video call" onClick={() => chat.startVideoCall({ chatId: currentId })}>
                    <i className="fas fa-video" />
                  </button>
                </div>
                <MessageInput
                  chatId={currentId}
                  onSend={onSend}
                  onTypingStart={chat.startTyping}
                  onTypingStop={chat.stopTyping}
                />
              </div>
            </>
          ) : (
            <div style={{ display: 'grid', placeItems: 'center', height: '100%', color: '#666' }}>
              Select a chat to start messaging
            </div>
          )}
        </div>
      </div>
      <CallModal call={chat.call} onAccept={chat.acceptIncomingCall} onEnd={chat.endCall} />
    </main>
  );
}


