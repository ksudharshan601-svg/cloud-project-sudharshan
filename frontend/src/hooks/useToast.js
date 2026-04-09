import { useState, useCallback } from 'react'

let _toastId = 0

export function useToast() {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = ++_toastId
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration)
  }, [])

  const success = useCallback((msg) => addToast(msg, 'success'), [addToast])
  const error   = useCallback((msg) => addToast(msg, 'error', 6000), [addToast])
  const info    = useCallback((msg) => addToast(msg, 'info'), [addToast])

  return { toasts, success, error, info }
}
