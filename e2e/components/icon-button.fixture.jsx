import { useState } from 'react'

import { IconButton } from '../../src/react/icon-button.tsx'

const Share = () => (
  <svg viewBox="0 0 24 24" width="20" height="20">
    <path d="M12 3v12M7 8l5-5 5 5" fill="none" stroke="currentColor" />
  </svg>
)

export function App() {
  const [count, setCount] = useState(0)
  return (
    <>
      <div id="md">
        <IconButton label="Share" onClick={() => setCount((c) => c + 1)}>
          <Share />
        </IconButton>
      </div>
      <div id="sm">
        <IconButton label="Share small" size="sm">
          <Share />
        </IconButton>
      </div>
      <div id="off">
        <IconButton label="Share disabled" disabled>
          <Share />
        </IconButton>
      </div>
      <output id="count">{count}</output>
    </>
  )
}
