import { useState } from 'react'

import { Pagination } from '../../src/react/pagination.tsx'

export function App() {
  const [page, setPage] = useState(1)
  return (
    <>
      <Pagination id="buttons" pageCount={10} page={page} onPageChange={(p) => setPage(p)} />
      <output id="page">{String(page)}</output>
      <Pagination id="links" label="Results pages" pageCount={20} defaultPage={10} getHref={(n) => `#page-${n}`} />
    </>
  )
}
