import { CheckboxCard, CheckboxCards } from 'tobiglass/react/checkbox-cards'

export default function Demo() {
  return (
    <CheckboxCards aria-label="Add-ons" name="addons" defaultValue={['backups']}>
      <CheckboxCard value="backups" description="Every night, kept for 30 days">
        Backups
      </CheckboxCard>
      <CheckboxCard value="support" description="An answer within the hour">
        Priority support
      </CheckboxCard>
      <CheckboxCard value="domain" description="Use your own address">
        Custom domain
      </CheckboxCard>
    </CheckboxCards>
  )
}
