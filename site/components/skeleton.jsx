import { Skeleton, SkeletonGroup, SkeletonText } from 'tobiglass/react/skeleton'

export default function Demo() {
  return (
    <SkeletonGroup label="Loading profile" style={{ width: 'min(360px, 100%)' }}>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <Skeleton circle width={48} />
        <SkeletonText lines={2} />
      </div>
      <Skeleton height={140} radius={18} />
      <SkeletonText lines={3} />
    </SkeletonGroup>
  )
}
