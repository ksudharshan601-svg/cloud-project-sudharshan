"""
Applications Router - Deploy and manage applications across clusters
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks
from typing import List, Optional
import uuid
from datetime import datetime

from app.models.schemas import (
    ApplicationCreate, ApplicationResponse,
    DeploymentStatus, HealthStatus
)
from app.core.logger import logger

router = APIRouter()

# In-memory store for hackathon demo
_applications: dict = {}


@router.get("/", response_model=List[ApplicationResponse])
async def list_applications(cluster_name: Optional[str] = None):
    """List all deployed applications, optionally filtered by cluster."""
    apps = list(_applications.values())
    if cluster_name:
        apps = [
            a for a in apps
            if any(d["cluster_name"] == cluster_name for d in a["destinations"])
        ]
    return apps


@router.post("/", response_model=ApplicationResponse, status_code=201)
async def create_application(app: ApplicationCreate, background_tasks: BackgroundTasks):
    """Deploy a new application to one or more clusters via ArgoCD."""
    if app.name in _applications:
        raise HTTPException(status_code=409, detail=f"Application '{app.name}' already exists")

    now = datetime.utcnow()
    app_id = str(uuid.uuid4())

    app_data = {
        "id": app_id,
        "name": app.name,
        "project": app.project,
        "source": app.source.dict(),
        "destinations": [d.dict() for d in app.destinations],
        "sync_status": DeploymentStatus.UNKNOWN,
        "health_status": HealthStatus.PROGRESSING,
        "sync_policy": app.sync_policy,
        "last_synced_at": None,
        "created_at": now,
        "message": "Application created, awaiting ArgoCD sync",
    }

    _applications[app.name] = app_data
    logger.info(f"Application created: {app.name} → {[d.cluster_name for d in app.destinations]}")

    # Trigger ArgoCD app creation in background
    background_tasks.add_task(_create_argocd_application, app.name, app_data)
    return app_data


@router.get("/{app_name}", response_model=ApplicationResponse)
async def get_application(app_name: str):
    """Get details for a specific application."""
    if app_name not in _applications:
        raise HTTPException(status_code=404, detail=f"Application '{app_name}' not found")
    return _applications[app_name]


@router.delete("/{app_name}", status_code=204)
async def delete_application(app_name: str):
    """Delete an application and remove from all clusters."""
    if app_name not in _applications:
        raise HTTPException(status_code=404, detail=f"Application '{app_name}' not found")
    del _applications[app_name]
    logger.info(f"Application deleted: {app_name}")


@router.post("/{app_name}/sync")
async def sync_application(app_name: str, revision: Optional[str] = None):
    """Trigger an immediate sync for an application."""
    if app_name not in _applications:
        raise HTTPException(status_code=404, detail=f"Application '{app_name}' not found")

    _applications[app_name]["sync_status"] = DeploymentStatus.PROGRESSING
    _applications[app_name]["last_synced_at"] = datetime.utcnow()
    logger.info(f"Sync triggered: {app_name} @ {revision or 'HEAD'}")

    return {
        "message": f"Sync triggered for '{app_name}'",
        "revision": revision or "HEAD",
        "status": "syncing",
    }


@router.get("/{app_name}/status")
async def get_app_status(app_name: str):
    """Get live sync & health status for an application."""
    if app_name not in _applications:
        raise HTTPException(status_code=404, detail=f"Application '{app_name}' not found")

    app = _applications[app_name]
    return {
        "name": app_name,
        "sync_status": app["sync_status"],
        "health_status": app["health_status"],
        "last_synced_at": app["last_synced_at"],
        "destinations": app["destinations"],
    }


@router.get("/{app_name}/diff")
async def get_app_diff(app_name: str):
    """Get Git diff for pending changes (what ArgoCD will apply)."""
    if app_name not in _applications:
        raise HTTPException(status_code=404, detail=f"Application '{app_name}' not found")

    return {
        "app_name": app_name,
        "diff": "# Live diff would be fetched from ArgoCD API",
        "message": "Connect ArgoCD to see actual manifest diffs"
    }


async def _create_argocd_application(app_name: str, app_data: dict):
    """Background task: create ArgoCD Application resource."""
    import asyncio
    await asyncio.sleep(2)  # Simulate API call
    logger.info(f"ArgoCD Application created for: {app_name}")
    _applications[app_name]["sync_status"] = DeploymentStatus.SYNCED
    _applications[app_name]["health_status"] = HealthStatus.HEALTHY
    _applications[app_name]["last_synced_at"] = datetime.utcnow()
    _applications[app_name]["message"] = "Synced successfully"
