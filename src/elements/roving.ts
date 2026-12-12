// 탭 정지 하나로 묶인 컨트롤(라디오 묶음, 목록, 나중에 탭)의 키보드 계산. DOM이 없다: 노드에서 바로 시험한다.

export interface StepOptions {
  /** 오른쪽에서 왼쪽 쓰기: 좌우 화살표가 뒤집힌다. */
  rtl?: boolean
  /** `vertical`이면 위아래만, `horizontal`이면 좌우만 받는다. 기본은 둘 다. */
  orientation?: 'vertical' | 'horizontal' | 'both'
  /** 끝에서 처음으로 돈다. 기본 true. */
  wrap?: boolean
  /** Home·End를 받는다. 기본 true. */
  ends?: boolean
}

/**
 * 키 하나가 고르는 다음 자리. 처리하지 않는 키면 -1. `at`이 -1(아무것도 없음)이면 앞으로 가는 키는 처음, 뒤로 가는 키는 끝.
 * `count`는 고를 수 있는 것(꺼진 것을 뺀)만 센다.
 */
export function stepIndex(key: string, at: number, count: number, options: StepOptions = {}): number {
  if (count <= 0) return -1
  const { rtl = false, orientation = 'both', wrap = true, ends = true } = options
  const side = rtl ? -1 : 1
  let next: number
  if (key === 'ArrowDown' && orientation !== 'horizontal') next = at + 1
  else if (key === 'ArrowUp' && orientation !== 'horizontal') next = at - 1
  else if (key === 'ArrowRight' && orientation !== 'vertical') next = at + side
  else if (key === 'ArrowLeft' && orientation !== 'vertical') next = at - side
  else if (ends && key === 'Home') return 0
  else if (ends && key === 'End') return count - 1
  else return -1
  if (at < 0) return next > at ? 0 : count - 1
  return wrap ? (next + count) % count : Math.min(count - 1, Math.max(0, next))
}

/**
 * 글자를 치면 그 글로 시작하는 항목을 찾는다 (첫 글자로 찾기). 0.5초 안에 이어 치면 낱말로 찾고,
 * 같은 글자를 거듭 치면 그 글자로 시작하는 다음 항목으로 넘어간다. 못 찾으면 -1.
 */
export function typeahead(): (key: string, labels: readonly string[], at: number, now?: number) => number {
  let buffer = ''
  let last = -Infinity
  return (key, labels, at, now = Date.now()) => {
    if (key.length !== 1 || key === ' ' || !labels.length) return -1
    buffer = now - last > 500 ? key : buffer + key
    last = now
    const query = buffer.toLowerCase()
    const first = query.charAt(0)
    const repeat = [...query].every((c) => c === first)
    // 한 글자(또는 같은 글자 거듭)는 지금 것 다음부터, 낱말은 지금 것부터 찾는다: 이어 쳐도 제자리에 남는다
    const start = repeat ? at + 1 : Math.max(0, at)
    const count = labels.length
    for (let i = 0; i < count; i++) {
      const index = (((start + i) % count) + count) % count
      const label = (labels[index] ?? '').trim().toLowerCase()
      if (label.startsWith(repeat ? first : query)) return index
    }
    return -1
  }
}
