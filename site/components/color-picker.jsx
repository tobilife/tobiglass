import { useState } from 'react'
import { ColorPicker } from 'tobiglass/react/color-picker'

export default function Demo() {
  const [color, setColor] = useState('#0a84ff')
  return (
    <div className="row" style={{ alignItems: 'flex-start', gap: 24 }}>
      <ColorPicker aria-label="Brand color" name="brand" value={color} onValueChange={setColor} swatches={['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#0a84ff', '#5e5ce6', '#af52de']} />
      <code>{color}</code>
    </div>
  )
}
