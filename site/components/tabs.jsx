import { Tabs, TabsList, TabsPanel, TabsTab } from 'tobiglass/react/tabs'

export default function Demo() {
  return (
    <Tabs defaultValue="overview">
      <TabsList aria-label="Product">
        <TabsTab value="overview">Overview</TabsTab>
        <TabsTab value="specs">Specs</TabsTab>
        <TabsTab value="reviews">Reviews</TabsTab>
      </TabsList>
      <TabsPanel value="overview">A light jacket for spring rain.</TabsPanel>
      <TabsPanel value="specs">380 g, two pockets, packs into its hood.</TabsPanel>
      <TabsPanel value="reviews">4.6 out of 5 from 212 reviews.</TabsPanel>
    </Tabs>
  )
}
