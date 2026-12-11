import { Button } from 'tobiglass/react/button'
import { Tooltip, TooltipContent, TooltipTrigger } from 'tobiglass/react/tooltip'

export default function Demo() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button className="btn" />}>Archive</TooltipTrigger>
      <TooltipContent>Moves it out of the inbox. Shortcut: E</TooltipContent>
    </Tooltip>
  )
}
