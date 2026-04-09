"""
Cluster Router - Register and manage Kubernetes clusters
"""

from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from typing import List, Optional
import uuid
from datetime import datetime

from app.models.schemas import ClusterCreate, ClusterResponse, ClusterUpdate, ClusterStatus, CloudProvider
from app.services.cluster_service import ClusterService
from app.core.logger import logger

router = APIRouter()

# In-memory store for hackathon demo (replace with DB in production)
_clusters: dict = {}


def get_cluster_service() -> ClusterService:
    return ClusterService()


@router.get("/", response_model=List[ClusterResponse])
async def list_clusters(
    provider: Optional[CloudProvider] = None,
    status: Optional[ClusterStatus] = None,
):
    """List all registered clusters with optional filtering."""
    clusters = list(_clusters.values())
    if provider:
        clusters = [c for c in clusters if c["provider"] == provider]
    if status:
        clusters = [c for c in clusters if c["status"] == status]
    return clusters


@router.post("/", response_model=ClusterResponse, status_code=201)
async def register_cluster(
    cluster: ClusterCreate,
    background_tasks: BackgroundTasks,
    service: ClusterService = Depends(get_cluster_service),
):
    """Register a new Kubernetes cluster into the control plane."""
    if cluster.name in _clusters:
        raise HTTPException(status_code=409, detail=f"Cluster '{cluster.name}' already registered")

    cluster_id = str(uuid.uuid4())
    now = datetime.utcnow()

    cluster_data = {
        "id": cluster_id,
        "name": cluster.name,
        "display_name": cluster.display_name,
        "provider": cluster.provider,
        "region": cluster.region,
        "status": ClusterStatus.PENDING,
        "node_count": None,
        "kubernetes_version": None,
        "tags": cluster.tags,
        "description": cluster.description,
        "created_at": now,
        "updated_at": now,
        "metrics": None,
    }

    _clusters[cluster.name] = cluster_data
    logger.info(f"Cluster registered: {cluster.name} ({cluster.provider}) in {cluster.region}")

    # Register with ArgoCD in background
    background_tasks.add_task(
        service.register_with_argocd,
        cluster.name,
        cluster.kubeconfig,
        cluster.provider,
    )

    return cluster_data


@router.get("/{cluster_name}", response_model=ClusterResponse)
async def get_cluster(cluster_name: str):
    """Get details for a specific cluster."""
    if cluster_name not in _clusters:
        raise HTTPException(status_code=404, detail=f"Cluster '{cluster_name}' not found")
    return _clusters[cluster_name]


@router.put("/{cluster_name}", response_model=ClusterResponse)
async def update_cluster(cluster_name: str, update: ClusterUpdate):
    """Update cluster metadata."""
    if cluster_name not in _clusters:
        raise HTTPException(status_code=404, detail=f"Cluster '{cluster_name}' not found")

    cluster = _clusters[cluster_name]
    if update.display_name:
        cluster["display_name"] = update.display_name
    if update.description is not None:
        cluster["description"] = update.description
    if update.tags is not None:
        cluster["tags"] = update.tags
    cluster["updated_at"] = datetime.utcnow()

    return cluster


@router.delete("/{cluster_name}", status_code=204)
async def deregister_cluster(
    cluster_name: str,
    service: ClusterService = Depends(get_cluster_service),
):
    """Deregister a cluster from the control plane."""
    if cluster_name not in _clusters:
        raise HTTPException(status_code=404, detail=f"Cluster '{cluster_name}' not found")

    await service.deregister_from_argocd(cluster_name)
    del _clusters[cluster_name]
    logger.info(f"Cluster deregistered: {cluster_name}")


@router.get("/{cluster_name}/health")
async def get_cluster_health(cluster_name: str, service: ClusterService = Depends(get_cluster_service)):
    """Get real-time health metrics for a cluster."""
    if cluster_name not in _clusters:
        raise HTTPException(status_code=404, detail=f"Cluster '{cluster_name}' not found")

    health = await service.get_cluster_health(cluster_name)
    return health


@router.post("/{cluster_name}/sync")
async def sync_cluster(cluster_name: str, service: ClusterService = Depends(get_cluster_service)):
    """Trigger ArgoCD sync for all apps on this cluster."""
    if cluster_name not in _clusters:
        raise HTTPException(status_code=404, detail=f"Cluster '{cluster_name}' not found")

    result = await service.trigger_sync(cluster_name)
    return {"message": f"Sync triggered for cluster '{cluster_name}'", "result": result}
