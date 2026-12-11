// WebGL 경로가 페이지를 다시 찍는 때를 정하는 순수 함수. DOM을 읽지 않는다 (유닛 테스트로 결정만 본다).
//
// TRIGGERS: 유리 붙이기·크기 변화, 문서 안 스크롤 영역의 스크롤, 창 크기, DOM 변화(MutationObserver),
// 그림·글꼴 로드, 전환·애니메이션 끝, 색 구성 변화, 탭이 다시 보일 때, 밝힌 video·canvas 원본의 새 프레임.
// 문서 자체의 스크롤은 찍지 않는다: 그림을 문서 좌표로 두고 자리만 옮긴다. 다만 고정(fixed, sticky,
// background-attachment: fixed) 요소를 그린 그림은 스크롤에 따라 달라지므로 그때는 다시 찍는다.
// 유리가 그림 밖으로 나가면 (고정 유리 아래로 스크롤해 여유분을 다 쓰면) 그때 한 번 찍는다.

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** b가 a를 다 담는지. */
export const within = (a: Rect, b: Rect | null): boolean => !!b && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h

/** 사각형을 dx, dy만큼 옮긴다. */
export const shift = (r: Rect, dx: number, dy: number): Rect => ({ x: r.x + dx, y: r.y + dy, w: r.w, h: r.h })

export interface FrameState {
  /** 찍을 일이 생겼다 (트리거). */
  dirty: boolean
  /** 지금 그림 (문서 좌표). 없으면 null. */
  captured: Rect | null
  /** 유리들이 끌어올 영역 (문서 좌표). */
  needs: Rect[]
}

/** 이 프레임에 페이지를 찍어야 하는지. 아니면 지금 그림을 옮겨 그리기만 한다. */
export function needsCapture(state: FrameState): boolean {
  if (state.dirty || !state.captured) return true
  return state.needs.some((r) => !within(r, state.captured))
}

/**
 * 스크롤 이벤트가 다시 찍기를 부르는지. 문서 스크롤은 그림을 옮기기만 하면 된다.
 * 안쪽 스크롤 영역(그 안의 글자가 움직인다)과, 고정 요소가 든 그림은 다시 찍는다.
 */
export const scrollCaptures = (documentScroll: boolean, pinned: boolean): boolean => !documentScroll || pinned

export interface MarginInput {
  /** 유리 둘레를 다 묶은 영역 (문서 좌표). */
  region: Rect
  /** 마지막 스크롤 방향: 1 아래로, -1 위로, 0 모름. */
  direction: -1 | 0 | 1
  /** 뷰포트 높이 (CSS px). */
  viewport: number
  /** 문서 높이 (CSS px): 여유분은 문서 밖으로 나가지 않는다. */
  documentHeight: number
  /** CSS px 하나의 화소 수. */
  scale: number
  /** 그림 최대 화소 수. */
  budget: number
  /** 텍스처 한 변의 최대 화소 수. */
  maxTexture: number
}

/**
 * 스크롤할 쪽으로 여유분을 붙인 영역. 방향을 모르면 위아래로 반씩 붙인다.
 * 여유분은 뷰포트 하나까지이고, 화소 예산과 텍스처 크기를 넘지 않을 만큼만 붙인다
 * (여유분 때문에 그림 해상도를 낮추지 않는다). 붙일 수 없으면 영역 그대로다.
 */
export function withMargin(input: MarginInput): Rect {
  const { region, direction, viewport, documentHeight, scale, budget, maxTexture } = input
  const s = Math.max(scale, 1e-6)
  const byBudget = budget / (s * s * Math.max(region.w, 1)) - region.h
  const byTexture = maxTexture / s - region.h
  const margin = Math.floor(Math.max(0, Math.min(viewport, byBudget, byTexture)))
  if (!margin) return region
  const up = direction < 0 ? margin : direction > 0 ? 0 : Math.floor(margin / 2)
  const down = margin - up
  const top = Math.max(Math.min(0, region.y), region.y - up)
  const bottom = Math.min(Math.max(documentHeight, region.y + region.h), region.y + region.h + down)
  return { x: region.x, y: top, w: region.w, h: bottom - top }
}

/**
 * 찍기가 오래 걸린 페이지에서 다음 찍기를 허락하는 시각: 찍기에 든 만큼 쉬었다 찍는다
 * (스크롤 중 메인 스레드를 다 쓰지 않게). 8 ms 안이면 쉬지 않는다.
 */
export const nextAllowed = (now: number, cost: number): number => (cost > 8 ? now + cost * 2 : 0)
