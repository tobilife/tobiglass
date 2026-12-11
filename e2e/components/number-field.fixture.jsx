import { useState } from 'react'

import { Field, FieldLabel } from '../../src/react/field.tsx'
import { NumberField } from '../../src/react/number-field.tsx'

export function App() {
  const [sent, setSent] = useState('')
  return (
    <>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setSent(JSON.stringify([data.get('qty'), data.get('seats')]))
        }}
      >
        <div id="qty">
          <Field name="qty">
            <FieldLabel>Quantity</FieldLabel>
            <NumberField min={0} max={100} defaultValue={2} />
          </Field>
        </div>
        <div id="off">
          <NumberField aria-label="Seats" name="seats" defaultValue={3} disabled />
        </div>
        <button type="submit">Save</button>
      </form>
      <output id="sent">{sent}</output>
      <div id="guests">
        <NumberField aria-label="Guests" min={1} max={8} defaultValue={1} />
      </div>
    </>
  )
}
