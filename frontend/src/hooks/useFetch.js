import { useState, useEffect, useCallback } from 'react'

/**
 * Generic data-fetching hook.
 * @param {Function} fetchFn  - async function returning an axios response
 * @param {any[]}    deps     - dependency array (re-fetches when changed)
 */
export function useFetch(fetchFn, deps = []) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const run = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchFn()
      setData(res.data)
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { run() }, [run])

  return { data, loading, error, refetch: run }
}

/**
 * Returns a stable callback that tracks async loading / error state.
 */
export function useAction() {
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  const run = useCallback(async (fn) => {
    setLoading(true)
    setError(null)
    try {
      const result = await fn()
      return result
    } catch (err) {
      const msg = err?.response?.data?.detail || err.message || 'Action failed'
      setError(msg)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return { loading, error, run }
}

/** Simple auto-refresh hook */
export function useAutoRefresh(fetchFn, intervalMs = 30000) {
  const { data, loading, error, refetch } = useFetch(fetchFn, [])
  useEffect(() => {
    const id = setInterval(refetch, intervalMs)
    return () => clearInterval(id)
  }, [refetch, intervalMs])
  return { data, loading, error, refetch }
}
