import { useState } from 'react'

import { Listbox, ListboxGroup, ListboxGroupLabel, ListboxItem, ListboxSeparator } from '../../src/react/listbox.tsx'

export function App() {
  const [fruit, setFruit] = useState('apple')
  return (
    <>
      <form id="f" style={{ width: 280 }}>
        <Listbox id="fruit" name="fruit" aria-label="Fruit" defaultValue="apple" onValueChange={(next) => setFruit(String(next))}>
          <ListboxItem value="apple">Apple</ListboxItem>
          <ListboxItem value="banana">Banana</ListboxItem>
          <ListboxItem value="cherry" disabled>
            Cherry
          </ListboxItem>
          <ListboxItem value="date">Date</ListboxItem>
          <ListboxItem value="elderberry">Elderberry</ListboxItem>
        </Listbox>
      </form>
      <output id="value">{fruit}</output>
      <form id="m" style={{ width: 280 }}>
        <Listbox id="toppings" name="toppings" aria-label="Toppings" multiple defaultValue={['cheese']}>
          <ListboxGroup>
            <ListboxGroupLabel>Classic</ListboxGroupLabel>
            <ListboxItem value="cheese">Cheese</ListboxItem>
            <ListboxItem value="ham">Ham</ListboxItem>
          </ListboxGroup>
          <ListboxSeparator />
          <ListboxItem value="olives">Olives</ListboxItem>
        </Listbox>
      </form>
      <div style={{ width: 280 }}>
        <Listbox id="sort" aria-label="Sort by" glass defaultValue="new">
          <ListboxItem value="new">Newest first</ListboxItem>
          <ListboxItem value="old">Oldest first</ListboxItem>
        </Listbox>
      </div>
    </>
  )
}
