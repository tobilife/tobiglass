import { useState } from 'react'

import { Window } from 'tobiglass/react/window'

export default function Demo() {
  const [note, setNote] = useState('Drag the title bar, or focus it and use the arrow keys.')
  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 560, height: 320 }}>
      <Window
        title="Field notes"
        movable
        defaultPosition={{ x: 24, y: 24 }}
        onClose={() => setNote('Close asks the app to close this window.')}
        onMinimize={() => setNote('Minimize asks the app to tuck it away.')}
        onZoom={() => setNote('Zoom asks the app to fill the screen.')}
        style={{ width: 'min(100%, 320px)' }}
      >
        <p style={{ margin: 0 }}>{note}</p>
      </Window>
    </div>
  )
}
