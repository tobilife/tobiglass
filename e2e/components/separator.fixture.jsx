import { Separator } from '../../src/react/separator.tsx'

export function App() {
  return (
    <div id="wrap" style={{ width: 300 }}>
      <p>Above</p>
      <div id="plain">
        <Separator />
      </div>
      <div id="tall" style={{ display: 'flex', height: 40, alignItems: 'stretch' }}>
        <span>A</span>
        <Separator orientation="vertical" decorative />
        <span>B</span>
      </div>
      <div id="labelled">
        <Separator>or</Separator>
      </div>
    </div>
  )
}
