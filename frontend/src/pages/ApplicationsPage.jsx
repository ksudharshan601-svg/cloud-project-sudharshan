import React, { useState } from 'react'
import { Plus, Trash2, RefreshCw, ExternalLink, GitBranch } from 'lucide-react'
import { appsApi } from '../api/client'
import { useAction } from '../hooks/useFetch'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'
import Topbar from '../components/Topbar'

const MOCK_APPS = [
  {
    id: '1', name: 'nginx-demo', project: 'default',
    source: { repo_url: 'https://github.com/org/kubenexus-gitops', path: 'apps/nginx-demo', target_revision: 'main' },
    destinations: [
      { cluster_name: 'aws-eks-prod',   namespace: 'demo' },
      { cluster_name: 'gcp-gke-prod',   namespace: 'demo' },
    ],
    sync_status: 'Synced', health_status: 'Healthy',
    sync_policy: 'automated', last_synced_at: '2026-04-09T06:00:00Z',
  },
  {
    id: '2', name: 'sample-app', project: 'default',
    source: { repo_url: 'https://github.com/org/kubenexus-gitops', path: 'apps/sample-app', target_revision: 'main' },
    destinations: [
      { cluster_name: 'aws-eks-prod',    namespace: 'production' },
      { cluster_name: 'azure-aks-prod',  namespace: 'production' },
      { cluster_name: 'gcp-gke-prod',    namespace: 'production' },
    ],
    sync_status: 'OutOfSync', health_status: 'Degraded',
    sync_policy: 'automated', last_synced_at: '2026-04-08T22:00:00Z',
  },
  {
    id: '3', name: 'monitoring-stack', project: 'platform',
    source: { repo_url: 'https://github.com/org/kubenexus-gitops', path: 'apps/monitoring', target_revision: 'main' },
    destinations: [{ cluster_name: 'aws-eks-prod', namespace: 'monitoring' }],
    sync_status: 'Synced', health_status: 'Healthy',
    sync_policy: 'manual', last_synced_at: '2026-04-09T04:00:00Z',
  },
]

const CLUSTERS = ['aws-eks-prod', 'gcp-gke-prod', 'azure-aks-prod', 'aws-eks-staging']

export default function ApplicationsPage({ toast }) {
  const [apps, setApps]           = useState(MOCK_APPS)
  const [showDeploy, setShowDeploy] = useState(false)
  const { loading, run }            = useAction()

  const [form, setForm] = useState({
    name: '', project: 'default',
    repo_url: 'https://github.com/your-org/kubenexus-gitops',
    path: '', revision: 'main',
    clusters: [], namespace: 'default',
    sync_policy: 'automated',
  })

  const toggleCluster = (c) => setForm(p => ({
    ...p,
    clusters: p.clusters.includes(c) ? p.clusters.filter(x => x !== c) : [...p.clusters, c],
  }))

  const handleDeploy = async () => {
    if (!form.name || !form.path || form.clusters.length === 0)
      return toast?.error('Name, path, and at least one cluster are required')
    try {
      const payload = {
        name: form.name, project: form.project,
        source: { repo_url: form.repo_url, path: form.path, target_revision: form.revision },
        destinations: form.clusters.map(c => ({ cluster_name: c, namespace: form.namespace })),
        sync_policy: form.sync_policy,
      }
      await run(() => appsApi.create(payload))
      setApps(prev => [...prev, {
        id: Date.now().toString(), ...payload,
        sync_status: 'Progressing', health_status: 'Progressing',
        last_synced_at: null,
      }])
      setShowDeploy(false)
      toast?.success(`Application '${form.name}' deployed to ${form.clusters.length} cluster(s)!`)
    } catch {
      toast?.info(`App queued (backend may not be running — check /docs)`)
      setShowDeploy(false)
    }
  }

  const handleSync = async (name) => {
    setApps(prev => prev.map(a => a.name === name ? { ...a, sync_status: 'Progressing' } : a))
    await new Promise(r => setTimeout(r, 1500))
    setApps(prev => prev.map(a => a.name === name ? { ...a, sync_status: 'Synced', health_status: 'Healthy', last_synced_at: new Date().toISOString() } : a))
    toast?.success(`'${name}' synced successfully`)
  }

  const handleDelete = (name) => {
    setApps(prev => prev.filter(a => a.name !== name))
    toast?.success(`Application '${name}' removed`)
  }

  return (
    <>
      <Topbar title="Applications" subtitle={`${apps.length} applications deployed across clusters`} />
      <div className="page-content">
        <div className="section-header">
          <div>
            <div className="section-title">Deployed Applications</div>
            <div className="section-subtitle">GitOps-managed applications across all clusters</div>
          </div>
          <button id="btn-deploy-app" className="btn btn-primary" onClick={() => setShowDeploy(true)}>
            <Plus size={16} /> Deploy Application
          </button>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Application</th>
                <th>Source Path</th>
                <th>Target Clusters</th>
                <th>Sync Status</th>
                <th>Health</th>
                <th>Policy</th>
                <th>Last Synced</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {apps.map(app => (
                <tr key={app.id}>
                  <td>
                    <div className="td-primary">{app.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>project: {app.project}</div>
                  </td>
                  <td>
                    <div className="td-mono" style={{ fontSize: 11 }}>
                      <GitBranch size={10} style={{ marginRight: 4 }} />
                      {app.source.path}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>@{app.source.target_revision}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {app.destinations.map(d => (
                        <span key={d.cluster_name} style={{
                          fontSize: 11, padding: '2px 8px', borderRadius: 'var(--radius-full)',
                          background: 'var(--bg-surface)', color: 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)', display: 'inline-block',
                        }}>
                          {d.cluster_name} / {d.namespace}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td><StatusBadge status={app.sync_status} /></td>
                  <td><StatusBadge status={app.health_status} /></td>
                  <td>
                    <span className={`badge ${app.sync_policy === 'automated' ? 'badge-green' : 'badge-blue'}`}>
                      {app.sync_policy}
                    </span>
                  </td>
                  <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {app.last_synced_at ? new Date(app.last_synced_at).toLocaleString() : '—'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 12 }}
                        title="Sync now" onClick={() => handleSync(app.name)}>
                        <RefreshCw size={12} />
                      </button>
                      <button className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 12 }}
                        title="Open in ArgoCD">
                        <ExternalLink size={12} />
                      </button>
                      <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 12 }}
                        title="Delete" onClick={() => handleDelete(app.name)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Deploy Modal */}
        {showDeploy && (
          <Modal title="Deploy Application" onClose={() => setShowDeploy(false)}
            footer={
              <>
                <button className="btn btn-ghost" onClick={() => setShowDeploy(false)}>Cancel</button>
                <button id="btn-submit-app" className="btn btn-primary" onClick={handleDeploy} disabled={loading}>
                  {loading ? <span className="spinner" /> : <Plus size={15} />}
                  Deploy
                </button>
              </>
            }
          >
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="app-name">App Name *</label>
                <input id="app-name" className="input" placeholder="nginx-demo"
                  value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="app-project">ArgoCD Project</label>
                <input id="app-project" className="input" placeholder="default"
                  value={form.project} onChange={e => setForm(p => ({ ...p, project: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="app-repo">Git Repository URL</label>
              <input id="app-repo" className="input"
                value={form.repo_url} onChange={e => setForm(p => ({ ...p, repo_url: e.target.value }))} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="app-path">Manifests Path *</label>
                <input id="app-path" className="input" placeholder="apps/nginx-demo"
                  value={form.path} onChange={e => setForm(p => ({ ...p, path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="app-revision">Branch / Revision</label>
                <input id="app-revision" className="input" placeholder="main"
                  value={form.revision} onChange={e => setForm(p => ({ ...p, revision: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label>Target Clusters * (select one or more)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                {CLUSTERS.map(c => {
                  const selected = form.clusters.includes(c)
                  return (
                    <button key={c} type="button"
                      id={`cluster-toggle-${c}`}
                      className={`btn ${selected ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ fontSize: 12, padding: '5px 12px' }}
                      onClick={() => toggleCluster(c)}>
                      {c}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="app-namespace">Namespace</label>
                <input id="app-namespace" className="input" placeholder="default"
                  value={form.namespace} onChange={e => setForm(p => ({ ...p, namespace: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="app-sync-policy">Sync Policy</label>
                <select id="app-sync-policy" className="input select"
                  value={form.sync_policy} onChange={e => setForm(p => ({ ...p, sync_policy: e.target.value }))}>
                  <option value="automated">Automated (ArgoCD auto-sync)</option>
                  <option value="manual">Manual (trigger sync manually)</option>
                </select>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </>
  )
}
