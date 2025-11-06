import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './LeftSidebar.css';

function LeftSidebar() {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: 'fa-home', label: 'Home' },
    { path: '/discover', icon: 'fa-search', label: 'Discover' },
    { path: '/blog', icon: 'fa-book', label: 'Blog' },
    { path: '/group', icon: 'fa-users', label: 'Group' },
    { path: '/activity', icon: 'fa-chart-line', label: 'Activity' },
    { path: '/profile', icon: 'fa-user', label: 'Profile' },
  ];

  const topics = [
    '#Memories2024',
    '#VintageVibes',
    '#ThrowbackThurday',
    '#Studentslife',
  ];

  return (
    <aside className="left-sidebar">
      <nav className="nav-menu">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <i className={`fas ${item.icon}`}></i>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
      <div className="trending-section">
        <div className="separator"></div>
        <h3 className="trending-title">Trending Topics</h3>
        <div className="trending-topics">
          {topics.map((topic, index) => (
            <div key={index} className="topic">
              {topic}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

export default LeftSidebar;

