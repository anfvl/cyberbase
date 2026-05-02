import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const NAV = [
  { path: '/dashboard', icon: '◈', label: 'Overview' },
  { path: '/assets', icon: '◉', label: 'Asset Map' },
  { path: '/risks', icon: '⬡', label: 'Risk Matrix' },
  { path: '/assessment', icon: '◎', label: 'Assessment' },
];

const ROLE_COLORS = { ciso: 'var(--accent-cyan)', analyst: 'var(--accent-green)', admin: 'var(--accent-purple)', viewer: 'var(--text-secondary)' };

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar */}
      <aside style={{
        width: collapsed ? 64 : 240,
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        transition: 'width 0.3s cubic-bezier(0.4,0,0.2,1)',
        flexShrink: 0, overflow: 'hidden', position: 'relative', zIndex: 10
      }}>
        {/* Logo */}
        <div style={{ padding: collapsed ? '24px 16px' : '24px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, overflow: 'hidden' }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--accent-cyan-dim)', border: '1px solid var(--border-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 16 }}>⬡</div>
          {!collapsed && (
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 16, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>CYBER</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--accent-cyan)', letterSpacing: '0.15em' }}>COCKPIT</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {NAV.map(item => (
            <NavLink key={item.path} to={item.path} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 12,
              padding: collapsed ? '12px 16px' : '12px 16px',
              borderRadius: 'var(--radius-sm)',
              color: isActive ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              background: isActive ? 'var(--accent-cyan-dim)' : 'transparent',
              border: isActive ? '1px solid var(--border-accent)' : '1px solid transparent',
              transition: 'all 0.15s', fontSize: 13, fontWeight: 500,
              textDecoration: 'none', whiteSpace: 'nowrap', overflow: 'hidden'
            })}>
              <span style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding: collapsed ? '16px 8px' : '16px', borderTop: '1px solid var(--border)' }}>
          {!collapsed && (
            <div style={{ padding: '12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--bg-card)', border: `2px solid ${ROLE_COLORS[user?.role] || 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>
                  {user?.name?.[0]?.toUpperCase() || '?'}
                </div>
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
                  <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: ROLE_COLORS[user?.role], textTransform: 'uppercase', letterSpacing: '0.05em' }}>{user?.role}</div>
                </div>
              </div>
            </div>
          )}
          <button onClick={() => setCollapsed(!collapsed)} style={{ width: '100%', padding: '8px', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)', fontSize: 12, marginBottom: 6, transition: 'all 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-accent)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
          >{collapsed ? '→' : '← Collapse'}</button>
          <button onClick={handleLogout} style={{ width: '100%', padding: '8px', background: 'var(--accent-red-dim)', border: '1px solid rgba(255,51,102,0.2)', borderRadius: 'var(--radius-sm)', color: 'var(--accent-red)', fontSize: 12, transition: 'all 0.15s' }}>
            {collapsed ? '⏻' : '⏻ Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, overflow: 'auto', background: 'var(--bg-primary)' }}>
        <Outlet />
      </main>
    </div>
  );
}
