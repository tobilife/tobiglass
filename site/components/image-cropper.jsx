import { useState } from 'react'
import { ImageCropper } from 'tobiglass/react/image-cropper'

// 네트워크 없이 그리는 풍경 (저녁 하늘, 해, 언덕 셋)
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">' +
  '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2d6e"/><stop offset=".55" stop-color="#e0607e"/><stop offset="1" stop-color="#ffc27a"/></linearGradient></defs>' +
  '<rect width="960" height="640" fill="url(#s)"/><circle cx="640" cy="360" r="90" fill="#ffe6a8"/>' +
  '<path d="M0 420Q240 330 480 410T960 380V640H0z" fill="#5a3d7a"/><path d="M0 500Q300 420 620 500T960 470V640H0z" fill="#3a2a5c"/>' +
  '<path d="M0 570Q360 520 720 580T960 560V640H0z" fill="#21183a"/></svg>'
const photo = `data:image/svg+xml,${encodeURIComponent(svg)}`

export default function Demo() {
  const [crop, setCrop] = useState(null)
  return (
    <div style={{ display: 'grid', gap: 10, width: 'min(440px, 86vw)' }}>
      <ImageCropper src={photo} alt="Hills under an evening sun" aria-label="Cover photo" aspectRatio={16 / 9} name="cover" onCropCommit={setCrop} />
      <p style={{ margin: 0, fontVariantNumeric: 'tabular-nums' }}>{crop ? `${crop.width} × ${crop.height} pixels at ${crop.x}, ${crop.y}` : 'Loading the photo…'}</p>
    </div>
  )
}
