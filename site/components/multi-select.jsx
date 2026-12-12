import { MultiSelect, MultiSelectContent, MultiSelectEmpty, MultiSelectInput, MultiSelectItem, MultiSelectLabel, MultiSelectList } from 'tobiglass/react/multi-select'

const LANGUAGES = [
  ['ko', 'Korean'],
  ['en', 'English'],
  ['ja', 'Japanese'],
  ['fr', 'French'],
  ['de', 'German'],
  ['es', 'Spanish'],
  ['ar', 'Arabic'],
]

export default function Demo() {
  return (
    <div style={{ width: 'min(360px, 84vw)' }}>
      <MultiSelect name="languages" defaultValue={['ko', 'en']}>
        <MultiSelectLabel>Languages you speak</MultiSelectLabel>
        <MultiSelectInput placeholder="Add a language" />
        <MultiSelectContent>
          <MultiSelectList>
            {LANGUAGES.map(([code, name]) => (
              <MultiSelectItem key={code} value={code}>
                {name}
              </MultiSelectItem>
            ))}
          </MultiSelectList>
          <MultiSelectEmpty>No language found</MultiSelectEmpty>
        </MultiSelectContent>
      </MultiSelect>
    </div>
  )
}
