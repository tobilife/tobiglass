import { Switch } from 'tobiglass/react/switch'

export default function Demo() {
  return (
    <div className="stack">
      <label className="row">
        <Switch name="wifi" defaultChecked /> Wi-Fi
      </label>
      <label className="row">
        <Switch name="bluetooth" /> Bluetooth
      </label>
    </div>
  )
}
