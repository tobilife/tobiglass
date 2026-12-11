import { Skeleton, SkeletonGroup, SkeletonText } from '../../src/react/skeleton.tsx'

export function App() {
  return (
    <SkeletonGroup id="group" label="Loading profile">
      <Skeleton circle width={48} />
      <SkeletonText lines={3} />
      <Skeleton width={200} height={120} />
    </SkeletonGroup>
  )
}
