"""
Pydantic Models for KubeNexus
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from enum import Enum
from datetime import datetime


class CloudProvider(str, Enum):
    AWS = "aws"
    GCP = "gcp"
    AZURE = "azure"
    ON_PREM = "on-prem"


class ClusterStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    SYNCING = "syncing"
    ERROR = "error"
    PENDING = "pending"


class DeploymentStatus(str, Enum):
    SYNCED = "Synced"
    OUT_OF_SYNC = "OutOfSync"
    UNKNOWN = "Unknown"
    PROGRESSING = "Progressing"


class HealthStatus(str, Enum):
    HEALTHY = "Healthy"
    DEGRADED = "Degraded"
    PROGRESSING = "Progressing"
    MISSING = "Missing"
    SUSPENDED = "Suspended"


# ── Cluster Models ─────────────────────────────────────────────────────────
class ClusterCreate(BaseModel):
    name: str = Field(..., min_length=3, max_length=63)
    display_name: str
    provider: CloudProvider
    region: str
    kubeconfig: str = Field(..., description="Base64-encoded kubeconfig")
    tags: Dict[str, str] = {}
    description: Optional[str] = None

    class Config:
        json_schema_extra = {
            "example": {
                "name": "aws-eks-production",
                "display_name": "AWS EKS Production",
                "provider": "aws",
                "region": "us-east-1",
                "kubeconfig": "<base64-encoded-kubeconfig>",
                "tags": {"env": "prod", "team": "platform"},
                "description": "Main production EKS cluster"
            }
        }


class ClusterResponse(BaseModel):
    id: str
    name: str
    display_name: str
    provider: CloudProvider
    region: str
    status: ClusterStatus
    health: Optional[str] = None
    node_count: Optional[int] = None
    kubernetes_version: Optional[str] = None
    argocd_server_url: Optional[str] = None
    tags: Dict[str, str] = {}
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    metrics: Optional[Dict[str, Any]] = None


class ClusterUpdate(BaseModel):
    display_name: Optional[str] = None
    description: Optional[str] = None
    tags: Optional[Dict[str, str]] = None


# ── Application Models ──────────────────────────────────────────────────────
class AppSource(BaseModel):
    repo_url: str
    path: str
    target_revision: str = "HEAD"
    helm_values: Optional[Dict[str, Any]] = None
    kustomize_version: Optional[str] = None


class AppDestination(BaseModel):
    cluster_name: str
    namespace: str = "default"


class ApplicationCreate(BaseModel):
    name: str = Field(..., min_length=3, max_length=63)
    project: str = "default"
    source: AppSource
    destinations: List[AppDestination]
    sync_policy: str = "automated"
    description: Optional[str] = None

    class Config:
        json_schema_extra = {
            "example": {
                "name": "nginx-demo",
                "project": "default",
                "source": {
                    "repo_url": "https://github.com/org/kubenexus-gitops",
                    "path": "apps/nginx-demo",
                    "target_revision": "main"
                },
                "destinations": [
                    {"cluster_name": "aws-eks-prod", "namespace": "demo"},
                    {"cluster_name": "gcp-gke-prod", "namespace": "demo"}
                ],
                "sync_policy": "automated"
            }
        }


class ApplicationResponse(BaseModel):
    id: str
    name: str
    project: str
    source: AppSource
    destinations: List[AppDestination]
    sync_status: DeploymentStatus
    health_status: HealthStatus
    sync_policy: str
    last_synced_at: Optional[datetime] = None
    created_at: datetime
    message: Optional[str] = None


# ── Deployment Models ────────────────────────────────────────────────────────
class DeploymentCreate(BaseModel):
    app_name: str
    cluster_name: str
    namespace: str = "default"
    image_tag: Optional[str] = None
    values_override: Optional[Dict[str, Any]] = None
    dry_run: bool = False


class DeploymentResponse(BaseModel):
    id: str
    app_name: str
    cluster_name: str
    namespace: str
    status: DeploymentStatus
    health: HealthStatus
    started_at: datetime
    completed_at: Optional[datetime] = None
    message: Optional[str] = None
    revision: Optional[str] = None


# ── GitOps Models ────────────────────────────────────────────────────────────
class GitCommitRequest(BaseModel):
    message: str
    files: Dict[str, str]  # path -> content
    branch: str = "main"
    author_name: str = "KubeNexus Bot"
    author_email: str = "bot@kubenexus.io"


class SyncRequest(BaseModel):
    app_name: str
    cluster_name: str
    revision: Optional[str] = None
    prune: bool = False
    force: bool = False
