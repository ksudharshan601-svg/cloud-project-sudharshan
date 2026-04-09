import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL || '/api/v1'

const api = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// ── Clusters ─────────────────────────────────────────────────
export const clustersApi = {
  list:       (params = {}) => api.get('/clusters', { params }),
  get:        (name)        => api.get(`/clusters/${name}`),
  register:   (data)        => api.post('/clusters', data),
  update:     (name, data)  => api.put(`/clusters/${name}`, data),
  deregister: (name)        => api.delete(`/clusters/${name}`),
  health:     (name)        => api.get(`/clusters/${name}/health`),
  sync:       (name)        => api.post(`/clusters/${name}/sync`),
}

// ── Applications ─────────────────────────────────────────────
export const appsApi = {
  list:   (params = {}) => api.get('/apps', { params }),
  get:    (name)        => api.get(`/apps/${name}`),
  create: (data)        => api.post('/apps', data),
  delete: (name)        => api.delete(`/apps/${name}`),
  sync:   (name, rev)   => api.post(`/apps/${name}/sync`, {}, { params: { revision: rev } }),
  status: (name)        => api.get(`/apps/${name}/status`),
  diff:   (name)        => api.get(`/apps/${name}/diff`),
}

// ── Deployments ──────────────────────────────────────────────
export const deploymentsApi = {
  list:    (params = {}) => api.get('/deployments', { params }),
  get:     (id)          => api.get(`/deployments/${id}`),
  trigger: (data)        => api.post('/deployments', data),
  summary: (cluster)     => api.get(`/deployments/cluster/${cluster}/summary`),
}

// ── GitOps ───────────────────────────────────────────────────
export const gitopsApi = {
  status:      ()      => api.get('/gitops/status'),
  commits:     (n=10)  => api.get('/gitops/commits', { params: { limit: n } }),
  commit:      (data)  => api.post('/gitops/commit', data),
  sync:        (data)  => api.post('/gitops/sync', data),
  history:     (app)   => api.get(`/gitops/applications/${app}/history`),
  repoStructure: ()    => api.get('/gitops/repo/structure'),
}

// ── AI ───────────────────────────────────────────────────────
export const aiApi = {
  getInsights: (cluster) => api.get(`/ai/insights/${cluster}`),
  optimize:    (data)    => api.post('/ai/optimize', data),
}

// ── Health ───────────────────────────────────────────────────
export const healthApi = {
  check:   () => api.get('/health'),
  ready:   () => api.get('/ready'),
  metrics: () => api.get('/metrics'),
}

export default api
