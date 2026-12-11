import { useState } from 'react'

import { Banner } from '../../src/react/banner.tsx'

export function App() {
  const [open, setOpen] = useState(true)
  return (
    <>
      {open && (
        <Banner id="banner" tone="info" sticky onDismiss={() => setOpen(false)}>
          New plans are live. <a href="#plans">See what changed</a>
        </Banner>
      )}
      <Banner id="warn" tone="warning" label="Maintenance">
        Sync pauses tonight from 1 to 2 AM.
      </Banner>
      <div style={{ height: 2000 }} />
    </>
  )
}
