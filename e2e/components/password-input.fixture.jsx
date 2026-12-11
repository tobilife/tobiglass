import { useState } from 'react'

import { Field, FieldLabel } from '../../src/react/field.tsx'
import { PasswordInput } from '../../src/react/password-input.tsx'

export function App() {
  const [sent, setSent] = useState('')
  return (
    <>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault()
          setSent(String(new FormData(event.currentTarget).get('password')))
        }}
      >
        <div id="pw" style={{ width: 320 }}>
          <Field name="password">
            <FieldLabel>Password</FieldLabel>
            <PasswordInput />
          </Field>
        </div>
        <button type="submit">Sign in</button>
      </form>
      <output id="sent">{sent}</output>
      <div id="off" style={{ width: 320 }}>
        <PasswordInput aria-label="Old password" disabled />
      </div>
    </>
  )
}
