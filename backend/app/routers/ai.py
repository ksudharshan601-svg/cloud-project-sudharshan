"""
AI Router - AI-powered diagnostics and recommendations
"""

from fastapi import APIRouter, HTTPException, Depends
from app.services.ai_service import AIService
from app.services.cluster_service import ClusterService
from pydantic import BaseModel

router = APIRouter()

class ManifestOptimizeRequest(BaseModel):
    manifest: str

def get_ai_service():
    return AIService()

def get_cluster_service():
    return ClusterService()

@router.get("/insights/{cluster_name}")
async def get_cluster_insights(
    cluster_name: str, 
    ai_service: AIService = Depends(get_ai_service),
    cluster_service: ClusterService = Depends(get_cluster_service)
):
    """Get AI-generated insights for a specific cluster."""
    # In a real app, we'd fetch actual metrics. Here we use demo data.
    health_data = await cluster_service.get_cluster_health(cluster_name)
    insights = await ai_service.get_cluster_insights(health_data)
    return {"cluster_name": cluster_name, "insights": insights}

@router.post("/optimize")
async def optimize_manifest(
    request: ManifestOptimizeRequest,
    ai_service: AIService = Depends(get_ai_service)
):
    """Optimize a provided Kubernetes manifest using AI."""
    optimized = await ai_service.suggest_manifest_optimization(request.manifest)
    return {"optimized_manifest": optimized}
