import { Progress, ProgressLabel, ProgressValue } from 'tobiglass/react/progress'

export default function Demo() {
  return (
    <div className="stack" style={{ width: 'min(360px, 80vw)', justifyItems: 'stretch' }}>
      <Progress value={64}>
        <ProgressLabel>Uploading photos</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Progress value={null} aria-label="Preparing" />
    </div>
  )
}
