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
} from 'tobiglass/react/context-menu'

export default function Demo() {
  return (
    <ContextMenu>
      <ContextMenuTrigger
        tabIndex={0}
        style={{ display: 'grid', placeItems: 'center', width: 'min(360px, 100%)', height: 180, border: '2px dashed currentColor', borderRadius: 18, textAlign: 'center', padding: 16, boxSizing: 'border-box' }}
      >
        Right-click, long-press, or focus and press Shift+F10
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem value="copy">
          Copy<ContextMenuShortcut>⌘C</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem value="paste">
          Paste<ContextMenuShortcut>⌘V</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuCheckboxItem value="grid" defaultChecked>
          Show grid
        </ContextMenuCheckboxItem>
        <ContextMenuSub>
          <ContextMenuSubTrigger>Share</ContextMenuSubTrigger>
          <ContextMenuSubContent>
            <ContextMenuItem value="email">Email link</ContextMenuItem>
            <ContextMenuItem value="copy-link">Copy link</ContextMenuItem>
          </ContextMenuSubContent>
        </ContextMenuSub>
        <ContextMenuSeparator />
        <ContextMenuItem value="delete" destructive>
          Delete
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
