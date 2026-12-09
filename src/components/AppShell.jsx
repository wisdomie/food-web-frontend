/**
 * Page chrome: wordmark + pill navigation on desktop; on phones a bottom tab
 * bar with a central Scan button, and Profile as a button in the top bar.
 */

import React from 'react';
import { NavLink } from 'react-router-dom';
import Icon from './Icon';

const LINKS = [
  { to: '/', label: 'Scan', icon: 'scan', end: true },
  { to: '/today', label: 'Today', icon: 'today' },
  { to: '/advisor', label: 'Advisor', icon: 'chat' },
  { to: '/profile', label: 'Profile', icon: 'user' },
];

const navClass = ({ isActive }) => (isActive ? 'active' : undefined);

function AppShell({ children }) {
  return (
    <div className="shell">
      <header className="topbar">
        <NavLink to="/" className="wordmark">
          <span className="wordmark-mark"><Icon name="leaf" size={18} /></span>
          AI Food Recognition
        </NavLink>
        <nav className="topnav" aria-label="Main">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
              <Icon name={l.icon} size={18} />
              {l.label}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/profile" className="profile-btn" aria-label="Profile">
          <Icon name="user" />
        </NavLink>
      </header>

      <main>{children}</main>

      <nav className="bottomnav" aria-label="Main">
        <NavLink to="/today" className={navClass}><Icon name="today" />Today</NavLink>
        <NavLink to="/" end className={navClass} aria-label="Scan">
          <span className="scan-fab"><Icon name="scan" size={26} /></span>
        </NavLink>
        <NavLink to="/advisor" className={navClass}><Icon name="chat" />Advisor</NavLink>
      </nav>

      <footer className="site-footer">
        EfficientNet-B3 runs on your device · Nutrition from USDA FoodData Central · Your data stays in this browser
        <br />BSc Computer Science Final Year Project
      </footer>
    </div>
  );
}

export default AppShell;
