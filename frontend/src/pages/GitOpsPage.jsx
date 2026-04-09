import React, { useState, useEffect } from 'react'
import { GitCommit, GitBranch, RefreshCw, FolderOpen, Clock, Zap } from 'lucide-react'
import { gitopsApi } from '../api/client'
import Topbar from '../components/Topbar'
import StatusBadge from '../components/StatusBadge'

const MOCK_COMMITS = [
  { sha: 'a1b2c3d', message: 'feat: deploy nginx-demo v2.0 to prod clusters',       author: 'Platform Bot',  timestamp: '2026-04-09T06:00:00Z', apps: ['nginx-demo'],         status: 'Synced'    },
  { sha: 'e4f5g6h', message: 'fix: update resource limits for sample-app',           author: 'DevOps Team',   timestamp: '2026-04-08T22:15:00Z', apps: ['sample-app'],        status: 'OutOfSync' },
  { sha: 'i7j8k9l', message: 'chore: add monitoring-stack to platform project',      author: 'SRE Bot',       timestamp: '2026-04-08T18:00:00Z', apps: ['monitoring-stack'],  status: 'Synced'    },
  { sha: 'm1n2o3p', message: 'feat: register azure-aks-prod cluster',               author: 'Cloud Ops',     timestamp: '2026-04-08T14:30:00Z', apps: [],                    status: 'Synced'    },
  { sha: 'q4r5s6t', message: 'style: update kustomize overlays for prod env',       author: 'Platform Bot',  timestamp: '2026-04-08T10:00:00Z', apps: ['sample-app'],        status: 'Synced'    },
]

const REPO_STRUCTURE = {
  'clusters/': {
    'aws-eks-prod/':   ['cluster.yaml', 'kustomization.yaml'],
    'gcp-gke-prod/':   ['cluster.yaml', 'kustomization.yaml'],
    'azure-aks-prod/': ['cluster.yaml', 'kustomization.yaml'],
  },
  'apps/': {
    'nginx-demo/':  ['deployment.yaml', 'service.yaml', 'ingress.yaml'],
    'sample-app/':  ['deployment.yaml', 'service.yaml', 'configmap.yaml'],
    'monitoring/':  ['kustomization.yaml', 'values.yaml'],
  },
  'environments/': {
    'dev/':     ['kustomization.yaml', 'patches/'],
    'staging/': ['kustomization.yaml', 'patches/'],
    'prod/':    ['kustomization.yaml', 'patches/'],
  },
  'argocd/': {
    'applications/': ['nginx-demo-app.yaml', 'sample-app.yaml'],
    'projects/':     ['platform-project.yaml'],
  },
}

export default function GitOpsPage({ toast }) {
  const [gitStatus, setGitStatus] = useState(null)
  const [activeTab, setActiveTab]  = useState('commits')
  const [syncingApp, setSyncingApp] = useState(null)

  useEffect(() => {
    gitopsApi.status().then(r => setGitStatus(r.data)).catch(() => setGitStatus({
      git_repo: 'https://github.com/your-org/kubenexus-gitops',
      branch: 'main',
      last_commit: 'a1b2c3d',
      last_commit_message: 'feat: deploy nginx-demo v2.0 to prod clusters',
      argocd_connected: true,
      total_apps: 3,
      synced_apps: 2,
      out_of_sync_apps: 1,
    }))
  }, [])

  const handleManualSync = async (appName) => {
    setSyncingApp(appName)
    await new Promise(r => setTimeout(r, 1500))
    setSyncingApp(null)
    toast?.success(`'${appName}' sync triggered via ArgoCD`)
  }

  const tabs = [
    { id: 'commits',   label: 'Git Commits', icon: GitCommit },
    { id: 'structure', label: 'Repo Structure', icon: FolderOpen },
    { id: 'sync',      label: 'Sync Control', icon: Zap },
  ]

  return (
    <>
      <Topbar title="GitOps" subtitle="Git-driven deployments — single source of truth" />
      <div className="page-content">

        {/* Status Banner */}
        {gitStatus && (
          <div className="card" style={{ padding: 'var(--space-lg)', marginBottom: 'var(--space-xl)', background: 'rgba(59,130,246,0.06)', borderColor: 'rgba(59,130,246,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 'var(--radius-md)',
                  background: 'linear-gradient(135deg, #1d4ed8, #7c3aed)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24,
                  boxShadow: '0 0 20px rgba(59,130,246,0.3)',
                }}>⎈</div>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 2 }}>ArgoCD GitOps Pipeline</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    <GitBranch size={11} style={{ marginRight: 4 }} />
                    {gitStatus.git_repo} @ {gitStatus.branch}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    HEAD: <code style={{ color: 'var(--accent-glow)' }}>{gitStatus.last_commit}</code>
                    {' — '}{gitStatus.last_commit_message}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 24 }}>
                {[
                  { label: 'Total Apps', value: gitStatus.total_apps,       color: 'var(--accent-glow)'   },
                  { label: 'Synced',     value: gitStatus.synced_apps,      color: 'var(--accent-green)'  },
                  { label: 'Out of Sync',value: gitStatus.out_of_sync_apps, color: 'var(--accent-yellow)' },
                ].map(s => (
                  <div key={s.label} style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.label}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="status-dot" />
                <span style={{ fontSize: 12, color: 'var(--accent-green)' }}>Auto-sync Active</span>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 'var(--space-lg)', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 1 }}>
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} id={`tab-${id}`}
              className="btn"
              style={{
                padding: '8px 18px', fontSize: 13, borderRadius: 'var(--radius-md) var(--radius-md) 0 0',
                background: activeTab === id ? 'var(--bg-card)' : 'transparent',
                color: activeTab === id ? 'var(--text-primary)' : 'var(--text-muted)',
                borderBottom: activeTab === id ? '2px solid var(--accent-primary)' : '2px solid transparent',
                gap: 6,
              }}
              onClick={() => setActiveTab(id)}>
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'commits' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
            {MOCK_COMMITS.map((commit, i) => (
              <div key={i} className="card" style={{ padding: 'var(--space-md) var(--space-lg)', display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <GitCommit size={16} color="var(--accent-primary)" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 3 }}>{commit.message}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, color: 'var(--text-muted)' }}>
                    <span><code style={{ color: 'var(--accent-glow)' }}>{commit.sha}</code></span>
                    <span>by {commit.author}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <Clock size={10} />{new Date(commit.timestamp).toLocaleString()}
                    </span>
                  </div>
                  {commit.apps.length > 0 && (
                    <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                      {commit.apps.map(a => (
                        <span key={a} style={{ fontSize: 10, padding: '1px 8px', borderRadius: 'var(--radius-full)', background: 'rgba(59,130,246,0.12)', color: 'var(--accent-glow)', border: '1px solid rgba(59,130,246,0.2)' }}>
                          {a}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <StatusBadge status={commit.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'structure' && (
          <div className="card" style={{ padding: 'var(--space-lg)' }}>
            <div style={{ marginBottom: 'var(--space-md)', fontSize: 13, color: 'var(--text-muted)' }}>
              GitOps repository structure followed by ArgoCD for all cluster deployments
            </div>
            <RepoTree structure={REPO_STRUCTURE} />
          </div>
        )}

        {activeTab === 'sync' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-md)' }}>
            {['nginx-demo', 'sample-app', 'monitoring-stack'].map(app => (
              <div key={app} className="card" style={{ padding: 'var(--space-lg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-md)' }}>
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>{app}</div>
                    <StatusBadge status={app === 'sample-app' ? 'OutOfSync' : 'Synced'} />
                  </div>
                  <div style={{ fontSize: 28, opacity: 0.3 }}>⎈</div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 'var(--space-md)' }}>
                  Source: <code style={{ color: 'var(--accent-glow)', fontSize: 11 }}>apps/{app}</code> @ main
                </div>
                <button
                  id={`sync-btn-${app}`}
                  className={`btn ${app === 'sample-app' ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ width: '100%', justifyContent: 'center' }}
                  disabled={syncingApp === app}
                  onClick={() => handleManualSync(app)}
                >
                  {syncingApp === app ? <span className="spinner" /> : <RefreshCw size={14} />}
                  {syncingApp === app ? 'Syncing…' : app === 'sample-app' ? 'Sync Now ↑' : 'Re-sync'}
                </button>
              </div>
            ))}
          </div>
        )}

      </div>
    </>
  )
}

function RepoTree({ structure, depth = 0 }) {
  return (
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>
      {Object.entries(structure).map(([key, value]) => (
        <div key={key} style={{ marginLeft: depth * 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', color: Array.isArray(value) ? 'var(--text-secondary)' : 'var(--accent-glow)' }}>
            <span style={{ color: 'var(--text-muted)' }}>{Array.isArray(value) ? '📄' : '📁'}</span>
            <span style={{ fontWeight: Array.isArray(value) ? 400 : 600 }}>{key}</span>
          </div>
          {Array.isArray(value)
            ? value.map(f => (
              <div key={f} style={{ marginLeft: 20 + depth * 20, padding: '2px 0', color: 'var(--text-muted)', fontSize: 12 }}>
                <span style={{ marginRight: 8 }}>📄</span>{f}
              </div>
            ))
            : <RepoTree structure={value} depth={depth + 1} />
          }
        </div>
      ))}
    </div>
  )
}
