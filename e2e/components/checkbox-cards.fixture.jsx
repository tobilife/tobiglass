import { useState } from 'react'

import { CheckboxCard, CheckboxCards } from '../../src/react/checkbox-cards.tsx'

export function App() {
  const [value, setValue] = useState(['backups'])
  return (
    <>
      <form id="f" style={{ width: 520 }}>
        <div id="addons">
          <CheckboxCards aria-label="Add-ons" name="addons" defaultValue={['backups']} onValueChange={setValue}>
            <CheckboxCard value="backups" description="Every night, kept for 30 days">
              Backups
            </CheckboxCard>
            <CheckboxCard value="support" description="An answer within the hour">
              Priority support
            </CheckboxCard>
            <CheckboxCard value="domain" description="Use your own address" disabled>
              Custom domain
            </CheckboxCard>
            <CheckboxCard value="sso">Single sign-on</CheckboxCard>
          </CheckboxCards>
        </div>
        <div id="plain">
          <CheckboxCards aria-label="Reports" name="reports">
            <CheckboxCard value="weekly" glass={false}>
              Weekly
            </CheckboxCard>
          </CheckboxCards>
        </div>
      </form>
      <output id="value">{value.join(',')}</output>
    </>
  )
}
