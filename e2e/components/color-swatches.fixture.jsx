import { useState } from 'react'

import { ColorSwatch, ColorSwatches } from '../../src/react/color-swatches.tsx'

const COLORS = [
  ['red', '#ef4444', 'Red'],
  ['green', '#22c55e', 'Green'],
  ['blue', '#3b82f6', 'Blue'],
  ['purple', '#a855f7', 'Purple'],
]

const swatches = COLORS.map(([value, color, label]) => <ColorSwatch key={value} value={value} color={color} label={label} />)

export function App() {
  const [value, setValue] = useState('green')
  return (
    <>
      <form id="f" onSubmit={(event) => event.preventDefault()}>
        <div id="accent">
          <ColorSwatches aria-label="Accent colour" name="accent" defaultValue="green" onValueChange={(next) => setValue(next ?? '')}>
            {swatches}
          </ColorSwatches>
        </div>
        <button type="submit" id="save">
          Save
        </button>
      </form>
      <output id="value">{value}</output>
      <div id="off">
        <ColorSwatches aria-label="Locked colour" defaultValue="red" disabled>
          {swatches}
        </ColorSwatches>
      </div>
    </>
  )
}
