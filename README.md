# 🚀 KubeNexus — Unified Multi-Cloud Kubernetes Control Plane

> A GitOps-powered unified control plane for managing AWS EKS, GCP GKE, and Azure AKS clusters from a single pane of glass.

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        KubeNexus Control Plane                      │
│                                                                     │
│  ┌──────────────┐    ┌──────────────┐    ┌─────────────────────┐   │
│  │  React UI    │    │  FastAPI     │    │  ArgoCD             │   │
│  │  Dashboard   │───▶│  Backend     │───▶│  GitOps Engine      │   │
│  └──────────────┘    └──────────────┘    └─────────────────────┘   │
│                            │                        │               │
│                     ┌──────┴──────┐         ┌──────┴──────┐        │
│                     │  Git Repo   │         │  Cluster    │        │
│                     │  (Source)   │         │  Registry   │        │
│                     └─────────────┘         └─────────────┘        │
└─────────────────────────────────────────────────────────────────────┘
         │                    │                      │
         ▼                    ▼                      ▼
  ┌─────────────┐    ┌──────────────┐    ┌───────────────────┐
  │  AWS EKS    │    │  GCP GKE     │    │   Azure AKS       │
  │  Cluster    │    │  Cluster     │    │   Cluster         │
  └─────────────┘    └──────────────┘    └───────────────────┘
```

## 📁 Project Structure

```
kubenexus/
├── backend/                    # FastAPI backend
│   ├── app/
│   │   ├── main.py
│   │   ├── routers/
│   │   ├── models/
│   │   └── services/
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                   # React dashboard
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── api/
│   ├── package.json
│   └── Dockerfile
├── gitops/                     # Git repository structure
│   ├── clusters/               # Cluster-specific configs
│   │   ├── aws-eks-prod/
│   │   ├── gcp-gke-prod/
│   │   └── azure-aks-prod/
│   ├── apps/                   # Application manifests
│   │   ├── sample-app/
│   │   └── nginx-demo/
│   └── environments/           # Env overlays (Kustomize)
│       ├── dev/
│       ├── staging/
│       └── prod/
├── argocd/                     # ArgoCD configurations
│   ├── install/
│   ├── applications/
│   └── projects/
├── helm/                       # Helm charts
│   └── kubenexus-app/
├── scripts/                    # Setup & utility scripts
├── docker-compose.yml
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- kubectl
- Helm 3.x
- ArgoCD CLI
- Access to at least one Kubernetes cluster

### 1. Clone & Setup
```bash
git clone https://github.com/your-org/kubenexus.git
cd kubenexus
```

### 2. Start Local Development
```bash
docker-compose up -d
```

### 3. Install ArgoCD on Control Plane Cluster
```bash
kubectl create namespace argocd
kubectl apply -n argocd -f argocd/install/argocd-install.yaml
```

### 4. Access Dashboard
- UI: http://localhost:3000
- API: http://localhost:8000
- ArgoCD: http://localhost:8080

---

## 📖 Documentation
See `/docs` for detailed setup instructions per cloud provider.
