import { useState } from 'react'

import { Gauge } from '../../src/react/gauge.tsx'

// 온도나 사용률처럼 낮을수록 좋은 것: 60 아래가 좋은 칸, 60에서 85는 경고, 85 위는 위험
const HEAT = { low: 60, high: 85, optimum: 0 }

export function App() {
  const [cpu, setCpu] = useState(40)
  return (
    <>
      <div id="wrap" style={{ display: 'flex', gap: 16 }}>
        <Gauge id="cpu" value={cpu} label="CPU" {...HEAT} />
        <Gauge id="disk" value={70} label="Disk" {...HEAT} />
        <Gauge id="heat" value={92} aria-label="Temperature" size={160} {...HEAT} />
        <Gauge id="plain" value={25} label="Plain" />
      </div>
      <button type="button" id="more" onClick={() => setCpu((v) => v + 10)}>
        More load
      </button>
    </>
  )
}
