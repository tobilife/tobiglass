import { useState } from 'react'

import { Alert, AlertActions, AlertDescription, AlertTitle } from '../../src/react/alert.tsx'

export function App() {
  const [open, setOpen] = useState(true)
  const [log, setLog] = useState('')
  return (
    <>
      {open && (
        <Alert id="danger" tone="danger" onDismiss={() => setOpen(false)}>
          <AlertTitle>Payment failed</AlertTitle>
          <AlertDescription>Your card was declined.</AlertDescription>
          <AlertActions>
            <button type="button" id="retry" onClick={() => setLog('retry')}>
              Retry
            </button>
          </AlertActions>
        </Alert>
      )}
      <Alert id="saved" tone="success">
        <AlertTitle>Saved</AlertTitle>
      </Alert>
      <Alert id="note" tone="warning" live={false} icon={false}>
        <AlertDescription>Drafts are kept for 30 days.</AlertDescription>
      </Alert>
      <output id="log">{log}</output>
    </>
  )
}
