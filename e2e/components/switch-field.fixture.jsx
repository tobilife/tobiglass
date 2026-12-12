import { useState } from 'react'

import { SwitchField } from '../../src/react/switch-field.tsx'

export function App() {
  const [on, setOn] = useState(true)
  return (
    <>
      <form id="f" style={{ width: 360 }}>
        <div id="wifi">
          <SwitchField name="wifi" label="Wi-Fi" description="Join known networks automatically" defaultChecked onCheckedChange={setOn} />
        </div>
        <div id="bt">
          <SwitchField name="bt" value="yes" label="Bluetooth" />
        </div>
        <div id="air">
          <SwitchField name="air" label="Airplane mode" disabled />
        </div>
        <button type="button" id="save">
          Save
        </button>
      </form>
      <output id="value">{String(on)}</output>
    </>
  )
}
