import { useState } from 'react'

import { Form, FormControl, FormField } from '../../src/react/form.tsx'

export function App() {
  const [sent, setSent] = useState('')
  const [codeError, setCodeError] = useState(null)
  return (
    <>
      <Form
        id="f"
        style={{ width: 360 }}
        onSubmit={(e) => {
          e.preventDefault()
          setSent(new URLSearchParams(new FormData(e.currentTarget)).toString())
        }}
      >
        <FormField name="email" label="Email" description="We only send receipts." messages={{ valueMissing: 'Enter your email.', typeMismatch: 'Enter an email address, like ada@example.com.' }}>
          <FormControl type="email" required autoComplete="email" />
        </FormField>
        <FormField name="nickname" label="Nickname">
          <FormControl required minLength={2} />
        </FormField>
        <FormField name="code" label="Invite code" error={codeError}>
          <FormControl defaultValue="GLASS-1" onChange={() => setCodeError(null)} />
        </FormField>
        <div>
          <button type="button" onClick={() => setCodeError('That code has been used.')}>
            Check code
          </button>
          <button type="reset">Reset</button>
          <button type="submit">Create account</button>
        </div>
      </Form>
      <output id="sent">{sent}</output>
    </>
  )
}
