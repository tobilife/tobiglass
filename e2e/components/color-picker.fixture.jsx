import { useState } from 'react'

import { ColorPicker } from '../../src/react/color-picker.tsx'

export function App() {
  const [value, setValue] = useState('#3b82f6')
  return (
    <>
      <form id="f" onSubmit={(event) => event.preventDefault()}>
        <div id="brand">
          <ColorPicker aria-label="Brand color" name="brand" defaultValue="#3b82f6" swatches={['#ef4444', '#22c55e']} onValueChange={setValue} />
        </div>
        <div id="off">
          <ColorPicker aria-label="Locked color" name="locked" defaultValue="#22c55e" alpha={false} disabled />
        </div>
      </form>
      <output id="value">{value}</output>
    </>
  )
}
