import { Button } from 'tobiglass/react/button'
import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from 'tobiglass/react/popover'

export default function Demo() {
  return (
    <Popover>
      <PopoverTrigger render={<Button className="btn" />}>Share</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Share this page</PopoverTitle>
        <PopoverDescription>Anyone with the link can view it.</PopoverDescription>
        <PopoverClose render={<Button className="btn primary" />}>Copy link</PopoverClose>
      </PopoverContent>
    </Popover>
  )
}
