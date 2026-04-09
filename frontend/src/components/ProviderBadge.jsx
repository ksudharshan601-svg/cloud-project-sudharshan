import React from 'react'

const PROVIDER_CONFIG = {
  aws:     { label: 'AWS EKS',    cls: 'provider-aws',    icon: '🟠' },
  gcp:     { label: 'GCP GKE',   cls: 'provider-gcp',    icon: '🔵' },
  azure:   { label: 'Azure AKS', cls: 'provider-azure',  icon: '🔷' },
  'on-prem': { label: 'On-Prem', cls: 'provider-on-prem', icon: '🟣' },
}

export default function ProviderBadge({ provider }) {
  const cfg = PROVIDER_CONFIG[provider] || { label: provider, cls: '', icon: '⚪' }
  return (
    <span className={`provider-badge ${cfg.cls}`}>
      <span>{cfg.icon}</span>
      {cfg.label}
    </span>
  )
}
