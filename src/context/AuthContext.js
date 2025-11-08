import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';

export const AuthContext = createContext({
  user: null,
  token: null,
  login: async () => {},
  signup: async () => {},
  loginWithGoogle: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('tw_token'));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('tw_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const persist = useCallback((t, u) => {
    setToken(t);
    setUser(u);
    if (t) localStorage.setItem('tw_token', t); else localStorage.removeItem('tw_token');
    if (u) localStorage.setItem('tw_user', JSON.stringify(u)); else localStorage.removeItem('tw_user');
  }, []);

  const login = useCallback(async (username, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) throw new Error('Login failed');
    const data = await res.json();
    persist(data.token, data.user);
    return data.user;
  }, [persist]);

  const signup = useCallback(async (name, username, email, password) => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, username, email, password })
    });
    if (!res.ok) throw new Error('Signup failed');
    const data = await res.json();
    persist(data.token, data.user);
    return data.user;
  }, [persist]);

  const logout = useCallback(() => {
    persist(null, null);
  }, [persist]);

  const loginWithGoogle = useCallback(async (credential) => {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential })
      });
      if (!res.ok) throw new Error('Google login failed');
      const data = await res.json();
      persist(data.token, data.user);
      return data.user;
    } catch (e) {
      // Dev/offline fallback so the UI remains usable when backend isn’t reachable
      if (process.env.NODE_ENV !== 'production') {
        const user = {
          id: Date.now(),
          name: 'Google User',
          username: `google_${String(credential || 'dev').slice(0, 8)}`,
          email: null,
          avatarUrl: null
        };
        const token = 'dev-token';
        persist(token, user);
        return user;
      }
      throw e;
    }
  }, [persist]);

  // Expose token on window for debugging
  useEffect(() => {
    if (token) window.__TW_TOKEN__ = token;
  }, [token]);

  const value = useMemo(() => ({ user, token, login, signup, loginWithGoogle, logout }), [user, token, login, signup, loginWithGoogle, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}


