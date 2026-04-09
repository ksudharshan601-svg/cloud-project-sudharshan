import React, { useState } from 'react'
import { Clock, Server, CheckCircle, AlertTriangle, Zap } from 'lucide-react'
import { deploymentsApi } from '../api/client'
import { useAction } from '../hooks/useFetch'
import Topbar from '../components/Topbar'
import StatusBadge from '../components/StatusBadge'
import Modal from '../components/Modal'

const MOCK_DEPLOYMENTS = [
  { id: '1', app_name: 'nginx-demo',        cluster_name: 'aws-eks-prod',    namespace: 'demo',       status: 'Synced',      health: 'Healthy',    started_at: '2026-04-09T06:00:00Z', completed_at: '2026-04-09T06:02:30Z', revision: 'a1b2c3d', message: 'Deployed via ArgoCD auto-sync' },
  { id: '2', app_name: 'nginx-demo',        cluster_name: 'gcp-gke-prod',    namespace: 'demo',       status: 'Synced',      health: 'Healthy',    started_at: '2026-04-09T06:00:05Z', completed_at: '2026-04-09T06:02:50Z', revision: 'a1b2c3d', message: 'Deployed via ArgoCD auto-sync' },
  { id: '3', app_name: 'sample-app',        cluster_name: 'aws-eks-prod',    namespace: 'production', status: 'OutOfSync',   health: 'Degraded',   started_at: '2026-04-08T22:00:00Z', completed_at: null,                   revision: 'e4f5g6h', message: 'Pending reconciliation' },
  { id: '4', app_name: 'monitoring-stack',  cluster_name: 'aws-eks-prod',    namespace: 'monitoring', status: 'Synced',      health: 'Healthy',    started_at: '2026-04-09T04:00:00Z', completed_at: '2026-04-09T04:03:10Z', revision: 'i7j8k9l', message: 'Synced' },
  { id: '5', app_name: 'nginx-demo',        cluster_name: 'azure-aks-prod',  namespace: 'demo',       status: 'Progressing', health: 'Progressing',started_at: '2026-04-09T09:55:00Z', completed_at: null,                   revision: 'a1b2c3d', message: 'Rolling update in progress…' },
]

const APPS    = ['nginx-demo', 'sample-app', 'monitoring-stack']
const CLUSTERS = ['aws-eks-prod', 'gcp-gke-prod', 'azure-aks-prod', 'aws-eks-staging']

export default function DeploymentsPage({ toast }) {
  const [deployments, setDeployments] = useState(MOCK_DEPLOYMENTS)
  const [showTrigger, setShowTrigger]  = useState(false)
  const [filterCluster, setFilterCluster] = useState('')
  const [filterApp, setFilterApp]         = useState('')
  const { loading, run }                   = useAction()

  const [form, setForm] = useState({ app_name: '', cluster_name: '', namespace: 'default', dry_run: false })

  const filtered = deployments.filter(d =>
    (!filterCluster || d.cluster_name === filterCluster) &&
    (!filterApp     || d.app_name     === filterApp)
  )

  const handleTrigger = async () => {
    if (!form.app_name || !form.cluster_name) return toast?.error('App and cluster are required')
    try {
      await run(() => deploymentsApi.trigger(form))
      const newDep = {
        id: Date.now().toString(),
        ...form,
        status: form.dry_run ? 'Unknown' : 'Progressing',
        health: 'Progressing',
        started_at: new Date().toISOString(),
        completed_at: null,
        revision: 'HEAD',
        message: form.dry_run ? 'Dry-run initiated' : 'Manual deployment triggered',
      }
      setDeployments(prev => [newDep, ...prev])
      setShowTrigger(false)
      toast?.success(`Deployment triggered${form.dry_run ? ' (dry-run)' : ''}!`)
    } catch {
      toast?.info('Deployment queued locally (backend not connected)')
      setShowTrigger(false)
    }
  }

  const synced      = deployments.filter(d => d.status === 'Synced').length
  const outOfSync   = deployments.filter(d => d.status === 'OutOfSync').length
  const progressing = deployments.filter(d => d.status === 'Progressing').length

  return (
    <>
      <Topbar title="Deployments" subtitle="Deployment history across all clusters" />
      <div className="page-content">

        {/* Summary cards */}
        <div className="stats-grid" style={{ marginBottom: 'var(--space-xl)' }}>
          <StatMini label="Total Deployments" value={deployments.length} icon={<Zap size={18} />} color="blue" />
          <StatMini label="Synced"             value={synced}            icon={<CheckCircle size={18}/>} color="green" />
          <StatMini label="Out of Sync"        value={outOfSync}         icon={<AlertTriangle size={18}/>} color="yellow" />
          <StatMini label="In Progress"        value={progressing}       icon={<Clock size={18}/>} color="purple" />
        </div>

        <div className="section-header">
          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
            <select id="filter-cluster" className="input select" style={{ width: 200 }} value={filterCluster} onChange={e => setFilterCluster(e.target.value)}>
              <option value="">All Clusters</option>
              {CLUSTERS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select id="filter-app" className="input select" style={{ width: 180 }} value={filterApp} onChange={e => setFilterApp(e.target.value)}>
              <option value="">All Apps</option>
              {APPS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <button id="btn-trigger-deploy" className="btn btn-primary" onClick={() => setShowTrigger(true)}>
            <Zap size={15} /> Trigger Deployment
          </button>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Application</th>
                <th>Cluster</th>
                <th>Namespace</th>
                <th>Sync Status</th>
                <th>Health</th>
                <th>Revision</th>
                <th>Started</th>
                <th>Duration</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(dep => {
                const duration = dep.completed_at
                  ? `${Math.round((new Date(dep.completed_at) - new Date(dep.started_at)) / 1000)}s`
                  : '—'
                return (
                  <tr key={dep.id}>
                    <td className="td-primary">{dep.app_name}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Server size={12} color="var(--text-muted)" />
                        <span style={{ fontSize: 13 }}>{dep.cluster_name}</span>
                      </div>
                    </td>
                    <td className="td-mono" style={{ fontSize: 12 }}>{dep.namespace}</td>
                    <td><StatusBadge status={dep.status} /></td>
                    <td><StatusBadge status={dep.health} /></td>
                    <td><code style={{ fontSize: 11, color: 'var(--accent-glow)', background: 'var(--bg-surface)', padding: '2px 6px', borderRadius: 4 }}>{dep.revision}</code></td>
                    <td style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(dep.started_at).toLocaleString()}
                    </td>
                    <td style={{ fontSize: 12, color: dep.completed_at ? 'var(--accent-green)' : 'var(--accent-yellow)' }}>
                      {duration}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 200 }}>{dep.message}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Trigger Modal */}
        {showTrigger && (
          <Modal title="Trigger Deployment" onClose={() => setShowTrigger(false)}
            footer={
              <>
                <button className="btn btn-ghost" onClick={() => setShowTrigger(false)}>Cancel</button>
                <button id="btn-submit-deploy" className="btn btn-primary" onClick={handleTrigger} disabled={loading}>
                  {loading ? <span className="spinner" /> : <Zap size={15} />}
                  {form.dry_run ? 'Dry Run' : 'Deploy'}
                </button>
              </>
            }>
            <div className="form-group">
              <label htmlFor="dep-app">Application *</label>
              <select id="dep-app" className="input select" value={form.app_name} onChange={e => setForm(p => ({ ...p, app_name: e.target.value }))}>
                <option value="">Select application…</option>
                {APPS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="dep-cluster">Target Cluster *</label>
              <select id="dep-cluster" className="input select" value={form.cluster_name} onChange={e => setForm(p => ({ ...p, cluster_name: e.target.value }))}>
                <option value="">Select cluster…</option>
                {CLUSTERS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="dep-namespace">Namespace</label>
              <input id="dep-namespace" className="input" value={form.namespace} onChange={e => setForm(p => ({ ...p, namespace: e.target.value }))} />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginTop: 8, flexDirection: 'row' }}>
              <input id="dep-dryrun" type="checkbox" checked={form.dry_run} onChange={e => setForm(p => ({ ...p, dry_run: e.target.checked }))} />
              <span style={{ fontSize: 13 }}>Dry-run (preview changes without applying)</span>
            </label>
          </Modal>
        )}
      </div>
    </>
  )
}

function StatMini({ label, value, icon, color }) {
  return (
    <div className={`card stat-card ${color}`}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div className="stat-label">{label}</div>
        <div style={{ color: `var(--accent-${color === 'blue' ? 'glow' : color})`, opacity: 0.7 }}>{icon}</div>
      </div>
      <div className={`stat-value ${color}`}>{value}</div>
    </div>
  )
}
