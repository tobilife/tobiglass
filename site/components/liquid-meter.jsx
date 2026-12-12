import { useState } from 'react'

import { LiquidMeter } from 'tobiglass/react/liquid-meter'

export default function Demo() {
  const [level, setLevel] = useState(62)
  return (
    <div className="row" style={{ alignItems: 'center', gap: 32 }}>
      <LiquidMeter label="Rain tank" value={level} low={20} high={90} optimum={60} />
      <LiquidMeter label="Aquarium" value={1200} max={2000} shape="round" format={{ style: 'unit', unit: 'liter' }} />
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn" onClick={() => setLevel((v) => Math.min(100, v + 20))}>
          Fill
        </button>
        <button type="button" className="btn" onClick={() => setLevel((v) => Math.max(0, v - 20))}>
          Drain
        </button>
      </div>
    </div>
  )
}
