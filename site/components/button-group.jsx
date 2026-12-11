import { Button } from 'tobiglass/react/button'
import { ButtonGroup } from 'tobiglass/react/button-group'

export default function Demo() {
  return (
    <div className="row" style={{ alignItems: 'flex-start', gap: 24 }}>
      <ButtonGroup label="Text alignment">
        <Button>Left</Button>
        <Button>Center</Button>
        <Button>Right</Button>
      </ButtonGroup>
      <ButtonGroup label="Zoom" orientation="vertical">
        <Button>Zoom in</Button>
        <Button>Zoom out</Button>
      </ButtonGroup>
    </div>
  )
}
