import { useState } from 'react'

import { ControlGroup, ControlTile } from 'tobiglass/react/control-tile'

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

export default function Demo() {
  const [wifi, setWifi] = useState(true)
  const [bluetooth, setBluetooth] = useState(false)
  return (
    <ControlGroup label="Connectivity" style={{ width: 'min(100%, 360px)' }}>
      <ControlTile label="Wi-Fi" detail={wifi ? 'Harbour Guest' : 'Off'} pressed={wifi} onPressedChange={setWifi} icon={<Icon d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01" />} />
      <ControlTile label="Bluetooth" detail={bluetooth ? 'On' : 'Off'} pressed={bluetooth} onPressedChange={setBluetooth} icon={<Icon d="m7 7 10 10-5 5V2l5 5L7 17" />} />
      <ControlTile label="Focus" detail="Until 6 PM" icon={<Icon d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />} />
      <ControlTile label="Airplane mode" size="compact" icon={<Icon d="M10 4v6L3 14v2l7-2v4l-2 2h8l-2-2v-4l7 2v-2l-7-4V4a2 2 0 0 0-4 0z" />} />
    </ControlGroup>
  )
}
