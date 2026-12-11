import { Meter, MeterLabel, MeterValue } from 'tobiglass/react/meter'

export default function Demo() {
  return (
    <div className="stack" style={{ width: 'min(360px, 80vw)', justifyItems: 'stretch' }}>
      <Meter value={72}>
        <MeterLabel>Storage</MeterLabel>
        <MeterValue />
      </Meter>
      <Meter value={18} low={20} high={50} optimum={100}>
        <MeterLabel>Battery</MeterLabel>
        <MeterValue />
      </Meter>
      <Meter value={2.6} max={4} low={2} high={3} optimum={0} format={{ style: 'unit', unit: 'gigabyte', maximumFractionDigits: 1 }}>
        <MeterLabel>Memory</MeterLabel>
        <MeterValue />
      </Meter>
    </div>
  )
}
