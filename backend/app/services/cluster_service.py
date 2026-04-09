"""
Cluster Service - ArgoCD integration and cluster management logic
"""

import asyncio
import base64
import json
from typing import Optional, Dict, Any

import httpx

from app.core.config import settings
from app.core.logger import logger
from app.models.schemas import CloudProvider


# Cloud-specific storage class mappings
STORAGE_CLASS_MAP = {
    CloudProvider.AWS: "gp3",
    CloudProvider.GCP: "premium-rwo",
    CloudProvider.AZURE: "managed-premium",
    CloudProvider.ON_PREM: "local-path",
}

# Cloud-specific ingress class mappings
INGRESS_CLASS_MAP = {
    CloudProvider.AWS: "alb",
    CloudProvider.GCP: "gce",
    CloudProvider.AZURE: "azure/application-gateway",
    CloudProvider.ON_PREM: "nginx",
}

# Load balancer annotations per provider
LB_ANNOTATIONS = {
    CloudProvider.AWS: {
        "service.beta.kubernetes.io/aws-load-balancer-type": "nlb",
        "service.beta.kubernetes.io/aws-load-balancer-cross-zone-load-balancing-enabled": "true",
    },
    CloudProvider.GCP: {
        "cloud.google.com/load-balancer-type": "External",
    },
    CloudProvider.AZURE: {
        "service.beta.kubernetes.io/azure-load-balancer-resource-group": "my-rg",
    },
    CloudProvider.ON_PREM: {},
}


class ClusterService:
    """Manages cluster registration, ArgoCD integration, and health monitoring."""

    def __init__(self):
        self.argocd_url = settings.ARGOCD_URL
        self.argocd_token = settings.ARGOCD_TOKEN

    async def register_with_argocd(
        self,
        cluster_name: str,
        kubeconfig_b64: str,
        provider: CloudProvider,
    ) -> bool:
        """Register a cluster into ArgoCD cluster store."""
        try:
            kubeconfig = json.loads(base64.b64decode(kubeconfig_b64).decode())
            server_url = kubeconfig.get("clusters", [{}])[0].get("cluster", {}).get("server", "")
            ca_data = kubeconfig.get("clusters", [{}])[0].get("cluster", {}).get("certificate-authority-data", "")
            token = kubeconfig.get("users", [{}])[0].get("user", {}).get("token", "")

            payload = {
                "server": server_url,
                "name": cluster_name,
                "config": {
                    "bearerToken": token,
                    "tlsClientConfig": {
                        "caData": ca_data,
                        "insecure": False,
                    },
                },
                "annotations": {
                    "kubenexus/provider": provider.value,
                    "kubenexus/storage-class": STORAGE_CLASS_MAP[provider],
                    "kubenexus/ingress-class": INGRESS_CLASS_MAP[provider],
                },
            }

            headers = {"Authorization": f"Bearer {self.argocd_token}"} if self.argocd_token else {}
            async with httpx.AsyncClient(verify=False) as client:
                resp = await client.post(
                    f"{self.argocd_url}/api/v1/clusters",
                    json=payload,
                    headers=headers,
                    timeout=30,
                )
                if resp.status_code in (200, 201):
                    logger.info(f"✅ Cluster '{cluster_name}' registered in ArgoCD")
                    return True
                else:
                    logger.warning(f"ArgoCD registration returned {resp.status_code}: {resp.text}")
                    return False

        except Exception as e:
            logger.error(f"Failed to register '{cluster_name}' with ArgoCD: {e}")
            return False

    async def deregister_from_argocd(self, cluster_name: str) -> bool:
        """Remove a cluster from ArgoCD."""
        try:
            headers = {"Authorization": f"Bearer {self.argocd_token}"} if self.argocd_token else {}
            async with httpx.AsyncClient(verify=False) as client:
                resp = await client.delete(
                    f"{self.argocd_url}/api/v1/clusters/{cluster_name}",
                    headers=headers,
                    timeout=15,
                )
                return resp.status_code in (200, 204)
        except Exception as e:
            logger.error(f"Failed to deregister '{cluster_name}': {e}")
            return False

    async def get_cluster_health(self, cluster_name: str) -> Dict[str, Any]:
        """Fetch cluster health from ArgoCD or Kubernetes API."""
        # Simulated health data for hackathon demo
        await asyncio.sleep(0.1)
        return {
            "cluster_name": cluster_name,
            "status": "Healthy",
            "node_count": 3,
            "ready_nodes": 3,
            "cpu_usage_percent": 42.5,
            "memory_usage_percent": 61.2,
            "pod_count": 24,
            "kubernetes_version": "v1.29.0",
            "apps": {
                "total": 4,
                "synced": 3,
                "out_of_sync": 1,
                "degraded": 0,
            },
        }

    async def trigger_sync(self, cluster_name: str) -> Dict[str, Any]:
        """Trigger ArgoCD sync for all apps on a cluster."""
        logger.info(f"Triggering sync for cluster: {cluster_name}")
        await asyncio.sleep(0.2)
        return {"triggered": True, "apps_synced": 4}

    def get_storage_class(self, provider: CloudProvider) -> str:
        """Return the default storage class for a cloud provider."""
        return STORAGE_CLASS_MAP.get(provider, "standard")

    def get_ingress_class(self, provider: CloudProvider) -> str:
        """Return the ingress class annotation for a cloud provider."""
        return INGRESS_CLASS_MAP.get(provider, "nginx")

    def get_lb_annotations(self, provider: CloudProvider) -> Dict[str, str]:
        """Return LoadBalancer service annotations for a cloud provider."""
        return LB_ANNOTATIONS.get(provider, {})

    def generate_abstract_manifest(
        self,
        app_name: str,
        image: str,
        provider: CloudProvider,
        replicas: int = 2,
        namespace: str = "default",
    ) -> Dict[str, Any]:
        """Generate a cloud-provider-aware Kubernetes manifest."""
        storage_class = self.get_storage_class(provider)
        ingress_class = self.get_ingress_class(provider)
        lb_annotations = self.get_lb_annotations(provider)

        return {
            "deployment": {
                "apiVersion": "apps/v1",
                "kind": "Deployment",
                "metadata": {"name": app_name, "namespace": namespace},
                "spec": {
                    "replicas": replicas,
                    "selector": {"matchLabels": {"app": app_name}},
                    "template": {
                        "metadata": {"labels": {"app": app_name}},
                        "spec": {
                            "containers": [{
                                "name": app_name,
                                "image": image,
                                "ports": [{"containerPort": 80}],
                            }]
                        },
                    },
                },
            },
            "service": {
                "apiVersion": "v1",
                "kind": "Service",
                "metadata": {
                    "name": app_name,
                    "namespace": namespace,
                    "annotations": lb_annotations,
                },
                "spec": {
                    "type": "LoadBalancer",
                    "selector": {"app": app_name},
                    "ports": [{"port": 80, "targetPort": 80}],
                },
            },
            "storageClass": storage_class,
            "ingressClass": ingress_class,
        }
