// src/components/DashboardLayout.js
// I'm the shell that wraps every dashboard page — header, sidebar, and content area.
// I show the logged-in user's name in the top-right corner.

import React from 'react';
import '../styles/Dashboard.css';

const DashboardLayout = ({
  user,
  children,
  activeView,
  setActiveView,
  devices,
  lines,
  projects,
  onLogout
}) => {

  // I resolve the display name with multiple fallbacks:
  // 1. The user prop passed down from App.js
  // 2. A fresh read straight from localStorage (catches the post-login flash)
  // 3. Generic "User" if nothing is available
  const getDisplayName = () => {
    // First try the prop
    if (user?.fullName && user.fullName.trim()) return user.fullName.trim();

    // Then read fresh from localStorage in case the prop hasn't updated yet
    try {
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      return (
        stored.fullName  ||
        stored.full_name ||
        stored.name      ||
        stored.username  ||
        'User'
      );
    } catch {
      return 'User';
    }
  };

  const displayName = getDisplayName();

  const navItems = [
    { id: 'home',           name: 'Home',            icon: '🏠' },
    { id: 'network',        name: 'Network',          icon: '🌐' },
    { id: 'myprojects',     name: 'My Projects',      icon: '🗂️', badge: projects?.length || null },
    { id: 'compliance',     name: 'Compliance',       icon: '🔒' },
    { id: 'manual',         name: 'User Manual',      icon: '📖' },
    { id: 'NetworkBuilder', name: 'Network Builder',  icon: '🔗' },
  ];

  return (
    <div className="dashboard">
      <div className="header">
        <div className="header-left">
          <h1>NetSecure</h1>
          <span className="header-badge">Network Security Designer</span>
        </div>
        <div className="user">
          <div className="user-info">
            {/* I show the resolved display name here */}
            <span className="user-name">👤 {displayName}</span>
          </div>
          <button className="logout" onClick={onLogout}>
            <span></span> Logout
          </button>
        </div>
      </div>

      <div className="main">
        <div className="sidebar">
          <div className="logo">
            <div className="logo-icon">🛡️</div>
            <div className="logo-text">NetSecure</div>
          </div>
          <ul className="nav">
            {navItems.map(item => (
              <li
                key={item.id}
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                onClick={() => setActiveView(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-name">{item.name}</span>
                {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
                {activeView === item.id && <span className="nav-indicator" />}
              </li>
            ))}
          </ul>
          <div className="sidebar-footer">
            <div className="workspace-info">
              <span>📊</span>
              <span>{devices?.length || 0} devices · {lines?.length || 0} connections</span>
            </div>
          </div>
        </div>

        {/* I apply different CSS classes depending on whether the network canvas is active */}
        <div className={activeView === 'network' ? 'main-content-network' : 'main-content-area'}>
          {children}
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;