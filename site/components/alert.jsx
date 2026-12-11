import { useState } from 'react'
import { Alert, AlertActions, AlertDescription, AlertTitle } from 'tobiglass/react/alert'

export default function Demo() {
  const [open, setOpen] = useState(true)
  return (
    <div className="stack" style={{ width: 'min(460px, 100%)', justifyItems: 'stretch' }}>
      {open ? (
        <Alert tone="danger" glass onDismiss={() => setOpen(false)}>
          <AlertTitle>Payment failed</AlertTitle>
          <AlertDescription>Your card was declined. Try another card or contact your bank.</AlertDescription>
          <AlertActions>
            <button type="button" className="btn primary">Update card</button>
          </AlertActions>
        </Alert>
      ) : (
        <button type="button" className="btn" onClick={() => setOpen(true)}>Show the alert again</button>
      )}
      <Alert tone="success">
        <AlertTitle>Draft saved</AlertTitle>
      </Alert>
      <Alert tone="warning" live={false}>
        <AlertDescription>Drafts are kept for 30 days.</AlertDescription>
      </Alert>
    </div>
  )
}
