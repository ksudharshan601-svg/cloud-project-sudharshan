import React from 'react'
import {
  LayoutDashboard, Server, Rocket, GitBranch,
  Settings, Activity, ChevronRight, Zap,
} from 'lucide-react'

const NAV = [
  {
    section: 'Overview',
    items: [
      { id: 'dashboard',    label: 'Dashboard',    icon: LayoutDashboard },
      { id: 'activity',     label: 'Activity',     icon: Activity },
    ],
  },
  {
    section: 'Infrastructure',
    items: [
      { id: 'clusters',     label: 'Clusters',     icon: Server },
      { id: 'applications', label: 'Applications', icon: Rocket },
    ],
  },
  {
    section: 'GitOps',
    items: [
      { id: 'gitops',       label: 'GitOps',       icon: GitBranch },
      { id: 'deployments',  label: 'Deployments',  icon: Zap },
    ],
  },
  {
    section: 'System',
    items: [
      { id: 'settings',     label: 'Settings',     icon: Settings },
    ],
  },
]

export default function Sidebar({ activePage, onNavigate, counts = {} }) {
  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <a className="logo-mark" href="#" onClick={e => { e.preventDefault(); onNavigate('dashboard') }}>
          <div className="logo-icon">⎈</div>
          <div>
            <div className="logo-text">KubeNexus</div>
            <div className="logo-version">v1.0.0 · Multi-Cloud</div>
          </div>
        </a>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {NAV.map(group => (
          <div key={group.section}>
            <div className="nav-section-title">{group.section}</div>
            {group.items.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                id={`nav-${id}`}
                className={`nav-item ${activePage === id ? 'active' : ''}`}
                onClick={() => onNavigate(id)}
              >
                <Icon size={16} className="nav-item-icon" />
                {label}
                {counts[id] !== undefined && (
                  <span className="nav-item-count">{counts[id]}</span>
                )}
              </button>
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="status-dot" />
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>All systems operational</span>
        </div>
      </div>
    </aside>
  )
}
