import { CommandPalette, CommandPaletteContent, CommandPaletteGroup, CommandPaletteItem, CommandPaletteSeparator, CommandPaletteTrigger } from 'tobiglass/react/command-palette'

export default function Demo() {
  return (
    <CommandPalette>
      <CommandPaletteTrigger>Search commands…</CommandPaletteTrigger>
      <CommandPaletteContent label="Command palette" placeholder="Type a command or search…">
        <CommandPaletteGroup heading="Files">
          <CommandPaletteItem value="new-file" shortcut="mod+alt+n">
            New file
          </CommandPaletteItem>
          <CommandPaletteItem value="open-file">Open file…</CommandPaletteItem>
          <CommandPaletteItem value="share" keywords={['link', 'invite']}>
            Share project
          </CommandPaletteItem>
        </CommandPaletteGroup>
        <CommandPaletteSeparator />
        <CommandPaletteGroup heading="Settings">
          <CommandPaletteItem value="theme" keywords={['dark', 'light', 'appearance']}>
            Change theme
          </CommandPaletteItem>
          <CommandPaletteItem value="language">Change language</CommandPaletteItem>
          <CommandPaletteItem value="shortcuts">Keyboard shortcuts</CommandPaletteItem>
        </CommandPaletteGroup>
      </CommandPaletteContent>
    </CommandPalette>
  )
}
