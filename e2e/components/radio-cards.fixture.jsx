import { useState } from 'react'

import { RadioCard, RadioCards } from '../../src/react/radio-cards.tsx'

export function App() {
  const [value, setValue] = useState('team')
  return (
    <>
      <form id="f" style={{ width: 520 }}>
        <div id="plans">
          <RadioCards aria-label="Plan" name="plan" defaultValue="team" onValueChange={setValue}>
            <RadioCard value="starter" description="One person, three projects">
              Starter
            </RadioCard>
            <RadioCard value="team" description="Up to ten people">
              Team
            </RadioCard>
            <RadioCard value="business" description="Single sign-on and audit logs" disabled>
              Business
            </RadioCard>
            <RadioCard value="enterprise" description="A contract made for you">
              Enterprise
            </RadioCard>
          </RadioCards>
        </div>
        <div id="plain">
          <RadioCards aria-label="Billing" name="billing" defaultValue="monthly">
            <RadioCard value="monthly" glass={false}>
              Monthly
            </RadioCard>
            <RadioCard value="yearly" glass={false}>
              Yearly
            </RadioCard>
          </RadioCards>
        </div>
      </form>
      <output id="value">{value}</output>
    </>
  )
}
