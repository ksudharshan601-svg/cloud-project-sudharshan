import React, { useState } from 'react'
import { BrowserRouter } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import ToastContainer from './components/ToastContainer'
import { useToast } from './hooks/useToast'
import DashboardPage   from './pages/DashboardPage'
import ClustersPage    from './pages/ClustersPage'
import ApplicationsPage from './pages/ApplicationsPage'
import GitOpsPage      from './pages/GitOpsPage'
import DeploymentsPage from './pages/DeploymentsPage'

const PAGE_COUNTS = {
  clusters:     4,
  applications: 3,
  deployments:  5,
  gitops:       null,
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const { toasts, success, error, info } = useToast()
  const toast = { success, error, info }

  const renderPage = () => {
    switch (page) {
      case 'dashboard':    return <DashboardPage    onNavigate={setPage} />
      case 'clusters':     return <ClustersPage     toast={toast} />
      case 'applications': return <ApplicationsPage toast={toast} />
      case 'gitops':       return <GitOpsPage       toast={toast} />
      case 'deployments':  return <DeploymentsPage  toast={toast} />
      case 'activity':     return <ActivityPage />
      case 'settings':     return <SettingsPage />
      default:             return <DashboardPage    onNavigate={setPage} />
    }
  }

  return (
    <BrowserRouter>
      <Sidebar activePage={page} onNavigate={setPage} counts={PAGE_COUNTS} />
      <main className="main-layout">
        {renderPage()}
      </main>
      <ToastContainer toasts={toasts} />
    </BrowserRouter>
  )
}

/* ── Simple placeholder pages ────────────────────────────────── */
function ActivityPage() {
  return (
    <>
      <header className="topbar">
        <div><div className="topbar-title">Activity Feed</div></div>
      </header>
      <div className="page-content">
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <div className="empty-state-title">Activity Feed</div>
          <div className="empty-state-text">Cluster and application events will appear here in real-time via WebSocket.</div>
        </div>
      </div>
    </>
  )
}

function SettingsPage() {
  return (
    <>
      <header className="topbar">
        <div><div className="topbar-title">Settings</div></div>
      </header>
      <div className="page-content">
        <div style={{ maxWidth: 560 }}>
          {[
            { id: 'argocd-url',  label: 'ArgoCD Server URL',    placeholder: 'http://argocd-server.argocd.svc.cluster.local' },
            { id: 'git-repo',    label: 'GitOps Repository URL', placeholder: 'https://github.com/org/kubenexus-gitops' },
            { id: 'git-branch',  label: 'Default Branch',        placeholder: 'main' },
            { id: 'git-token',   label: 'Git Token',             placeholder: 'ghp_xxxx...', type: 'password' },
          ].map(f => (
            <div key={f.id} className="form-group card" style={{ padding: 'var(--space-lg)', marginBottom: 'var(--space-md)' }}>
              <label htmlFor={f.id}>{f.label}</label>
              <input id={f.id} className="input" placeholder={f.placeholder} type={f.type || 'text'} />
            </div>
          ))}
          <button id="btn-save-settings" className="btn btn-primary">Save Settings</button>
        </div>
      </div>
    </>
  )
}
