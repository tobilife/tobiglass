import { Chip, ChipGroup } from 'tobiglass/react/chip-group'

export default function Demo() {
  return (
    <div className="stack">
      <ChipGroup aria-label="Cuisine" name="cuisine" multiple defaultValue={['thai', 'korean']}>
        <Chip value="thai">Thai</Chip>
        <Chip value="korean">Korean</Chip>
        <Chip value="mexican">Mexican</Chip>
        <Chip value="italian">Italian</Chip>
        <Chip value="indian">Indian</Chip>
      </ChipGroup>
      <ChipGroup aria-label="Price" name="price" defaultValue={['mid']}>
        <Chip value="low">Under $15</Chip>
        <Chip value="mid">$15 to $30</Chip>
        <Chip value="high">Over $30</Chip>
      </ChipGroup>
    </div>
  )
}
