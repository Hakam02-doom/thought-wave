import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { apiGet, apiPost } from '../lib/api';
import { decryptMessage, encryptMessage, getOrCreateChatKey } from '../lib/crypto';

export const ChatContext = createContext({
  socket: null,
  chats: [],
  messagesByChatId: {},
  typing: {},
  online: new Set(),
  call: null,
  joinChat: async () => {},
  sendMessage: async () => {},
  markRead: async () => {},
  startTyping: () => {},
  stopTyping: () => {},
  startVoiceCall: async () => {},
  startVideoCall: async () => {},
  acceptIncomingCall: async () => {},
  endCall: async () => {},
});

export function ChatProvider({ token, children }) {
  // Fallback to local storage token to avoid prop drilling
  token = token ?? (typeof window !== 'undefined' ? localStorage.getItem('tw_token') : null);
  const [chats, setChats] = useState([]);
  const [messagesByChatId, setMessagesByChatId] = useState({});
  const [typing, setTyping] = useState({});
  const [onlineSet, setOnlineSet] = useState(new Set());
  const [call, setCall] = useState(null); // { chatId, type, pc, localStream, remoteStream, peerUserId, incoming }
  const socketRef = useRef(null);

  // Initialize socket when token available
  useEffect(() => {
    if (!token) return;
    const socket = io('/', { auth: { token } });
    socketRef.current = socket;

    socket.on('connect', () => {});
    socket.on('disconnect', () => {});

    socket.on('user:online', ({ userId }) => {
      setOnlineSet((prev) => new Set(prev).add(userId));
    });
    socket.on('user:offline', ({ userId }) => {
      setOnlineSet((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    });
    socket.on('typing:start', ({ chatId, userId }) => {
      setTyping((t) => ({ ...t, [chatId]: userId }));
      setTimeout(() => setTyping((t) => {
        const n = { ...t }; delete n[chatId]; return n;
      }), 2500);
    });
    socket.on('typing:stop', ({ chatId }) => {
      setTyping((t) => {
        const n = { ...t }; delete n[chatId]; return n;
      });
    });
    socket.on('message:new', async ({ chatId, message }) => {
      // Attempt decrypt
      const key = getOrCreateChatKey(chatId);
      const decrypted = await decryptMessage(message, key).catch(() => message);
      setMessagesByChatId((m) => {
        const list = m[chatId] || [];
        // dedupe by id
        if (list.some((x) => x.id === decrypted.id)) return m;
        return { ...m, [chatId]: [...list, decrypted] };
      });
    });
    socket.on('call:initiate', ({ chatId, type, initiatorId }) => {
      setCall((c) => c || { chatId, type, initiatorId, incoming: true });
    });
    socket.on('call:end', () => {
      setCall((c) => {
        try { c?.pc?.close(); } catch {}
        if (c?.localStream) c.localStream.getTracks().forEach((t) => t.stop());
        return null;
      });
    });
    socket.on('call:signal', async ({ fromUserId, data }) => {
      setCall(async (cur) => {
        const current = typeof cur === 'function' ? await cur : cur;
        if (!current?.pc) return current;
        const pc = current.pc;
        if (data?.type === 'offer') {
          await pc.setRemoteDescription(data);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('call:signal', { toUserId: fromUserId, data: answer });
        } else if (data?.type === 'answer') {
          await pc.setRemoteDescription(data);
        } else if (data?.candidate) {
          try { await pc.addIceCandidate(data); } catch {}
        }
        return current;
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  const loadChats = useCallback(async () => {
    if (!token) return;
    const data = await apiGet('/chats').catch(() => []);
    // Attempt to decrypt lastMessage previews
    const enhanced = await Promise.all((data || []).map(async (c) => {
      const key = getOrCreateChatKey(c.id);
      if (c.lastMessage) {
        try {
          const dec = await decryptMessage(c.lastMessage, key);
          return { ...c, lastMessage: dec };
        } catch {
          return c;
        }
      }
      return c;
    }));
    setChats(enhanced);
  }, [token]);

  useEffect(() => { loadChats(); }, [loadChats]);

  const joinChat = useCallback(async (chatId) => {
    if (!socketRef.current) return;
    socketRef.current.emit('chat:join', { chatId });
    if (!messagesByChatId[chatId]) {
      const msgs = await apiGet(`/chats/${chatId}/messages`).catch(() => []);
      const key = getOrCreateChatKey(chatId);
      const decoded = await Promise.all((msgs || []).map(async (m0) => {
        try { return await decryptMessage(m0, key); } catch { return m0; }
      }));
      setMessagesByChatId((m) => ({ ...m, [chatId]: decoded }));
    }
  }, [messagesByChatId]);

  const startTyping = useCallback((chatId) => {
    socketRef.current?.emit('typing:start', { chatId });
  }, []);
  const stopTyping = useCallback((chatId) => {
    socketRef.current?.emit('typing:stop', { chatId });
  }, []);

  const sendMessage = useCallback(async ({ chatId, toUserId, type = 'text', content = '', mediaUrl = null }) => {
    const key = getOrCreateChatKey(chatId || `d_${toUserId}`);
    const encryptedPayload = await encryptMessage({ chatId, toUserId, type, content, mediaUrl }, key);
    // rely on socket "message:new" to add the message; avoid double insert
    const msg = await apiPost('/messages/send', encryptedPayload);
    // also update chat preview immediately
    try {
      const dec = await decryptMessage(msg, key);
      setChats((list) => list.map((c) => c.id === (dec.chatId || chatId) ? { ...c, lastMessage: dec } : c));
    } catch {}
    return msg;
  }, []);

  const markRead = useCallback(async (messageId) => {
    await apiPost(`/messages/${messageId}/read`, {});
  }, []);

  const initiateCall = useCallback(async ({ chatId, type = 'voice' }) => {
    const c = await apiPost('/calls/initiate', { chatId, type });
    return c;
  }, []);

  // WebRTC helpers
  const createPeer = useCallback(async ({ chatId, type = 'voice', peerUserId }) => {
    const socket = socketRef.current;
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    pc.onicecandidate = (e) => {
      if (e.candidate) socket.emit('call:signal', { toUserId: peerUserId, data: e.candidate.toJSON() });
    };
    const remoteStream = new MediaStream();
    pc.ontrack = (e) => {
      e.streams[0].getTracks().forEach((t) => remoteStream.addTrack(t));
    };
    const localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === 'video' });
    localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
    setCall({ chatId, type, pc, localStream, remoteStream, peerUserId });
    return { pc, localStream, remoteStream };
  }, []);

  const startCallInternal = useCallback(async ({ chatId, type }) => {
    const chatMeta = chats.find((c) => c.id === chatId);
    if (!chatMeta) return;
    const meId = JSON.parse(localStorage.getItem('tw_user') || '{}')?.id;
    const peerUser = (chatMeta.participants || []).find((p) => p.id !== meId);
    if (!peerUser) return;
    await initiateCall({ chatId, type });
    const { pc } = await createPeer({ chatId, type, peerUserId: peerUser.id });
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socketRef.current?.emit('call:signal', { toUserId: peerUser.id, data: offer });
  }, [chats, createPeer, initiateCall]);

  const acceptIncomingCall = useCallback(async ({ chatId, type }) => {
    const chatMeta = chats.find((c) => c.id === chatId);
    const meId = JSON.parse(localStorage.getItem('tw_user') || '{}')?.id;
    const peerUser = (chatMeta?.participants || []).find((p) => p.id !== meId);
    if (!peerUser) return;
    await createPeer({ chatId, type, peerUserId: peerUser.id });
  }, [chats, createPeer]);

  const endCall = useCallback(async () => {
    socketRef.current?.emit('call:end', {});
    setCall((c) => {
      try { c?.pc?.close(); } catch {}
      if (c?.localStream) c.localStream.getTracks().forEach((t) => t.stop());
      return null;
    });
  }, []);

  const value = useMemo(() => ({
    socket: socketRef.current,
    chats,
    messagesByChatId,
    typing,
    online: onlineSet,
    call,
    joinChat,
    sendMessage,
    markRead,
    startTyping,
    stopTyping,
    startVoiceCall: ({ chatId }) => startCallInternal({ chatId, type: 'voice' }),
    startVideoCall: ({ chatId }) => startCallInternal({ chatId, type: 'video' }),
    acceptIncomingCall,
    endCall,
    reloadChats: loadChats,
  }), [chats, messagesByChatId, typing, onlineSet, call, joinChat, sendMessage, markRead, startTyping, stopTyping, startCallInternal, acceptIncomingCall, endCall, loadChats]);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}


