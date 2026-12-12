import { useState } from 'react'

import { Window } from '../../src/react/window.tsx'

export function App() {
  const [log, setLog] = useState('')
  const [at, setAt] = useState({ x: 0, y: 0 })
  return (
    <>
      <div id="desk" style={{ position: 'relative', width: 560, height: 360, border: '1px solid #0003' }}>
        <Window
          id="notes"
          title="Notes"
          movable
          defaultPosition={{ x: 20, y: 20 }}
          onPositionChange={setAt}
          onClose={() => setLog('close')}
          onMinimize={() => setLog('minimize')}
          onZoom={() => setLog('zoom')}
          toolbar={
            <button type="button" className="w-share" onClick={() => setLog('share')}>
              Share
            </button>
          }
          style={{ width: 280 }}
        >
          <p>Groceries, then the harbour.</p>
        </Window>
      </div>
      <Window id="still" title="About this desk" titleAs="h3" style={{ width: 280 }}>
        <p>Nothing moves here.</p>
      </Window>
      <output id="log">{log}</output>
      <output id="at">{`${at.x},${at.y}`}</output>
    </>
  )
}
