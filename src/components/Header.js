import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import './Header.css';
import { AuthContext } from '../context/AuthContext';

function Header() {
  const { token, logout } = useContext(AuthContext);
  return (
    <header className="top-header">
      <div className="header-content">
        <Link to="/" className="logo">
          <span className="logo-text">Thought<span className="logo-tilde">~</span></span>
        </Link>
        <div className="search-container">
          <i className="fas fa-search search-icon"></i>
          <input 
            type="text" 
            placeholder="Search memories, friends, groups..." 
            className="search-input"
          />
        </div>
        <div className="header-actions">
          <Link to="/chat" className="icon-btn" aria-label="Open chat">
            <i className="fas fa-message"></i>
          </Link>
          {token ? (
            <button className="vs-btn" onClick={logout}>Logout</button>
          ) : (
            <>
              <Link to="/login" className="vs-btn">Login</Link>
              <Link to="/signup" className="vs-btn">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;

