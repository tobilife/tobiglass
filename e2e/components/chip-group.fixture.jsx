import { useState } from 'react'

import { Chip, ChipGroup } from '../../src/react/chip-group.tsx'

export function App() {
  const [value, setValue] = useState(['thai'])
  return (
    <>
      <form id="f" style={{ width: 300 }}>
        <div id="cuisine">
          <ChipGroup aria-label="Cuisine" name="cuisine" multiple defaultValue={['thai']} onValueChange={setValue}>
            <Chip value="thai">Thai</Chip>
            <Chip value="korean">Korean</Chip>
            <Chip value="mexican" disabled>
              Mexican
            </Chip>
            <Chip value="italian">Italian</Chip>
            <Chip value="ethiopian">Ethiopian</Chip>
          </ChipGroup>
        </div>
        <div id="price">
          <ChipGroup aria-label="Price" name="price" defaultValue={['mid']}>
            <Chip value="low">Low</Chip>
            <Chip value="mid">Mid</Chip>
            <Chip value="high">High</Chip>
          </ChipGroup>
        </div>
        <button type="reset" id="reset">
          Reset
        </button>
      </form>
      <output id="value">{value.join(',')}</output>
    </>
  )
}
