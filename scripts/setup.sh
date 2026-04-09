#!/usr/bin/env bash
# ============================================================
# KubeNexus Setup Script
# One-command setup for the control plane
# ============================================================

set -euo pipefail

ARGOCD_VERSION="v2.11.0"
ARGOCD_NS="argocd"
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log()  { echo -e "${CYAN}[KubeNexus]${NC} $1"; }
ok()   { echo -e "${GREEN}  ✓${NC} $1"; }
warn() { echo -e "${YELLOW}  ⚠${NC} $1"; }
err()  { echo -e "${RED}  ✗${NC} $1"; exit 1; }

header() {
  echo ""
  echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${CYAN}  $1${NC}"
  echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

# ── Prerequisites ─────────────────────────────────────────────
header "1. Checking Prerequisites"
for cmd in kubectl helm docker; do
  if command -v "$cmd" &>/dev/null; then
    ok "$cmd found: $(command -v $cmd)"
  else
    err "$cmd not found. Please install it first."
  fi
done

# Ensure kubectl has a valid context
CONTEXT=$(kubectl config current-context 2>/dev/null || echo "")
if [[ -z "$CONTEXT" ]]; then
  err "No kubectl context set. Configure kubeconfig first."
fi
ok "kubectl context: $CONTEXT"

# ── Install ArgoCD ────────────────────────────────────────────
header "2. Installing ArgoCD ($ARGOCD_VERSION)"

if kubectl get ns "$ARGOCD_NS" &>/dev/null; then
  warn "Namespace '$ARGOCD_NS' already exists — skipping creation"
else
  kubectl create namespace "$ARGOCD_NS"
  ok "Created namespace: $ARGOCD_NS"
fi

log "Applying ArgoCD install manifests..."
kubectl apply -n "$ARGOCD_NS" \
  -f "https://raw.githubusercontent.com/argoproj/argo-cd/${ARGOCD_VERSION}/manifests/install.yaml"

log "Waiting for ArgoCD pods to be ready (up to 3 minutes)..."
kubectl wait --for=condition=available --timeout=180s \
  deployment/argocd-server -n "$ARGOCD_NS"
ok "ArgoCD server ready!"

# ── Get ArgoCD Admin Password ──────────────────────────────────
header "3. ArgoCD Credentials"
ARGOCD_PWD=$(kubectl -n "$ARGOCD_NS" get secret argocd-initial-admin-secret \
  -o jsonpath="{.data.password}" | base64 -d 2>/dev/null || echo "unavailable")
ok "ArgoCD admin password: ${ARGOCD_PWD}"

# ── Port-forward ArgoCD ────────────────────────────────────────
header "4. Exposing ArgoCD UI"
log "Port-forwarding ArgoCD to localhost:8080..."
kubectl port-forward svc/argocd-server -n "$ARGOCD_NS" 8080:443 &>/dev/null &
PF_PID=$!
ok "ArgoCD available at: https://localhost:8080  (PID: $PF_PID)"

# ── Apply KubeNexus ArgoCD Configs ────────────────────────────
header "5. Applying KubeNexus ArgoCD Project"
if [[ -f "argocd/projects/kubenexus-project.yaml" ]]; then
  kubectl apply -f argocd/projects/kubenexus-project.yaml
  ok "Applied KubeNexus ArgoCD project"
fi

# ── Start Docker Compose ───────────────────────────────────────
header "6. Starting KubeNexus Services"
if command -v docker &>/dev/null; then
  docker-compose up -d --build
  ok "Services started! Dashboard: http://localhost:3000"
  ok "API Docs:      http://localhost:8000/docs"
  ok "ArgoCD UI:     https://localhost:8080"
fi

header "✅ KubeNexus Setup Complete!"
echo ""
echo "  🎯 Dashboard:  http://localhost:3000"
echo "  📡 API:        http://localhost:8000"
echo "  📖 API Docs:   http://localhost:8000/docs"
echo "  ⎈ ArgoCD:     https://localhost:8080"
echo "  🔑 User:       admin / ${ARGOCD_PWD}"
echo ""
echo "  Next: Register your clusters via the UI or API:"
echo "  curl -X POST http://localhost:8000/api/v1/clusters \\"
echo "       -H 'Content-Type: application/json' \\"
echo "       -d '{\"name\":\"my-cluster\",\"provider\":\"aws\",...}'"
echo ""
