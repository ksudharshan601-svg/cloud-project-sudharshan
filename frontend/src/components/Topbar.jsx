import React from 'react'
import { RefreshCw, Bell } from 'lucide-react'

export default function Topbar({ title, subtitle, onRefresh }) {
  return (
    <header className="topbar">
      <div>
        <div className="topbar-title">{title}</div>
        {subtitle && <div className="topbar-subtitle">{subtitle}</div>}
      </div>
      <div className="topbar-actions">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="status-dot" />
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>ArgoCD Connected</span>
        </div>
        {onRefresh && (
          <button
            className="btn btn-ghost"
            style={{ padding: '6px 10px' }}
            onClick={onRefresh}
            title="Refresh data"
          >
            <RefreshCw size={15} />
          </button>
        )}
        <button className="btn btn-ghost" style={{ padding: '6px 10px' }} title="Notifications">
          <Bell size={15} />
        </button>
        <div style={{
          width: 32, height: 32,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-purple))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 13, fontWeight: 700, cursor: 'pointer',
        }}>
          K
        </div>
      </div>
    </header>
  )
}
