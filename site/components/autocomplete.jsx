import { Autocomplete, AutocompleteContent, AutocompleteEmpty, AutocompleteInput, AutocompleteItem, AutocompleteLabel, AutocompleteList } from 'tobiglass/react/autocomplete'

const TOPICS = ['Accessibility', 'Animation', 'Color', 'Design systems', 'Glass', 'Layout', 'Motion', 'Typography']

export default function Demo() {
  return (
    <div style={{ width: 'min(320px, 80vw)' }}>
      <Autocomplete name="topic">
        <AutocompleteLabel>Topic</AutocompleteLabel>
        <AutocompleteInput placeholder="Type anything" />
        <AutocompleteContent>
          <AutocompleteList>
            {TOPICS.map((topic) => (
              <AutocompleteItem key={topic} value={topic}>
                {topic}
              </AutocompleteItem>
            ))}
          </AutocompleteList>
          <AutocompleteEmpty>No suggestions. Your words are kept.</AutocompleteEmpty>
        </AutocompleteContent>
      </Autocomplete>
    </div>
  )
}
