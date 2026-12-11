import { SearchField } from 'tobiglass/react/search-field'

export default function Demo() {
  return <SearchField aria-label="Search templates" name="q" placeholder="Search templates" defaultValue="glass" style={{ width: 'min(360px, 80vw)' }} />
}
