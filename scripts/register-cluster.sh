#!/usr/bin/env bash
# ============================================================
# KubeNexus — Register a cluster via the CLI
# Usage: ./scripts/register-cluster.sh <name> <provider> <region> <kubeconfig-path>
# ============================================================

set -euo pipefail

API_URL="${KUBENEXUS_API:-http://localhost:8000/api/v1}"
NAME="${1:-my-cluster}"
PROVIDER="${2:-aws}"       # aws | gcp | azure | on-prem
REGION="${3:-us-east-1}"
KUBECONFIG_PATH="${4:-$HOME/.kube/config}"

if [[ ! -f "$KUBECONFIG_PATH" ]]; then
  echo "❌ Kubeconfig not found: $KUBECONFIG_PATH" && exit 1
fi

KUBECONFIG_B64=$(base64 -w0 "$KUBECONFIG_PATH")
DISPLAY_NAME="${NAME//-/ }"

echo "⎈ Registering cluster: $NAME ($PROVIDER / $REGION)"

RESPONSE=$(curl -sf -X POST "${API_URL}/clusters" \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"${NAME}\",
    \"display_name\": \"${DISPLAY_NAME^}\",
    \"provider\": \"${PROVIDER}\",
    \"region\": \"${REGION}\",
    \"kubeconfig\": \"${KUBECONFIG_B64}\",
    \"tags\": {\"registered-by\": \"cli\"},
    \"description\": \"Registered via CLI\"
  }")

echo "✅ Cluster registered successfully!"
echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"
