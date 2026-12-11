import { useState } from 'react'

import { Label } from '../../src/react/label.tsx'

export function App() {
  const [volume, setVolume] = useState(4)
  return (
    <form id="f" style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div style={{ display: 'grid', gap: 6 }}>
        <Label htmlFor="email" required>
          Email
        </Label>
        <input id="email" name="email" type="email" />
      </div>
      <Label id="terms-label">
        <input type="checkbox" name="terms" value="yes" />
        Accept terms
      </Label>
      {/* <label>이 닿지 못하는 조작 요소: UI SDK Label이 aria-labelledby로 이름을 붙이고, 누르면 초점을 옮긴다 */}
      <Label htmlFor="vol">Volume</Label>
      <div
        id="vol"
        role="slider"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={volume}
        onKeyDown={(e) => e.key === 'ArrowRight' && setVolume((v) => Math.min(10, v + 1))}
        style={{ width: 160, height: 24, borderRadius: 12, background: '#ddd' }}
      />
    </form>
  )
}
