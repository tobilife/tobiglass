import { useState } from 'react'
import { Button } from 'tobiglass/react/button'
import { Step, Stepper } from 'tobiglass/react/stepper'

export default function Demo() {
  const [step, setStep] = useState(1)
  return (
    <div className="stack">
      <Stepper value={step} onValueChange={setStep}>
        <Step>Cart</Step>
        <Step>Shipping</Step>
        <Step>Payment</Step>
      </Stepper>
      <Button className="btn" onClick={() => setStep((s) => Math.min(s + 1, 3))}>
        Next
      </Button>
    </div>
  )
}
