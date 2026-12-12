import { useState } from 'react'

import { CommandPalette, CommandPaletteContent, CommandPaletteGroup, CommandPaletteItem, CommandPaletteSeparator, CommandPaletteTrigger } from '../../src/react/command-palette.tsx'

export function App() {
  const [ran, setRan] = useState('')
  return (
    <>
      <CommandPalette>
        <CommandPaletteTrigger className="open">Search commands</CommandPaletteTrigger>
        <CommandPaletteContent className="palette" label="Command palette" placeholder="Type a command or search…" onAction={(value) => setRan(value)}>
          <CommandPaletteGroup heading="Files" className="g-files">
            <CommandPaletteItem value="new-file">New file</CommandPaletteItem>
            <CommandPaletteItem value="open-file">Open file…</CommandPaletteItem>
            <CommandPaletteItem value="print" disabled>
              Print
            </CommandPaletteItem>
          </CommandPaletteGroup>
          <CommandPaletteSeparator />
          <CommandPaletteGroup heading="Settings" className="g-settings">
            <CommandPaletteItem value="theme" keywords={['dark', 'light']}>
              Change theme
            </CommandPaletteItem>
            <CommandPaletteItem value="language">Change language</CommandPaletteItem>
          </CommandPaletteGroup>
        </CommandPaletteContent>
      </CommandPalette>
      <button id="after">After</button>
      <output id="ran">{ran}</output>
      <div aria-hidden="true" style={{ height: 2000 }} />
    </>
  )
}
