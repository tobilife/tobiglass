import { SwitchField } from 'tobiglass/react/switch-field'

export default function Demo() {
  return (
    <div className="stack" style={{ width: 'min(100%, 360px)' }}>
      <SwitchField name="wifi" label="Wi-Fi" description="Join known networks automatically" defaultChecked />
      <SwitchField name="bluetooth" label="Bluetooth" />
      <SwitchField name="airplane" label="Airplane mode" description="Turns off every radio" />
    </div>
  )
}
