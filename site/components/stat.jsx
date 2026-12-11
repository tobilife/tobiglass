import { Stat, StatDelta, StatHelp, StatLabel, StatValue } from 'tobiglass/react/stat'

export default function Demo() {
  return (
    <div className="row" style={{ gap: 40 }}>
      <Stat>
        <StatLabel>Revenue</StatLabel>
        <StatValue>$12,400</StatValue>
        <StatDelta trend="up">8%</StatDelta>
        <StatHelp>vs last week</StatHelp>
      </Stat>
      <Stat>
        <StatLabel>Latency</StatLabel>
        <StatValue>182 ms</StatValue>
        <StatDelta trend="down" intent="positive">12 ms</StatDelta>
        <StatHelp>p95</StatHelp>
      </Stat>
      <Stat>
        <StatLabel>Errors</StatLabel>
        <StatValue>0.4%</StatValue>
        <StatDelta trend="flat">0%</StatDelta>
      </Stat>
    </div>
  )
}
