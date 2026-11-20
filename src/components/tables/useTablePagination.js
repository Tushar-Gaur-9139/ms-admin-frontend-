import { useState } from 'react'

export default function useTablePagination(items, initialPageSize = 10) {
  const [requestedPage, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(items.length / pageSize)))
  const start = (page - 1) * pageSize

  function changePageSize(value) {
    setPageSize(value)
    setPage(1)
  }

  return { page, pageSize, total: items.length, pageItems: items.slice(start, start + pageSize), setPage, changePageSize }
}
