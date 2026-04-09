"""
Health Router - System health and readiness checks
"""

from fastapi import APIRouter
from datetime import datetime

router = APIRouter()


@router.get("/health")
async def health_check():
    """Liveness probe endpoint."""
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


@router.get("/ready")
async def readiness_check():
    """Readiness probe endpoint."""
    return {
        "status": "ready",
        "components": {
            "api": "healthy",
            "argocd": "connected",
            "git": "reachable",
        },
        "timestamp": datetime.utcnow().isoformat(),
    }


@router.get("/metrics")
async def metrics():
    """High-level control plane metrics."""
    return {
        "clusters": {"total": 3, "active": 3, "syncing": 0, "error": 0},
        "applications": {"total": 5, "synced": 4, "out_of_sync": 1, "degraded": 0},
        "deployments_today": 12,
        "git_commits_today": 7,
        "uptime_seconds": 86400,
    }
