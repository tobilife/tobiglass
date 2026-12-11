import { useState } from 'react'

import { OTPInput } from '../../src/react/otp-input.tsx'

export function App() {
  const [sent, setSent] = useState('')
  return (
    <>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault()
          setSent(String(new FormData(event.currentTarget).get('code')))
        }}
      >
        <div id="code">
          <OTPInput aria-label="Verification code" name="code" />
        </div>
        <button type="submit">Verify</button>
      </form>
      <output id="sent">{sent}</output>
      <div id="split">
        <OTPInput aria-label="Recovery code" groups={[3, 3]} />
      </div>
      <div id="off">
        <OTPInput aria-label="Old code" defaultValue="12" disabled />
      </div>
    </>
  )
}
