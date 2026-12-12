import { RadioCard, RadioCards } from 'tobiglass/react/radio-cards'

export default function Demo() {
  return (
    <RadioCards aria-label="Plan" name="plan" defaultValue="team">
      <RadioCard value="starter" description="One person, three projects">
        Starter
      </RadioCard>
      <RadioCard value="team" description="Up to ten people, shared billing">
        Team
      </RadioCard>
      <RadioCard value="business" description="Single sign-on and audit logs">
        Business
      </RadioCard>
    </RadioCards>
  )
}
