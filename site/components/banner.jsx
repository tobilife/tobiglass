import { useState } from 'react'
import { Banner } from 'tobiglass/react/banner'

export default function Demo() {
  const [open, setOpen] = useState(true)
  return (
    <div className="stack" style={{ width: 'min(560px, 100%)', justifyItems: 'stretch' }}>
      {open ? (
        <Banner glass onDismiss={() => setOpen(false)}>
          New plans are live. <a href="#plans">See what changed</a>
        </Banner>
      ) : (
        <button type="button" className="btn" onClick={() => setOpen(true)}>Show the banner again</button>
      )}
      <Banner tone="warning" label="Maintenance">
        Sync pauses tonight from 1 to 2 AM.
      </Banner>
    </div>
  )
}
