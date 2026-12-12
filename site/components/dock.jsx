import { useState } from 'react'

import { Dock, DockItem, DockSeparator } from 'tobiglass/react/dock'

const Icon = ({ d, tint }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" rx="12" fill={tint} />
    <path d={d} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" transform="translate(12 12)" />
  </svg>
)

export default function Demo() {
  const [open, setOpen] = useState(['Mail'])
  const toggle = (app) => setOpen((list) => (list.includes(app) ? list.filter((a) => a !== app) : [...list, app]))
  return (
    <Dock label="Apps">
      <DockItem label="Mail" running={open.includes('Mail')} badge={3} onClick={() => toggle('Mail')}>
        <Icon tint="#1e6fd9" d="M2 5h20v14H2zM2 5l10 8 10-8" />
      </DockItem>
      <DockItem label="Notes" running={open.includes('Notes')} onClick={() => toggle('Notes')}>
        <Icon tint="#b8860b" d="M5 2h14v20H5zM8 8h8M8 12h8M8 16h5" />
      </DockItem>
      <DockItem label="Maps" running={open.includes('Maps')} onClick={() => toggle('Maps')}>
        <Icon tint="#1f8a4c" d="M8 3 2 5v16l6-2 8 2 6-2V3l-6 2zM8 3v16M16 5v16" />
      </DockItem>
      <DockSeparator />
      <DockItem label="Trash" onClick={() => setOpen([])}>
        <Icon tint="#5b6170" d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15" />
      </DockItem>
    </Dock>
  )
}
