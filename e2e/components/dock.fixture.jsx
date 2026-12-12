import { useState } from 'react'

import { Dock, DockItem, DockSeparator } from '../../src/react/dock.tsx'

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export function App() {
  const [opened, setOpened] = useState('')
  return (
    <>
      <Dock id="apps" label="Apps">
        <DockItem className="d-mail" label="Mail" running badge={3} onClick={() => setOpened('Mail')}>
          <Icon d="M3 6h18v12H3zM3 6l9 7 9-7" />
        </DockItem>
        <DockItem className="d-notes" label="Notes" onClick={() => setOpened('Notes')}>
          <Icon d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" />
        </DockItem>
        <DockItem className="d-maps" label="Maps" running onClick={() => setOpened('Maps')}>
          <Icon d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />
        </DockItem>
        <DockSeparator className="d-sep" />
        <DockItem className="d-trash" label="Trash" disabled onClick={() => setOpened('Trash')}>
          <Icon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
        </DockItem>
      </Dock>
      <Dock id="side" label="Folders" orientation="vertical" magnify={false}>
        <DockItem className="s-home" label="Home">
          <Icon d="M3 11 12 4l9 7v9H3z" />
        </DockItem>
        <DockItem className="s-docs" label="Documents">
          <Icon d="M6 3h8l4 4v14H6z" />
        </DockItem>
      </Dock>
      <output id="opened">{opened}</output>
    </>
  )
}
