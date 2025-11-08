import React, { useContext, useRef, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import './Auth.css';

export default function Signup() {
  const { signup, loginWithGoogle } = useContext(AuthContext);
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [gLoading, setGLoading] = useState(false);
  const googleBtnRef = useRef(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signup(name, username, email, password);
      navigate('/');
    } catch (err) {
      setError('Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const startGoogle = async () => {
    setError('');
    setGLoading(true);
    try {
      const clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID || '158840173207-upfgkejjaphjevkobfohavgghqsieocr.apps.googleusercontent.com';
      // Dev fallback when no client id configured
      if (!clientId) {
        await loginWithGoogle('dev');
        navigate('/');
        return;
      }
      await new Promise((resolve, reject) => {
        if (window.google && window.google.accounts && window.google.accounts.id) return resolve();
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.defer = true;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            if (response && response.credential) {
              await loginWithGoogle(response.credential);
              navigate('/');
            } else {
              setError('Google login was cancelled');
            }
          } catch {
            setError('Google login failed');
          } finally {
            setGLoading(false);
          }
        }
      });
      if (googleBtnRef.current) {
        googleBtnRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          shape: 'pill',
          text: 'continue_with',
          width: '280'
        });
        const btn = googleBtnRef.current.querySelector('div[role=button]');
        if (btn) btn.click();
      } else {
        window.google.accounts.id.prompt();
      }
    } catch (e) {
      setError('Google login failed');
      setGLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
      <div className="auth-logo"><span className="logo-text">Thought<span className="logo-tilde">~</span></span></div>
      <h2 className="auth-title">Create account</h2>
      <div className="auth-muted">
        By signing up, you agree to our <span className="auth-inline-link">Terms of Use</span>.
      </div>
      <form onSubmit={onSubmit} className="auth-form">
        <input
          className="auth-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          required
        />
        <input
          className="auth-input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
          required
        />
        <input
          className="auth-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email (optional)"
        />
        <input
          className="auth-input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          required
        />
        {error && <div className="auth-error">{error}</div>}
        <button disabled={loading} className="auth-button">
          {loading ? 'Creating…' : 'Sign up'}
        </button>
      </form>
      <div className="auth-separator">Or</div>
      <button type="button" className="auth-social-btn" onClick={startGoogle} disabled={gLoading}>
        <svg className="auth-social-icon" viewBox="0 0 48 48">
          <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12 c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C33.64,6.053,29.084,4,24,4C12.955,4,4,12.955,4,24 s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
          <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,16.108,18.961,13,24,13c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657 C33.64,6.053,29.084,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
          <path fill="#4CAF50" d="M24,44c5.161,0,9.86-1.977,13.409-5.197l-6.191-5.238C29.211,35.091,26.748,36,24,36 c-5.189,0-9.594-3.317-11.255-7.946l-6.52,5.025C9.512,39.775,16.227,44,24,44z"/>
          <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.094,5.565c0.001-0.001,0.002-0.001,0.003-0.002 l6.191,5.238C36.971,39.166,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
        </svg>
        {gLoading ? 'Connecting…' : 'Sign up with Google'}
      </button>
      <div ref={googleBtnRef} style={{ position: 'absolute', left: -9999, top: -9999 }} />
      <div className="auth-footer">
        Already have an account? <Link to="/login">Log in</Link>
      </div>
      </div>
    </div>
  );
}


