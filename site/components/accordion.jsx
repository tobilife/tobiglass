import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from 'tobiglass/react/accordion'

export default function Demo() {
  return (
    <Accordion defaultValue={['ship']} style={{ width: 'min(460px, 100%)' }}>
      <AccordionItem value="ship">
        <AccordionTrigger>When will my order ship?</AccordionTrigger>
        <AccordionPanel>Orders placed before 2 PM leave the same day.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="return">
        <AccordionTrigger>Can I return it?</AccordionTrigger>
        <AccordionPanel>Yes, within 30 days, in its box.</AccordionPanel>
      </AccordionItem>
    </Accordion>
  )
}
