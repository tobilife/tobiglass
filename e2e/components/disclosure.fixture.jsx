import { useState } from 'react'

import { Disclosure, DisclosurePanel, DisclosureTrigger } from '../../src/react/disclosure.tsx'

export function App() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Disclosure id="d" style={{ width: 360 }} onOpenChange={(next) => setOpen(next)}>
        <DisclosureTrigger>Shipping details</DisclosureTrigger>
        <DisclosurePanel>
          <p id="content" style={{ margin: 0, height: 120 }}>
            Orders leave the warehouse within two days and arrive in three to five.
          </p>
        </DisclosurePanel>
      </Disclosure>
      <output id="state">{String(open)}</output>
      <Disclosure id="open" defaultOpen style={{ width: 360 }}>
        <DisclosureTrigger>Returns</DisclosureTrigger>
        <DisclosurePanel>Within 30 days, in the box.</DisclosurePanel>
      </Disclosure>
      <Disclosure id="off" disabled style={{ width: 360 }}>
        <DisclosureTrigger>Locked section</DisclosureTrigger>
        <DisclosurePanel>
          <p id="locked">Never shown.</p>
        </DisclosurePanel>
      </Disclosure>
    </>
  )
}
