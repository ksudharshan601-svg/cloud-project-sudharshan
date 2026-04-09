import React from 'react'
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react'

const ICONS = {
  success: <CheckCircle size={16} />,
  error:   <AlertCircle size={16} />,
  info:    <Info size={16} />,
}

export default function ToastContainer({ toasts }) {
  if (!toasts?.length) return null
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          {ICONS[t.type]}
          <span style={{ flex: 1, color: 'var(--text-primary)', fontSize: 13 }}>{t.message}</span>
        </div>
      ))}
    </div>
  )
}
