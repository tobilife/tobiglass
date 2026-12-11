import { Stat, StatDelta, StatHelp, StatLabel, StatValue } from '../../src/react/stat.tsx'

export function App() {
  return (
    <div id="wrap" style={{ display: 'flex', gap: 16 }}>
      <Stat id="revenue">
        <StatLabel>Revenue</StatLabel>
        <StatValue>$12,400</StatValue>
        <StatDelta trend="up">8%</StatDelta>
        <StatHelp>vs last week</StatHelp>
      </Stat>
      <Stat id="latency">
        <StatLabel>Latency</StatLabel>
        <StatValue>182 ms</StatValue>
        <StatDelta trend="down" intent="positive">
          12 ms
        </StatDelta>
      </Stat>
      <Stat id="churn">
        <StatLabel>Churn</StatLabel>
        <StatValue>3.1%</StatValue>
        <StatDelta trend="down">0.4%</StatDelta>
      </Stat>
    </div>
  )
}
