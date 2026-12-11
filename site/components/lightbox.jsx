import { Lightbox, LightboxTrigger } from 'tobiglass/react/lightbox'

// 바깥 사진에 기대지 않게 그린 풍경: 문서 사이트에 깨진 그림이 없도록
const scene = (sky, land, sun) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><defs><linearGradient id="s" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="1200" height="800" fill="url(#s)"/><circle cx="820" cy="330" r="90" fill="${sun}"/><path d="M0 560q300-120 600-20t600-40v300H0z" fill="${land[0]}"/><path d="M0 650q340-90 640 0t560-30v180H0z" fill="${land[1]}"/></svg>`)}`

const PHOTOS = [
  { src: scene(['#ff9a8b', '#ffd3a5'], ['#c2410c', '#7c2d12'], '#fff7ed'), alt: 'Orange dunes under a pink morning sky', caption: 'Morning over the dunes' },
  { src: scene(['#4facfe', '#c2e9fb'], ['#0e7490', '#164e63'], '#ffffff'), alt: 'Blue hills under a clear midday sky', caption: 'Midday in the hills' },
  { src: scene(['#141e30', '#4b3f72'], ['#1e1b4b', '#0f0a2a'], '#fde68a'), alt: 'Dark valley under a rising moon', caption: 'Moonrise' },
]

export default function Demo() {
  return (
    <Lightbox images={PHOTOS} label="Landscapes">
      <div className="row">
        {PHOTOS.map((photo, i) => (
          <LightboxTrigger key={photo.alt} index={i} aria-label={`View ${photo.alt}`}>
            <img src={photo.src} alt="" width="120" height="80" style={{ display: 'block', borderRadius: 12 }} />
          </LightboxTrigger>
        ))}
      </div>
    </Lightbox>
  )
}
