import { useState } from 'react'

import { LiquidMeter } from '../../src/react/liquid-meter.tsx'

export function App() {
  const [level, setLevel] = useState(40)
  return (
    <>
      <LiquidMeter id="tank" label="Rain tank" value={level} low={20} high={90} optimum={60} />
      <LiquidMeter id="porthole" label="Aquarium" value={1200} max={2000} shape="round" format={{ style: 'unit', unit: 'liter' }} />
      <button type="button" id="fill" onClick={() => setLevel(85)}>
        Fill
      </button>
      <button type="button" id="drain" onClick={() => setLevel(10)}>
        Drain
      </button>
    </>
  )
}
