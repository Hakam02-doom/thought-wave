import { io } from 'socket.io-client';

let socketSingleton = null;

export function getSocket() {
  if (!socketSingleton) {
    const BASE = (process.env.REACT_APP_API_BASE || '').replace(/\/$/, '');
    // If BASE is set, connect to that origin; otherwise default to same-origin
    socketSingleton = BASE ? io(BASE, { withCredentials: true }) : io();
  }
  return socketSingleton;
}

export default getSocket;


