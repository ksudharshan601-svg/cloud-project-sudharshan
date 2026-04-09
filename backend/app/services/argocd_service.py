"""
ArgoCD Service - Full ArgoCD REST API client
"""

from typing import Optional, Dict, Any, List
import httpx

from app.core.config import settings
from app.core.logger import logger


class ArgoCDService:
    """ArgoCD REST API client for application and cluster management."""

    def __init__(self):
        self.base_url = settings.ARGOCD_URL
        self.token: Optional[str] = settings.ARGOCD_TOKEN

    async def _get_token(self) -> str:
        """Authenticate and retrieve ArgoCD JWT token."""
        async with httpx.AsyncClient(verify=False) as client:
            resp = await client.post(
                f"{self.base_url}/api/v1/session",
                json={
                    "username": settings.ARGOCD_USERNAME,
                    "password": settings.ARGOCD_PASSWORD,
                },
                timeout=15,
            )
            resp.raise_for_status()
            self.token = resp.json()["token"]
            return self.token

    def _headers(self) -> Dict[str, str]:
        return {"Authorization": f"Bearer {self.token}"} if self.token else {}

    async def list_applications(self) -> List[Dict]:
        """List all ArgoCD applications."""
        async with httpx.AsyncClient(verify=False) as client:
            resp = await client.get(
                f"{self.base_url}/api/v1/applications",
                headers=self._headers(),
                timeout=15,
            )
            resp.raise_for_status()
            return resp.json().get("items", [])

    async def create_application(self, app_spec: Dict) -> Dict:
        """Create an ArgoCD Application resource."""
        async with httpx.AsyncClient(verify=False) as client:
            resp = await client.post(
                f"{self.base_url}/api/v1/applications",
                json=app_spec,
                headers=self._headers(),
                timeout=30,
            )
            resp.raise_for_status()
            return resp.json()

    async def sync_application(self, app_name: str, revision: str = "HEAD", prune: bool = False) -> Dict:
        """Trigger sync for an ArgoCD application."""
        payload = {"revision": revision, "prune": prune, "dryRun": False}
        async with httpx.AsyncClient(verify=False) as client:
            resp = await client.post(
                f"{self.base_url}/api/v1/applications/{app_name}/sync",
                json=payload,
                headers=self._headers(),
                timeout=30,
            )
            resp.raise_for_status()
            return resp.json()

    async def delete_application(self, app_name: str, cascade: bool = True) -> bool:
        """Delete an ArgoCD application."""
        async with httpx.AsyncClient(verify=False) as client:
            resp = await client.delete(
                f"{self.base_url}/api/v1/applications/{app_name}",
                params={"cascade": cascade},
                headers=self._headers(),
                timeout=15,
            )
            return resp.status_code in (200, 204)

    async def get_app_resource_tree(self, app_name: str) -> Dict:
        """Get the full resource tree of a deployed application."""
        async with httpx.AsyncClient(verify=False) as client:
            resp = await client.get(
                f"{self.base_url}/api/v1/applications/{app_name}/resource-tree",
                headers=self._headers(),
                timeout=15,
            )
            resp.raise_for_status()
            return resp.json()

    def build_argocd_app_manifest(
        self,
        app_name: str,
        namespace: str,
        cluster_server_url: str,
        repo_url: str,
        path: str,
        revision: str = "HEAD",
        auto_sync: bool = True,
        project: str = "default",
    ) -> Dict:
        """Build an ArgoCD Application YAML/dict for a given cluster & app."""
        sync_policy = {
            "automated": {
                "prune": True,
                "selfHeal": True,
                "allowEmpty": False,
            },
            "syncOptions": [
                "CreateNamespace=true",
                "PrunePropagationPolicy=foreground",
            ],
            "retry": {
                "limit": 5,
                "backoff": {
                    "duration": "5s",
                    "factor": 2,
                    "maxDuration": "3m",
                },
            },
        } if auto_sync else {}

        return {
            "apiVersion": "argoproj.io/v1alpha1",
            "kind": "Application",
            "metadata": {
                "name": app_name,
                "namespace": "argocd",
                "labels": {
                    "app.kubernetes.io/managed-by": "kubenexus",
                },
                "finalizers": ["resources-finalizer.argocd.argoproj.io"],
            },
            "spec": {
                "project": project,
                "source": {
                    "repoURL": repo_url,
                    "targetRevision": revision,
                    "path": path,
                },
                "destination": {
                    "server": cluster_server_url,
                    "namespace": namespace,
                },
                "syncPolicy": sync_policy,
                "revisionHistoryLimit": 10,
            },
        }
