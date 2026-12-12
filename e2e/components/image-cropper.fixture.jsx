import { useState } from 'react'

import { ImageCropper } from '../../src/react/image-cropper.tsx'

// 네트워크 없이 400×300 그림: 네 색 사분면. 뷰포트 안쪽이 딱 400×300이라 화소 하나가 CSS 화소 하나다
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
  '<rect width="200" height="150" fill="#ef4444"/><rect x="200" width="200" height="150" fill="#22c55e"/>' +
  '<rect y="150" width="200" height="150" fill="#3b82f6"/><rect x="200" y="150" width="200" height="150" fill="#eab308"/></svg>'
const SRC = `data:image/svg+xml,${encodeURIComponent(svg)}`
const describe = (c) => `${c.x},${c.y},${c.width},${c.height}`

export function App() {
  const [change, setChange] = useState('')
  const [commit, setCommit] = useState('')
  return (
    <>
      <form id="f" onSubmit={(e) => e.preventDefault()}>
        <ImageCropper
          id="a"
          src={SRC}
          alt="Four coloured squares"
          aria-label="Profile photo"
          name="crop"
          style={{ width: 428 }}
          onCropChange={(c, d) => setChange(`${d.reason}:${describe(c)}`)}
          onCropCommit={(c, d) => setCommit(`${d.reason}:${describe(c)}`)}
        />
        <ImageCropper id="off" src={SRC} alt="Four coloured squares, locked" aria-label="Locked photo" name="off" disabled zoom={false} style={{ width: 228 }} />
      </form>
      <output id="change">{change}</output>
      <output id="commit">{commit}</output>
      <ImageCropper id="sq" src={SRC} alt="Four coloured squares, square crop" aria-label="Square photo" aspectRatio={1} glass={false} shape="circle" style={{ width: 428 }} />
    </>
  )
}
