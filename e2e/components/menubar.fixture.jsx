import { useState } from 'react'

import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from '../../src/react/menubar.tsx'

export function App() {
  const [picked, setPicked] = useState('')
  return (
    <>
      <Menubar id="bar" label="Application">
        <MenubarMenu>
          <MenubarTrigger className="m-file">File</MenubarTrigger>
          <MenubarContent className="c-file">
            <MenubarItem value="new" onSelect={() => setPicked('new')}>
              New file<MenubarShortcut>⌘N</MenubarShortcut>
            </MenubarItem>
            <MenubarItem value="open" onSelect={() => setPicked('open')}>
              Open…
            </MenubarItem>
            <MenubarSub>
              <MenubarSubTrigger className="i-recent">Open recent</MenubarSubTrigger>
              <MenubarSubContent>
                <MenubarItem value="notes" onSelect={() => setPicked('notes')}>
                  notes.md
                </MenubarItem>
              </MenubarSubContent>
            </MenubarSub>
            <MenubarSeparator />
            <MenubarItem value="quit" destructive onSelect={() => setPicked('quit')}>
              Quit
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger className="m-edit">Edit</MenubarTrigger>
          <MenubarContent className="c-edit">
            <MenubarItem value="undo" onSelect={() => setPicked('undo')}>
              Undo
            </MenubarItem>
            <MenubarItem value="redo" onSelect={() => setPicked('redo')}>
              Redo
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger className="m-view">View</MenubarTrigger>
          <MenubarContent className="c-view">
            <MenubarCheckboxItem value="toolbar" defaultChecked>
              Show toolbar
            </MenubarCheckboxItem>
            <MenubarSeparator />
            <MenubarRadioGroup defaultValue="fit">
              <MenubarRadioItem value="fit">Fit</MenubarRadioItem>
              <MenubarRadioItem value="fill">Fill</MenubarRadioItem>
            </MenubarRadioGroup>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
      <button id="after">After</button>
      <output id="picked">{picked}</output>
    </>
  )
}
