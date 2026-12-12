import { useState } from 'react'

import { Autocomplete, AutocompleteContent, AutocompleteEmpty, AutocompleteInput, AutocompleteItem, AutocompleteLabel, AutocompleteList } from '../../src/react/autocomplete.tsx'

const CITIES = ['Amsterdam', 'Berlin', 'Busan', 'Lisbon', 'Osaka', 'Seoul']

export function App() {
  const [value, setValue] = useState('')
  const [sent, setSent] = useState('')
  return (
    <>
      <form
        id="f"
        style={{ width: 300 }}
        onSubmit={(e) => {
          e.preventDefault()
          setSent(String(new FormData(e.currentTarget).get('city')))
        }}
      >
        <Autocomplete name="city" onValueChange={(next) => setValue(next)}>
          <AutocompleteLabel>City</AutocompleteLabel>
          <AutocompleteInput placeholder="Type any city" />
          <AutocompleteContent>
            <AutocompleteList>
              {CITIES.map((city) => (
                <AutocompleteItem key={city} value={city}>
                  {city}
                </AutocompleteItem>
              ))}
            </AutocompleteList>
            <AutocompleteEmpty>No suggestions. Your text is kept.</AutocompleteEmpty>
          </AutocompleteContent>
        </Autocomplete>
        <button type="submit">Send</button>
      </form>
      <output id="value">{value}</output>
      <output id="sent">{sent}</output>
    </>
  )
}
