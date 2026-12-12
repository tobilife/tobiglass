import { useState } from 'react'
import { StepperControl } from 'tobiglass/react/stepper-control'

export default function Demo() {
  const [guests, setGuests] = useState(2)
  return (
    <div className="row" style={{ alignItems: 'center', gap: 16 }}>
      <span id="guests-label">Guests: {guests}</span>
      <StepperControl aria-labelledby="guests-label" name="guests" min={1} max={12} value={guests} onValueChange={(n) => setGuests(n ?? 1)} getValueLabel={(n) => `${n} guests`} />
    </div>
  )
}
