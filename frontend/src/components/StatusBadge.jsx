import React from 'react'

const STATUS_MAP = {
  Synced:       { cls: 'sync-synced',       label: 'Synced'       },
  OutOfSync:    { cls: 'sync-outofsync',    label: 'Out of Sync'  },
  Progressing:  { cls: 'sync-progressing',  label: 'Syncing...'   },
  Unknown:      { cls: 'sync-error',        label: 'Unknown'      },
  Healthy:      { cls: 'sync-synced',       label: 'Healthy'      },
  Degraded:     { cls: 'sync-error',        label: 'Degraded'     },
  active:       { cls: 'sync-synced',       label: 'Active'       },
  inactive:     { cls: 'sync-error',        label: 'Inactive'     },
  pending:      { cls: 'sync-progressing',  label: 'Pending'      },
  error:        { cls: 'sync-error',        label: 'Error'        },
  syncing:      { cls: 'sync-progressing',  label: 'Syncing'      },
}

export default function StatusBadge({ status }) {
  const { cls, label } = STATUS_MAP[status] || { cls: 'sync-error', label: status || 'Unknown' }
  return (
    <span className={`sync-status ${cls}`}>
      <span className="sync-dot" />
      {label}
    </span>
  )
}
