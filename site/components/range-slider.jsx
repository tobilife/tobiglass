import { useState } from 'react'
import { RangeSlider } from 'tobiglass/react/range-slider'

export default function Demo() {
  const [range, setRange] = useState([120, 380])
  return (
    <div className="stack">
      <span id="price-label">
        Price: ${range[0]} to ${range[1]}
      </span>
      <RangeSlider aria-labelledby="price-label" names={['min_price', 'max_price']} min={0} max={500} step={10} minStepsBetweenThumbs={5} value={range} onValueChange={setRange} format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }} />
    </div>
  )
}
