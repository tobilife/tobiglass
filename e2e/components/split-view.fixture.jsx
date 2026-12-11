import { useState } from 'react'

import { SplitView, SplitViewHandle, SplitViewPanel } from '../../src/react/split-view.tsx'

export function App() {
  const [layout, setLayout] = useState('')
  return (
    <>
      <SplitView id="h" style={{ width: 480, height: 180 }} onLayoutChange={(l) => setLayout(l.map((n) => Math.round(n)).join(','))}>
        <SplitViewPanel id="side" defaultSize={30} minSize={20} maxSize={60}>
          <p>Sidebar</p>
        </SplitViewPanel>
        <SplitViewHandle id="hh" label="Resize sidebar" />
        <SplitViewPanel id="main">
          <p>Main</p>
        </SplitViewPanel>
      </SplitView>
      <output id="layout">{layout}</output>
      <SplitView id="v" orientation="vertical" style={{ width: 300, height: 300 }}>
        <SplitViewPanel id="top" defaultSize={50}>
          <p>Top</p>
        </SplitViewPanel>
        <SplitViewHandle id="vh" />
        <SplitViewPanel id="bottom">
          <p>Bottom</p>
        </SplitViewPanel>
      </SplitView>
    </>
  )
}
