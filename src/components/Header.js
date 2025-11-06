import React from 'react';
import { Link } from 'react-router-dom';
import './Header.css';

function Header() {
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
          <button className="create-btn">
            <i className="fas fa-plus"></i>
            Create
          </button>
          <button className="vs-btn">VS</button>
        </div>
      </div>
    </header>
  );
}

export default Header;

