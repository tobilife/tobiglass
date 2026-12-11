import { Toggle, ToggleGroup } from 'tobiglass/react/toggle'

export default function Demo() {
  return (
    <div className="stack">
      <ToggleGroup aria-label="Cuisine" multiple defaultValue={['thai']}>
        <Toggle value="thai">Thai</Toggle>
        <Toggle value="korean">Korean</Toggle>
        <Toggle value="mexican">Mexican</Toggle>
      </ToggleGroup>
      <Toggle>Open now</Toggle>
    </div>
  )
}
