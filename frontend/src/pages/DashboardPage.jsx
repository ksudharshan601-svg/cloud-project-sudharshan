import React, { useEffect, useState } from 'react'
import { Server, Rocket, GitBranch, Zap, TrendingUp, Clock, CheckCircle, AlertTriangle } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { healthApi, clustersApi, appsApi, aiApi } from '../api/client'
import StatusBadge from '../components/StatusBadge'
import ProviderBadge from '../components/ProviderBadge'
import Topbar from '../components/Topbar'

/* ── Mock time-series data ─────────────────────────────────── */
const DEPLOY_TREND = [
  { time: '00:00', deployments: 2, synced: 2 },
  { time: '04:00', deployments: 4, synced: 3 },
  { time: '08:00', deployments: 8, synced: 7 },
  { time: '12:00', deployments: 12, synced: 11 },
  { time: '16:00', deployments: 7, synced: 7 },
  { time: '20:00', deployments: 5, synced: 5 },
  { time: 'Now',   deployments: 3, synced: 3 },
]

const SYNC_PIE = [
  { name: 'Synced',      value: 4, color: '#22c55e' },
  { name: 'OutOfSync',   value: 1, color: '#f59e0b' },
  { name: 'Progressing', value: 1, color: '#3b82f6' },
]

const RECENT_EVENTS = [
  { time: '2m ago',  event: 'nginx-demo synced to aws-eks-prod',     type: 'success' },
  { time: '8m ago',  event: 'Cluster gcp-gke-prod health check OK',  type: 'success' },
  { time: '15m ago', event: 'sample-app out-of-sync on azure-aks',   type: 'warning' },
  { time: '1h ago',  event: 'ArgoCD auto-sync triggered for 3 apps', type: 'info'    },
  { time: '2h ago',  event: 'New cluster aws-eks-staging registered', type: 'info'   },
]

const EVENT_COLOR = { success: 'var(--accent-green)', warning: 'var(--accent-yellow)', info: 'var(--accent-glow)' }

export default function DashboardPage({ onNavigate }) {
  const [metrics, setMetrics]   = useState(null)
  const [clusters, setClusters] = useState([])
  const [apps, setApps]         = useState([])
  const [aiInsight, setAiInsight] = useState('')
  const [aiLoading, setAiLoading] = useState(false)

  useEffect(() => {
    healthApi.metrics().then(r => setMetrics(r.data)).catch(() => {})
    clustersApi.list().then(r => setClusters(r.data)).catch(() => {})
    appsApi.list().then(r => setApps(r.data)).catch(() => {})
  }, [])

  const fetchAIInsights = async (clusterName) => {
    if (!clusterName) return
    setAiLoading(true)
    try {
        const { data } = await aiApi.getInsights(clusterName)
        setAiInsight(data.insights)
    } catch (err) {
        setAiInsight("Unable to fetch AI insights. Ensure your GOOGLE_API_KEY is valid.")
    } finally {
        setAiLoading(false)
    }
  }

  const clusterStats = metrics?.clusters || { total: 3, active: 3, syncing: 0, error: 0 }
  const appStats     = metrics?.applications || { total: 6, synced: 4, out_of_sync: 1, degraded: 0 }

  return (
    <>
      <Topbar title="Dashboard" subtitle="Unified Multi-Cloud Control Plane Overview" />
      <div className="page-content">

        {/* ── Stats Row ─────────────────────────────────────── */}
        <div className="stats-grid">
          <StatCard title="Total Clusters" value={clusterStats.total} color="blue"
            icon={<Server size={20} />} sub={`${clusterStats.active} active`} onClick={() => onNavigate('clusters')} />
          <StatCard title="Applications" value={appStats.total} color="purple"
            icon={<Rocket size={20} />} sub={`${appStats.synced} synced`} onClick={() => onNavigate('applications')} />
          <StatCard title="Deployments Today" value={metrics?.deployments_today ?? 12} color="green"
            icon={<Zap size={20} />} sub="↑ 8 vs yesterday" />
          <StatCard title="Git Commits" value={metrics?.git_commits_today ?? 7} color="yellow"
            icon={<GitBranch size={20} />} sub="Today" onClick={() => onNavigate('gitops')} />
        </div>

        {/* ── Charts Row ──────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 'var(--space-md)', marginBottom: 'var(--space-xl)' }}>
          {/* Deployment Trend */}
          <div className="card" style={{ padding: 'var(--space-lg)' }}>
            <div className="section-header" style={{ marginBottom: 'var(--space-md)' }}>
              <div>
                <div className="section-title">Deployment Activity</div>
                <div className="section-subtitle">Deployments over the last 24h</div>
              </div>
              <span className="badge badge-green"><CheckCircle size={10} /> All Healthy</span>
            </div>
            <div style={{ height: 180 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={DEPLOY_TREND} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="gDeploy" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="gSynced" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#111d35', border: '1px solid #1e3a5f', borderRadius: 8 }}
                    labelStyle={{ color: '#f1f5f9' }}
                  />
                  <Area type="monotone" dataKey="deployments" stroke="#3b82f6" strokeWidth={2} fill="url(#gDeploy)" />
                  <Area type="monotone" dataKey="synced"      stroke="#22c55e" strokeWidth={2} fill="url(#gSynced)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sync Status Pie */}
          <div className="card" style={{ padding: 'var(--space-lg)' }}>
            <div className="section-title" style={{ marginBottom: 'var(--space-md)' }}>Sync Status</div>
            <div style={{ height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={SYNC_PIE} cx="50%" cy="50%" innerRadius={45} outerRadius={65}
                    dataKey="value" paddingAngle={3} stroke="none">
                    {SYNC_PIE.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#111d35', border: '1px solid #1e3a5f', borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {SYNC_PIE.map(s => (
                <div key={s.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, boxShadow: `0 0 6px ${s.color}` }} />
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.name}</span>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── AI Insights Row ────────────────────────────────────────── */}
        <div className="card ai-card" style={{ padding: 'var(--space-lg)', marginBottom: 'var(--space-xl)', border: '1px solid var(--accent-purple)', background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.05), transparent)' }}>
            <div className="section-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="ai-pulse" style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--accent-purple)', boxShadow: '0 0 10px var(--accent-purple)' }} />
                    <div className="section-title">KubeNexus AI Advisor</div>
                </div>
                <span className="badge badge-purple" style={{ textTransform: 'uppercase', fontSize: 10 }}>Powered by Gemini 1.5</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr', gap: 'var(--space-lg)', marginTop: 'var(--space-md)' }}>
                <div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>Select cluster for analysis:</div>
                    <select className="input" style={{ width: '100%', padding: '8px' }} onChange={(e) => fetchAIInsights(e.target.value)}>
                        <option value="">Choose cluster...</option>
                        {clusters.map(c => <option key={c.name} value={c.name}>{c.display_name}</option>)}
                        {!clusters.length && <option value="aws-eks-prod">AWS EKS Production</option>}
                    </select>
                </div>
                <div style={{ background: 'rgba(0,0,0,0.2)', padding: 'var(--space-md)', borderRadius: 8, minHeight: 80 }}>
                    {aiLoading ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-muted)', fontSize: 13 }}>
                            <div className="spinner-small" /> Analyzing cluster telemetry...
                        </div>
                    ) : aiInsight ? (
                        <div style={{ fontSize: 13, color: 'var(--text-primary)', whiteSpace: 'pre-line' }}>{aiInsight}</div>
                    ) : (
                        <div style={{ color: 'var(--text-muted)', fontSize: 13, fontStyle: 'italic' }}>
                            Select a cluster to generate real-time AI recommendations and health optimization insights.
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* ── Bottom Row ──────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
          {/* Registered Clusters */}
          <div className="card" style={{ padding: 'var(--space-lg)' }}>
            <div className="section-header">
              <div className="section-title">Registered Clusters</div>
              <button className="btn btn-ghost" style={{ fontSize: 12, padding: '5px 12px' }}
                onClick={() => onNavigate('clusters')}>View all →</button>
            </div>
            {clusters.length === 0
              ? <MockClusterList onNavigate={onNavigate} />
              : clusters.slice(0, 4).map(c => (
                <div key={c.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{c.display_name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.region}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ProviderBadge provider={c.provider} />
                    <StatusBadge status={c.status} />
                  </div>
                </div>
              ))
            }
          </div>

          {/* Recent Activity */}
          <div className="card" style={{ padding: 'var(--space-lg)' }}>
            <div className="section-header">
              <div className="section-title">Recent Events</div>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Live feed</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {RECENT_EVENTS.map((e, i) => (
                <div key={i} style={{ display: 'flex', gap: 10 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: EVENT_COLOR[e.type], marginTop: 4, flexShrink: 0, boxShadow: `0 0 6px ${EVENT_COLOR[e.type]}` }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.4 }}>{e.event}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Clock size={10} />{e.time}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </>
  )
}

function StatCard({ title, value, color, icon, sub, onClick }) {
  return (
    <div className={`card stat-card ${color}`} style={{ cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-sm)' }}>
        <div className="stat-label">{title}</div>
        <div style={{ color: `var(--accent-${color === 'blue' ? 'glow' : color})`, opacity: 0.7 }}>{icon}</div>
      </div>
      <div className={`stat-value ${color}`}>{value}</div>
      <div className="stat-change">{sub}</div>
    </div>
  )
}

function MockClusterList({ onNavigate }) {
  const MOCK = [
    { name: 'AWS EKS Production',  region: 'us-east-1',      provider: 'aws',   status: 'active'  },
    { name: 'GCP GKE Production',  region: 'us-central1',    provider: 'gcp',   status: 'active'  },
    { name: 'Azure AKS Production',region: 'eastus',          provider: 'azure', status: 'syncing' },
  ]
  return (
    <>
      {MOCK.map(c => (
        <div key={c.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.region}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ProviderBadge provider={c.provider} />
            <StatusBadge status={c.status} />
          </div>
        </div>
      ))}
      <div style={{ textAlign: 'center', marginTop: 12 }}>
        <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={() => onNavigate('clusters')}>
          Register your clusters →
        </button>
      </div>
    </>
  )
}
