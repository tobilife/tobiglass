import { useState } from 'react'

import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarInput, ToolbarLink, ToolbarSeparator, ToolbarToggle } from '../../src/react/toolbar.tsx'

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export function App() {
  const [count, setCount] = useState(0)
  return (
    <>
      <Toolbar id="text" label="Text formatting">
        <ToolbarToggle aria-label="Bold" className="t-bold">
          <Icon d="M7 5h6a3.5 3.5 0 0 1 0 7H7zm0 7h7a3.5 3.5 0 0 1 0 7H7z" />
        </ToolbarToggle>
        <ToolbarToggle aria-label="Italic" className="t-italic" defaultPressed>
          <Icon d="M14 5h-4m4 14h-4m3-14-2 14" />
        </ToolbarToggle>
        <ToolbarSeparator className="t-sep" />
        <ToolbarButton className="t-undo" onClick={() => setCount((c) => c + 1)}>
          Undo
        </ToolbarButton>
        <ToolbarButton className="t-redo" disabled onClick={() => setCount((c) => c + 100)}>
          Redo
        </ToolbarButton>
        <ToolbarLink className="t-help" href="#help">
          Help
        </ToolbarLink>
      </Toolbar>
      <Toolbar id="tools" label="Drawing tools" orientation="vertical">
        <ToolbarButton className="v-pen">Pen</ToolbarButton>
        <ToolbarButton className="v-eraser">Eraser</ToolbarButton>
        <ToolbarButton className="v-shapes">Shapes</ToolbarButton>
      </Toolbar>
      <form id="f" onSubmit={(e) => e.preventDefault()}>
        <Toolbar id="find" label="Find">
          <ToolbarGroup aria-label="Search">
            <ToolbarInput className="f-q" name="q" aria-label="Find" defaultValue="glass" />
            <ToolbarButton className="f-go">Go</ToolbarButton>
          </ToolbarGroup>
        </Toolbar>
      </form>
      <output id="count">{count}</output>
    </>
  )
}
