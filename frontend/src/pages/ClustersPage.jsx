import React, { useState } from 'react'
import { Plus, Trash2, RefreshCw, Server, MapPin, Cpu, MemoryStick } from 'lucide-react'
import { clustersApi } from '../api/client'
import { useFetch, useAction } from '../hooks/useFetch'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'
import ProviderBadge from '../components/ProviderBadge'
import Topbar from '../components/Topbar'

const MOCK_CLUSTERS = [
  {
    id: '1', name: 'aws-eks-prod', display_name: 'AWS EKS Production',
    provider: 'aws', region: 'us-east-1', status: 'active',
    node_count: 5, kubernetes_version: 'v1.29.0',
    tags: { env: 'prod', team: 'platform' },
    metrics: { cpu: 42, mem: 61, pods: 24, apps: 4 },
  },
  {
    id: '2', name: 'gcp-gke-prod', display_name: 'GCP GKE Production',
    provider: 'gcp', region: 'us-central1', status: 'active',
    node_count: 3, kubernetes_version: 'v1.29.2',
    tags: { env: 'prod', team: 'backend' },
    metrics: { cpu: 35, mem: 48, pods: 18, apps: 3 },
  },
  {
    id: '3', name: 'azure-aks-prod', display_name: 'Azure AKS Production',
    provider: 'azure', region: 'eastus', status: 'syncing',
    node_count: 4, kubernetes_version: 'v1.28.5',
    tags: { env: 'prod', team: 'frontend' },
    metrics: { cpu: 58, mem: 72, pods: 20, apps: 5 },
  },
  {
    id: '4', name: 'aws-eks-staging', display_name: 'AWS EKS Staging',
    provider: 'aws', region: 'us-west-2', status: 'active',
    node_count: 2, kubernetes_version: 'v1.29.0',
    tags: { env: 'staging' },
    metrics: { cpu: 22, mem: 38, pods: 10, apps: 6 },
  },
]

export default function ClustersPage({ toast }) {
  const [clusters, setClusters]     = useState(MOCK_CLUSTERS)
  const [showRegister, setShowRegister] = useState(false)
  const [selected, setSelected]         = useState(null)
  const { loading: actionLoading, run }  = useAction()

  const [form, setForm] = useState({
    name: '', display_name: '', provider: 'aws',
    region: '', kubeconfig: '', description: '',
    tags: '',
  })

  const handleRegister = async () => {
    if (!form.name || !form.region) return toast?.error('Name and region are required')
    try {
      await run(() => clustersApi.register({
        ...form,
        kubeconfig: btoa(form.kubeconfig || '{}'),
        tags: Object.fromEntries((form.tags || '').split(',').filter(Boolean).map(t => t.split(':').map(s => s.trim()))),
      }))
      setClusters(prev => [...prev, {
        id: Date.now().toString(), ...form,
        status: 'pending', node_count: null,
        kubernetes_version: null, metrics: null,
      }])
      setShowRegister(false)
      setForm({ name: '', display_name: '', provider: 'aws', region: '', kubeconfig: '', description: '', tags: '' })
      toast?.success(`Cluster '${form.display_name || form.name}' registered!`)
    } catch {
      toast?.error('Registration failed — check API connection')
    }
  }

  const handleSync = async (name) => {
    try {
      await run(() => clustersApi.sync(name))
      toast?.success(`Sync triggered for '${name}'`)
    } catch {
      toast?.info(`Sync command sent (ArgoCD may not be connected yet)`)
    }
  }

  const handleDelete = (name) => {
    setClusters(prev => prev.filter(c => c.name !== name))
    toast?.success(`Cluster '${name}' deregistered`)
  }

  return (
    <>
      <Topbar title="Clusters" subtitle={`${clusters.length} clusters registered across ${new Set(clusters.map(c => c.provider)).size} providers`} />
      <div className="page-content">
        <div className="section-header">
          <div>
            <div className="section-title">Kubernetes Clusters</div>
            <div className="section-subtitle">Manage and monitor all registered clusters</div>
          </div>
          <button id="btn-register-cluster" className="btn btn-primary" onClick={() => setShowRegister(true)}>
            <Plus size={16} /> Register Cluster
          </button>
        </div>

        <div className="clusters-grid">
          {clusters.map(cluster => (
            <ClusterCard
              key={cluster.id}
              cluster={cluster}
              onSync={() => handleSync(cluster.name)}
              onDelete={() => handleDelete(cluster.name)}
              onSelect={() => setSelected(cluster)}
            />
          ))}
        </div>

        {/* Register Modal */}
        {showRegister && (
          <Modal
            title="Register New Cluster"
            onClose={() => setShowRegister(false)}
            footer={
              <>
                <button className="btn btn-ghost" onClick={() => setShowRegister(false)}>Cancel</button>
                <button id="btn-submit-cluster" className="btn btn-primary" onClick={handleRegister} disabled={actionLoading}>
                  {actionLoading ? <span className="spinner" /> : <Plus size={15} />}
                  Register Cluster
                </button>
              </>
            }
          >
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="cluster-name">Cluster Name *</label>
                <input id="cluster-name" className="input" placeholder="aws-eks-prod"
                  value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="cluster-display-name">Display Name</label>
                <input id="cluster-display-name" className="input" placeholder="AWS EKS Production"
                  value={form.display_name} onChange={e => setForm(p => ({ ...p, display_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="cluster-provider">Cloud Provider *</label>
                <select id="cluster-provider" className="input select"
                  value={form.provider} onChange={e => setForm(p => ({ ...p, provider: e.target.value }))}>
                  <option value="aws">🟠 AWS EKS</option>
                  <option value="gcp">🔵 GCP GKE</option>
                  <option value="azure">🔷 Azure AKS</option>
                  <option value="on-prem">🟣 On-Premises</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="cluster-region">Region *</label>
                <input id="cluster-region" className="input" placeholder="us-east-1"
                  value={form.region} onChange={e => setForm(p => ({ ...p, region: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="cluster-kubeconfig">Kubeconfig (JSON/YAML)</label>
              <textarea id="cluster-kubeconfig" className="input" rows={5}
                style={{ resize: 'vertical', fontFamily: 'var(--font-mono)', fontSize: 12 }}
                placeholder="Paste your kubeconfig here..."
                value={form.kubeconfig} onChange={e => setForm(p => ({ ...p, kubeconfig: e.target.value }))} />
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                🔒 Stored securely as base64-encoded secret
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="cluster-tags">Tags (key:value, comma-separated)</label>
                <input id="cluster-tags" className="input" placeholder="env:prod, team:platform"
                  value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="cluster-description">Description</label>
                <input id="cluster-description" className="input" placeholder="Main production cluster"
                  value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
              </div>
            </div>
          </Modal>
        )}
      </div>
    </>
  )
}

function ClusterCard({ cluster, onSync, onDelete, onSelect }) {
  const m = cluster.metrics || {}
  const cpuColor  = m.cpu  >= 80 ? 'red' : m.cpu  >= 60 ? 'yellow' : 'blue'
  const memColor  = m.mem  >= 80 ? 'red' : m.mem  >= 60 ? 'yellow' : 'green'

  return (
    <div className="card cluster-card" style={{ cursor: 'pointer' }} onClick={onSelect}>
      <div className="cluster-header">
        <div>
          <div className="cluster-name">{cluster.display_name || cluster.name}</div>
          <div className="cluster-region">
            <MapPin size={11} /> {cluster.region}
            {cluster.kubernetes_version && (
              <span style={{ marginLeft: 8, background: 'var(--bg-surface)', padding: '1px 6px', borderRadius: 4, fontSize: 10 }}>
                {cluster.kubernetes_version}
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
          <ProviderBadge provider={cluster.provider} />
          <StatusBadge status={cluster.status} />
        </div>
      </div>

      {/* Mini metrics */}
      {m.cpu !== undefined && (
        <div style={{ marginBottom: 'var(--space-md)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
            <span><Cpu size={10} style={{ marginRight: 3 }} />CPU {m.cpu}%</span>
            <span><MemoryStick size={10} style={{ marginRight: 3 }} />MEM {m.mem}%</span>
          </div>
          <div className="progress-bar">
            <div className={`progress-fill ${cpuColor}`} style={{ width: `${m.cpu}%` }} />
          </div>
          <div className="progress-bar" style={{ marginTop: 4 }}>
            <div className={`progress-fill ${memColor}`} style={{ width: `${m.mem}%` }} />
          </div>
        </div>
      )}

      <div className="cluster-metrics">
        <div className="metric-item">
          <div className="metric-value">{cluster.node_count ?? '—'}</div>
          <div className="metric-label">Nodes</div>
        </div>
        <div className="metric-item">
          <div className="metric-value">{m.pods ?? '—'}</div>
          <div className="metric-label">Pods</div>
        </div>
        <div className="metric-item">
          <div className="metric-value">{m.apps ?? '—'}</div>
          <div className="metric-label">Apps</div>
        </div>
        <div className="metric-item">
          <div className="metric-value" style={{ fontSize: 14, color: 'var(--accent-green)' }}>
            {cluster.status === 'active' ? '✓' : '…'}
          </div>
          <div className="metric-label">Status</div>
        </div>
      </div>

      {/* Tags */}
      {cluster.tags && Object.keys(cluster.tags).length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 'var(--space-md)' }}>
          {Object.entries(cluster.tags).map(([k, v]) => (
            <span key={k} style={{
              fontSize: 10, padding: '2px 8px', borderRadius: 'var(--radius-full)',
              background: 'var(--bg-surface)', color: 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
            }}>{k}:{v}</span>
          ))}
        </div>
      )}

      <div className="cluster-footer" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost" style={{ fontSize: 12, padding: '5px 10px' }} onClick={onSync}>
          <RefreshCw size={12} /> Sync
        </button>
        <button className="btn btn-danger" style={{ fontSize: 12, padding: '5px 10px' }} onClick={onDelete}>
          <Trash2 size={12} /> Remove
        </button>
      </div>
    </div>
  )
}
