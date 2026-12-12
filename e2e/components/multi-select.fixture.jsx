import { useState } from 'react'

import { MultiSelect, MultiSelectContent, MultiSelectEmpty, MultiSelectInput, MultiSelectItem, MultiSelectLabel, MultiSelectList } from '../../src/react/multi-select.tsx'

const TOPPINGS = [
  ['cheese', 'Cheese'],
  ['ham', 'Ham'],
  ['olives', 'Olives'],
  ['peppers', 'Peppers'],
  ['basil', 'Basil'],
]

export function App() {
  const [value, setValue] = useState('cheese')
  const [sent, setSent] = useState('')
  return (
    <>
      <form
        id="f"
        style={{ width: 340 }}
        onSubmit={(e) => {
          e.preventDefault()
          setSent(new FormData(e.currentTarget).getAll('toppings').join(','))
        }}
      >
        <MultiSelect name="toppings" defaultValue={['cheese']} onValueChange={(next) => setValue(next.join(','))}>
          <MultiSelectLabel>Toppings</MultiSelectLabel>
          <MultiSelectInput placeholder="Add toppings" />
          <MultiSelectContent>
            <MultiSelectList>
              {TOPPINGS.map(([id, label]) => (
                <MultiSelectItem key={id} value={id}>
                  {label}
                </MultiSelectItem>
              ))}
            </MultiSelectList>
            <MultiSelectEmpty>No topping found</MultiSelectEmpty>
          </MultiSelectContent>
        </MultiSelect>
        <button type="submit">Order</button>
      </form>
      <output id="value">{value}</output>
      <output id="sent">{sent}</output>
    </>
  )
}
