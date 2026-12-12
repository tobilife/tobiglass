import { useState } from 'react'

import { RangeSlider } from '../../src/react/range-slider.tsx'

export function App() {
  const [value, setValue] = useState('100–400')
  return (
    <>
      <form id="f" onSubmit={(event) => event.preventDefault()}>
        <div id="price">
          <RangeSlider aria-label="Price" name="price" names={['min_price', 'max_price']} min={0} max={500} step={10} defaultValue={[100, 400]} minStepsBetweenThumbs={5} onValueChange={(next) => setValue(next.join('–'))} />
        </div>
        <div id="off">
          <RangeSlider aria-label="Locked range" name="locked" defaultValue={[20, 60]} disabled />
        </div>
      </form>
      <output id="value">{value}</output>
    </>
  )
}
