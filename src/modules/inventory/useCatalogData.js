import { useEffect, useState } from 'react'

export default function useCatalogData(load) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    let active = true
    load().then(data => {
      if (active) setResult({ load, revision, data })
    }).catch(failure => {
      if (active) setResult({ load, revision, error: failure.message })
    })
    return () => { active = false }
  }, [load, revision])

  const loading = result?.load !== load || result?.revision !== revision
  return {
    data: result?.data,
    error: loading ? '' : result?.error,
    loading,
    reload: () => setRevision(current => current + 1),
  }
}
