import { Gauge } from 'tobiglass/react/gauge'

// 낮을수록 좋은 것: 60 아래가 좋은 칸, 85 위는 위험
const LOAD = { low: 60, high: 85, optimum: 0 }

export default function Demo() {
  return (
    <div className="row" style={{ gap: 32 }}>
      <Gauge value={34} label="CPU" {...LOAD} />
      <Gauge value={72} label="Memory" {...LOAD} />
      <Gauge value={91} max={110} label="Temperature" low={70} high={90} optimum={40} format={{ style: 'unit', unit: 'celsius' }} />
    </div>
  )
}
