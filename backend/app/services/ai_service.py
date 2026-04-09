"""
AI Service - Gemini-powered assistant for Kubernetes insights
"""

import google.generativeai as genai
from app.core.config import settings
from app.core.logger import logger
from typing import List, Dict, Any

class AIService:
    def __init__(self):
        self.api_key = settings.GOOGLE_API_KEY
        if self.api_key:
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel('gemini-1.5-flash')
        else:
            self.model = None
            logger.warning("⚠️ GOOGLE_API_KEY not found. AI features will be disabled.")

    async def get_cluster_insights(self, cluster_data: Dict[str, Any]) -> str:
        """Generate AI insights based on cluster health data."""
        if not self.model:
            return "AI Insights are currently unavailable. Please check your API key."

        prompt = f"""
        As a Kubernetes expert, analyze this cluster health data and provide 3 concise, actionable insights or recommendations.
        Data: {cluster_data}
        
        Format: Return a bulleted list of 3 items. Be technical but concise.
        """
        
        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            logger.error(f"Gemini API Error: {e}")
            return "Failed to generate AI insights. Check backend logs."

    async def suggest_manifest_optimization(self, manifest: str) -> str:
        """Suggest optimizations for a Kubernetes manifest."""
        if not self.model:
            return "AI optimization unavailable."

        prompt = f"""
        Optimize this Kubernetes manifest for production readiness (consider resource limits, security context, readiness probes etc.).
        Manifest:
        {manifest}
        
        Provide only the optimized manifest in a code block.
        """
        
        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            logger.error(f"Gemini API Error: {e}")
            return "Failed to optimize manifest."
