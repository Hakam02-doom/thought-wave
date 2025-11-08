import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './BottomNav.css';

const NAV_ITEMS = [
  { path: '/', label: 'Home', icon: 'fa-house' },
  { path: '/discover', label: 'Discover', icon: 'fa-magnifying-glass' },
  { path: '/reels', label: 'Reels', icon: 'fa-clapperboard' },
  { path: '/blog', label: 'Blog', icon: 'fa-book', hideMobile: true },
  { path: '/group', label: 'Group', icon: 'fa-users', hideMobile: true },
  { path: '/activity', label: 'Activity', icon: 'fa-heart-pulse' },
  { path: '/profile', label: 'Profile', icon: 'fa-user' },
];

function BottomNav() {
  const location = useLocation();
  let me = {};
  try { me = JSON.parse(localStorage.getItem('tw_user') || '{}'); } catch {}
  const avatarSrc = me?.avatarUrl || '';
  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      <div className="bottom-nav-inner">
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link key={item.path} to={item.path} className={`bn-item ${item.hideMobile ? 'hide-mobile' : ''} ${isActive ? 'active' : ''}`}>
              <div className={`bn-icon-wrap ${isActive ? 'active' : ''} ${item.path === '/profile' && avatarSrc ? 'avatar' : ''}`}>
                {item.path === '/profile' && avatarSrc ? (
                  <img src={avatarSrc} alt="Me" className="bn-avatar" />
                ) : (
                  <i className={`fas ${item.icon}`}></i>
                )}
              </div>
              <div className={`bn-label ${isActive ? 'active' : ''}`}>{item.label}</div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default BottomNav;


