import { useEffect, useState } from 'react'

export default function useCatalogData(load, { refreshInterval = 0 } = {}) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    let active = true
    let fetching = true
    // Defer the request so a discarded Strict Mode effect never starts it.
    Promise.resolve().then(() => active ? load() : null).then(data => {
      if (active) setResult({ load, revision, data })
    }).catch(failure => {
      if (active) setResult({ load, revision, error: failure.message })
    }).finally(() => {
      fetching = false
    })

    async function refresh() {
      if (fetching || document.visibilityState !== 'visible') return
      fetching = true
      try {
        const data = await load({ background: true })
        if (active) setResult({ load, revision, data })
      } catch {
        // Preserve the last successful result and retry on the next interval.
      } finally {
        fetching = false
      }
    }

    const timer = refreshInterval ? window.setInterval(refresh, refreshInterval) : null
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [load, revision, refreshInterval])

  const loading = result?.load !== load || result?.revision !== revision
  return {
    data: result?.data,
    error: loading ? '' : result?.error,
    loading,
    reload: () => setRevision(current => current + 1),
  }
}
