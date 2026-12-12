import { useState } from 'react'

import { StepperControl } from '../../src/react/stepper-control.tsx'

export function App() {
  const [sent, setSent] = useState('')
  return (
    <>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setSent(JSON.stringify([data.get('guests'), data.get('seats')]))
        }}
      >
        <div id="guests">
          <StepperControl aria-label="Guests" name="guests" min={1} max={8} defaultValue={2} getValueLabel={(n) => `${n} guests`} />
        </div>
        <div id="off">
          <StepperControl aria-label="Seats" name="seats" defaultValue={3} disabled />
        </div>
        <button type="submit">Save</button>
      </form>
      <output id="sent">{sent}</output>
    </>
  )
}
