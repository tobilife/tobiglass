import { Button } from 'tobiglass/react/button'
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuSeparator, MenuShortcut, MenuTrigger } from 'tobiglass/react/menu'

export default function Demo() {
  return (
    <Menu>
      <MenuTrigger render={<Button className="btn" />}>File</MenuTrigger>
      <MenuContent>
        <MenuItem value="rename">
          Rename<MenuShortcut>F2</MenuShortcut>
        </MenuItem>
        <MenuItem value="duplicate">
          Duplicate<MenuShortcut>⌘D</MenuShortcut>
        </MenuItem>
        <MenuCheckboxItem value="pin" defaultChecked>
          Pin to sidebar
        </MenuCheckboxItem>
        <MenuSeparator />
        <MenuItem value="delete" destructive>
          Delete
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}
