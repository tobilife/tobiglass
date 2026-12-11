import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport } from 'tobiglass/react/carousel'

const SLIDES = [
  ['Dawn', 'linear-gradient(135deg,#ff9a8b,#ff6a88 55%,#ff99ac)'],
  ['Noon', 'linear-gradient(135deg,#43cea2,#185a9d)'],
  ['Dusk', 'linear-gradient(135deg,#f7971e,#ffd200)'],
  ['Night', 'linear-gradient(135deg,#141e30,#243b55)'],
]

export default function Demo() {
  return (
    <Carousel aria-label="Times of day" style={{ width: 'min(420px, 100%)' }}>
      <CarouselViewport>
        <CarouselContent>
          {SLIDES.map(([name, background]) => (
            <CarouselItem key={name}>
              <div style={{ height: 220, display: 'grid', placeItems: 'end start', padding: 18, background, color: '#fff', fontSize: 22, fontWeight: 700, boxSizing: 'border-box' }}>{name}</div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </CarouselViewport>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  )
}
