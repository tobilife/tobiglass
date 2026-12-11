import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxLabel, ComboboxList } from 'tobiglass/react/combobox'

const CITIES = ['Amsterdam', 'Berlin', 'Busan', 'Lisbon', 'Osaka', 'Seoul', 'Taipei', 'Vienna']

export default function Demo() {
  return (
    <Combobox name="city">
      <ComboboxLabel>City</ComboboxLabel>
      <ComboboxInput placeholder="Search cities" />
      <ComboboxContent>
        <ComboboxList>
          {CITIES.map((city) => (
            <ComboboxItem key={city} value={city}>
              {city}
            </ComboboxItem>
          ))}
        </ComboboxList>
        <ComboboxEmpty>No city found</ComboboxEmpty>
      </ComboboxContent>
    </Combobox>
  )
}
