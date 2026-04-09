"""
KubeNexus Backend Configuration
"""

from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Application
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "kubenexus-secret-key-change-in-production"
    DEBUG: bool = True

    # ArgoCD
    ARGOCD_URL: str = "http://argocd-server.argocd.svc.cluster.local"
    ARGOCD_USERNAME: str = "admin"
    ARGOCD_PASSWORD: str = "admin"
    ARGOCD_TOKEN: Optional[str] = None

    # Git Repository
    GIT_REPO_URL: str = "https://github.com/your-org/kubenexus-gitops.git"
    GIT_BRANCH: str = "main"
    GIT_TOKEN: Optional[str] = None
    GIT_USERNAME: Optional[str] = None

    # Database (SQLite for dev, PostgreSQL for prod)
    DATABASE_URL: str = "sqlite:///./kubenexus.db"

    # Redis (for caching & pub/sub)
    REDIS_URL: str = "redis://localhost:6379"

    # Kubernetes
    KUBECONFIG_PATH: Optional[str] = None
    IN_CLUSTER: bool = False

    # Cloud Providers
    AWS_REGION: str = "us-east-1"
    GCP_PROJECT: Optional[str] = None
    AZURE_SUBSCRIPTION_ID: Optional[str] = None
    GOOGLE_API_KEY: Optional[str] = None

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
