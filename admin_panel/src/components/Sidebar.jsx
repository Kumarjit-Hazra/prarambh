/**
 * Sidebar Component
 *
 * Navigation sidebar with animated icons, active state indicators,
 * and glassmorphic styling. Shows platform branding and nav links.
 */

import { NavLink, useLocation } from 'react-router-dom';
import './Sidebar.css';

const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/opportunities', label: 'Opportunities', icon: '🎯' },
  { path: '/sources', label: 'Sources', icon: '🔗' },
  { path: '/users', label: 'Users', icon: '👥' },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="sidebar" id="main-sidebar">
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="brand-icon">🚀</div>
        <div className="brand-text">
          <span className="brand-name">Prarambh</span>
          <span className="brand-sub">Admin Panel</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
            end={item.path === '/'}
            id={`nav-${item.label.toLowerCase()}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
            {location.pathname === item.path && (
              <span className="nav-indicator" />
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="status-dot" />
        <span>System Active</span>
      </div>
    </aside>
  );
}
