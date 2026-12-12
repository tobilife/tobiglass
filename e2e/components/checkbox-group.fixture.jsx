import { useState } from 'react'

import { CheckboxGroup, CheckboxGroupItem } from '../../src/react/checkbox-group.tsx'

export function App() {
  const [value, setValue] = useState(['cheese'])
  return (
    <>
      <form id="f" style={{ width: 360 }}>
        <div id="toppings">
          <CheckboxGroup label="Toppings" description="Pick as many as you like." name="toppings" selectAll="All toppings" defaultValue={['cheese']} onValueChange={setValue}>
            <CheckboxGroupItem value="cheese">Cheese</CheckboxGroupItem>
            <CheckboxGroupItem value="ham" description="Smoked, from the farm shop">
              Ham
            </CheckboxGroupItem>
            <CheckboxGroupItem value="olives">Olives</CheckboxGroupItem>
          </CheckboxGroup>
        </div>
        <div id="alerts">
          <CheckboxGroup aria-label="Alerts" name="alerts" defaultValue={['email']} glass={false}>
            <CheckboxGroupItem value="email">Email</CheckboxGroupItem>
            <CheckboxGroupItem value="sms" disabled>
              Text message
            </CheckboxGroupItem>
            <CheckboxGroupItem value="push">Push</CheckboxGroupItem>
          </CheckboxGroup>
        </div>
      </form>
      <output id="value">{value.join(',')}</output>
    </>
  )
}
