import { useState } from 'react'

import { Lightbox, LightboxTrigger } from '../../src/react/lightbox.tsx'

// 바깥 사진에 기대지 않게 그린 그림
const photo = (hue, word) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="hsl(${hue} 70% 50%)"/><text x="400" y="270" font-size="72" font-family="sans-serif" text-anchor="middle" fill="#fff">${word}</text></svg>`)}`

const IMAGES = [
  { src: photo(10, 'Dunes'), alt: 'Red dunes at dawn', width: 800, height: 500, caption: 'Dawn over the dunes' },
  { src: photo(210, 'Sea'), alt: 'Blue sea under clouds', width: 800, height: 500 },
  { src: photo(130, 'Hills'), alt: 'Green hills in the rain', width: 800, height: 500 },
]

export function App() {
  const [shown, setShown] = useState(0)
  return (
    <>
      <Lightbox images={IMAGES} label="Trip photos" onIndexChange={setShown}>
        <div id="thumbs" style={{ display: 'flex', gap: 8 }}>
          {IMAGES.map((image, i) => (
            <LightboxTrigger key={image.alt} index={i} className={`t${i}`} aria-label={`View ${image.alt}`}>
              <img src={image.src} alt="" width="96" height="60" style={{ display: 'block', borderRadius: 12 }} />
            </LightboxTrigger>
          ))}
        </div>
      </Lightbox>
      <output id="shown">{shown}</output>
      <Lightbox images={IMAGES} label="Looping photos" loop>
        <LightboxTrigger className="loop" index={2}>
          Open looping viewer
        </LightboxTrigger>
      </Lightbox>
      {/* 페이지가 스크롤되어야 잠금이 보인다 */}
      <div style={{ height: 2400 }} />
    </>
  )
}
