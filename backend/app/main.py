"""
KubeNexus Backend - FastAPI Control Plane API
Unified multi-cloud Kubernetes management system
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from app.routers import clusters, applications, deployments, health, gitops, ai
from app.core.config import settings
from app.core.logger import logger

app = FastAPI(
    title="KubeNexus API",
    description="Unified Multi-Cloud Kubernetes Control Plane",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health.router, prefix="/api/v1", tags=["Health"])
app.include_router(clusters.router, prefix="/api/v1/clusters", tags=["Clusters"])
app.include_router(applications.router, prefix="/api/v1/apps", tags=["Applications"])
app.include_router(deployments.router, prefix="/api/v1/deployments", tags=["Deployments"])
app.include_router(gitops.router, prefix="/api/v1/gitops", tags=["GitOps"])
app.include_router(ai.router, prefix="/api/v1/ai", tags=["AI"])


@app.on_event("startup")
async def startup_event():
    logger.info("🚀 KubeNexus Control Plane starting up...")
    logger.info(f"   Environment: {settings.ENVIRONMENT}")
    logger.info(f"   ArgoCD URL:  {settings.ARGOCD_URL}")


@app.on_event("shutdown")
async def shutdown_event():
    logger.info("🛑 KubeNexus Control Plane shutting down...")


@app.get("/")
async def root():
    return {
        "service": "KubeNexus Control Plane",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }


if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info",
    )
