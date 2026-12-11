import { useState } from 'react'
import { Pagination } from 'tobiglass/react/pagination'

export default function Demo() {
  const [page, setPage] = useState(6)
  return (
    <div className="stack">
      <Pagination pageCount={12} page={page} onPageChange={(next) => setPage(next)} />
      <p style={{ margin: 0 }}>Showing results {(page - 1) * 20 + 1} to {page * 20}</p>
      <Pagination label="Article pages" pageCount={4} defaultPage={2} getHref={(n) => `#article-page-${n}`} />
    </div>
  )
}
