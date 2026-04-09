"""
Deployments Router - Track and manage deployments across clusters
"""

from fastapi import APIRouter, HTTPException
from typing import List, Optional
import uuid
from datetime import datetime

from app.models.schemas import DeploymentCreate, DeploymentResponse, DeploymentStatus, HealthStatus
from app.core.logger import logger

router = APIRouter()

_deployments: dict = {}


@router.get("/", response_model=List[DeploymentResponse])
async def list_deployments(
    cluster_name: Optional[str] = None,
    app_name: Optional[str] = None,
    limit: int = 50,
):
    """List deployment history."""
    deployments = list(_deployments.values())
    if cluster_name:
        deployments = [d for d in deployments if d["cluster_name"] == cluster_name]
    if app_name:
        deployments = [d for d in deployments if d["app_name"] == app_name]
    return sorted(deployments, key=lambda x: x["started_at"], reverse=True)[:limit]


@router.post("/", response_model=DeploymentResponse, status_code=201)
async def trigger_deployment(deploy: DeploymentCreate):
    """Trigger a deployment of an application to a specific cluster."""
    dep_id = str(uuid.uuid4())
    now = datetime.utcnow()

    dep_data = {
        "id": dep_id,
        "app_name": deploy.app_name,
        "cluster_name": deploy.cluster_name,
        "namespace": deploy.namespace,
        "status": DeploymentStatus.PROGRESSING,
        "health": HealthStatus.PROGRESSING,
        "started_at": now,
        "completed_at": None,
        "message": f"Deployment {'(dry-run) ' if deploy.dry_run else ''}initiated",
        "revision": None,
    }

    _deployments[dep_id] = dep_data
    logger.info(f"Deployment triggered: {deploy.app_name} → {deploy.cluster_name}")
    return dep_data


@router.get("/{deployment_id}", response_model=DeploymentResponse)
async def get_deployment(deployment_id: str):
    """Get status of a specific deployment."""
    if deployment_id not in _deployments:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return _deployments[deployment_id]


@router.get("/cluster/{cluster_name}/summary")
async def cluster_deployment_summary(cluster_name: str):
    """Summary of deployments on a specific cluster."""
    cluster_deps = [d for d in _deployments.values() if d["cluster_name"] == cluster_name]
    synced = sum(1 for d in cluster_deps if d["status"] == DeploymentStatus.SYNCED)
    out_of_sync = sum(1 for d in cluster_deps if d["status"] == DeploymentStatus.OUT_OF_SYNC)
    progressing = sum(1 for d in cluster_deps if d["status"] == DeploymentStatus.PROGRESSING)

    return {
        "cluster_name": cluster_name,
        "total": len(cluster_deps),
        "synced": synced,
        "out_of_sync": out_of_sync,
        "progressing": progressing,
    }
