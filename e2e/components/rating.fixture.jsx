import { useState } from 'react'

import { Rating } from '../../src/react/rating.tsx'

export function App() {
  const [value, setValue] = useState(3)
  return (
    <>
      <form id="f">
        <Rating id="score" name="score" aria-label="Score" defaultValue={3} onValueChange={(v) => setValue(v)} />
      </form>
      <output id="value">{String(value)}</output>
      <form id="h">
        <Rating id="half" name="half" aria-label="Half score" step={0.5} defaultValue={2.5} />
      </form>
      <Rating id="avg" readOnly value={4.2} />
      <Rating id="off" aria-label="Disabled score" disabled defaultValue={2} />
    </>
  )
}
