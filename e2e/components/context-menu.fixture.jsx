import { useState } from 'react'

import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '../../src/react/context-menu.tsx'

const AREA = { display: 'grid', placeItems: 'center', width: 360, height: 200, border: '2px dashed #fff', borderRadius: 16, color: '#fff', fontSize: 15 }

export function App() {
  const [picked, setPicked] = useState('')
  return (
    <>
      <button id="before">Before</button>
      <ContextMenu>
        <ContextMenuTrigger id="area" tabIndex={0} style={AREA}>
          Right-click, long-press or press Shift+F10
        </ContextMenuTrigger>
        <ContextMenuContent className="menu">
          <ContextMenuItem value="copy" onSelect={() => setPicked('copy')}>
            Copy<ContextMenuShortcut>⌘C</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem value="duplicate" onSelect={() => setPicked('duplicate')}>
            Duplicate
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuCheckboxItem value="grid" defaultChecked>
            Show grid
          </ContextMenuCheckboxItem>
          <ContextMenuSub>
            <ContextMenuSubTrigger className="i-share">Share</ContextMenuSubTrigger>
            <ContextMenuSubContent className="sub">
              <ContextMenuItem value="email" onSelect={() => setPicked('email')}>
                Email link
              </ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuSeparator />
          <ContextMenuItem value="delete" destructive onSelect={() => setPicked('delete')}>
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <ContextMenu>
        <ContextMenuTrigger id="plain" disabled style={{ ...AREA, height: 80 }}>
          The browser’s own menu
        </ContextMenuTrigger>
        <ContextMenuContent className="plain-menu">
          <ContextMenuItem value="never">Never shown</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <output id="picked">{picked}</output>
    </>
  )
}
