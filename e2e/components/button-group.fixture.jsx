import { Button } from '../../src/react/button.tsx'
import { ButtonGroup } from '../../src/react/button-group.tsx'

export function App() {
  return (
    <>
      <ButtonGroup id="row" label="Text alignment">
        <Button className="b-left">Left</Button>
        <Button className="b-center">Center</Button>
        <Button className="b-right">Right</Button>
      </ButtonGroup>
      <ButtonGroup id="column" label="Zoom" orientation="vertical">
        <Button className="b-in">Zoom in</Button>
        <Button className="b-out">Zoom out</Button>
      </ButtonGroup>
    </>
  )
}
