import { Meter, MeterLabel, MeterValue } from '../../src/react/meter.tsx'

// 배터리처럼 높을수록 좋은 것: 20 아래는 낮은 칸, 60 위는 높은 칸, 90이 가장 좋다
const BATTERY = { low: 20, high: 60, optimum: 90 }

export function App() {
  return (
    <>
      <div id="wrap" style={{ display: 'grid', gap: 16, width: 320 }}>
        <Meter id="plain" value={72}>
          <MeterLabel>Storage</MeterLabel>
          <MeterValue />
        </Meter>
        <Meter id="good" value={80} {...BATTERY}>
          <MeterLabel>Battery</MeterLabel>
          <MeterValue />
        </Meter>
        <Meter id="fair" value={40} {...BATTERY}>
          <MeterLabel>Backup battery</MeterLabel>
          <MeterValue />
        </Meter>
        <Meter id="poor" value={10} {...BATTERY} aria-label="Signal" />
      </div>
      <button type="button" id="after">
        After
      </button>
    </>
  )
}
