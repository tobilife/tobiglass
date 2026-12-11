import { Listbox, ListboxItem } from 'tobiglass/react/listbox'

export default function Demo() {
  return (
    <Listbox aria-label="Sort by" name="sort" defaultValue="newest" style={{ width: 'min(280px, 100%)' }}>
      <ListboxItem value="newest">Newest first</ListboxItem>
      <ListboxItem value="oldest">Oldest first</ListboxItem>
      <ListboxItem value="price-low">Price, low to high</ListboxItem>
      <ListboxItem value="price-high">Price, high to low</ListboxItem>
    </Listbox>
  )
}
