import { Button } from 'tobiglass/react/button'
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from 'tobiglass/react/drawer'
import { Toggle, ToggleGroup } from 'tobiglass/react/toggle'

export default function Demo() {
  return (
    <Drawer>
      <DrawerTrigger render={<Button className="btn" />}>Filters</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>Filters</DrawerTitle>
        <DrawerDescription>Drag down or press Done to close.</DrawerDescription>
        <ToggleGroup aria-label="Price" multiple>
          <Toggle value="1">$</Toggle>
          <Toggle value="2">$$</Toggle>
          <Toggle value="3">$$$</Toggle>
        </ToggleGroup>
        <DrawerClose render={<Button className="btn primary" />}>Done</DrawerClose>
      </DrawerContent>
    </Drawer>
  )
}
