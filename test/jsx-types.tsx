// 타입 검사 전용 (tsc --noEmit). 실행하지 않는다: `<tobi-*>` 태그가 React JSX 타입에 있는지 본다.
import type {} from '../src/elements/jsx'

export const ok = (
  <form>
    <tobi-switch name="wifi" checked disabled={false} onClick={(e) => e.currentTarget.checked} />
    <tobi-checkbox name="agree" value="yes" indeterminate />
    <tobi-slider name="volume" min={0} max="10" step={1} value={4} />
    <tobi-segmented name="view" value="b">
      <button value="a">A</button>
    </tobi-segmented>
    <tobi-dialog label="Delete file" open />
    <tobi-toaster max={3} />
  </form>
)

// @ts-expect-error checked는 boolean이다
export const wrongChecked = <tobi-switch checked="yes" />
// @ts-expect-error 선언하지 않은 tobi 태그는 없다
export const unknownTag = <tobi-nothing />
