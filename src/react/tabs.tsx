import { useLayoutEffect, useRef, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { lensSkin, SEGMENTED_CSS } from '../dom/skins/segmented'
import { keyOf, lightCss, Style, useMergedRef, withParts } from './parts'
import { Tabs as Root, TabsList as List, TabsPanel as Panel, TabsTab } from './sdk/tabs'
import { Tokens } from './tokens'

const NAME = 'tabs-list'
// 탭 줄은 세그먼트 컨트롤과 같은 스킨: 고른 탭 위로 유리 렌즈가 건너간다. 세로 줄은 렌즈 없이 고른 탭만 칠한다
const CSS = `${lightCss(SEGMENTED_CSS, NAME, '[data-slot=tabs-tab]')}[data-tobi=${NAME}]{--segmented-ring:var(--tobi-accent);color:var(--tobi-ink)}[data-tobi=${NAME}] .lens:not([data-placed]){display:none}[data-tobi=${NAME}][data-orientation=vertical]{flex-direction:column;border-radius:22px}[data-tobi=${NAME}][data-orientation=vertical] [data-slot=tabs-tab]{text-align:start}[data-tobi=${NAME}][data-orientation=vertical] [data-slot=tabs-tab][data-selected]{background:var(--tobi-well)}[data-tobi=${NAME}] [data-slot=tabs-tab][data-selected]{font-weight:650}[data-tobi=tabs-panel]{padding:14px 4px;color:var(--tobi-ink)}[data-tobi=tabs-panel]:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px;border-radius:12px}[data-tobi=tabs]{display:grid;gap:4px;justify-items:start}[data-tobi=tabs][data-orientation=vertical]{grid-template-columns:auto 1fr;align-items:start}@media (forced-colors:active){[data-tobi=${NAME}] [data-slot=tabs-tab][data-selected]{outline:2px solid Highlight}}`

export type TabsProps<T extends string = string> = Parameters<typeof Root<T>>[0]

/**
 * 탭. 동작(tablist·tab·tabpanel 역할, 화살표와 Home·End, 자동·수동 고르기, RTL)은 UI SDK의 Tabs,
 * 겉모습은 세그먼트 컨트롤과 같은 유리 렌즈. 탭은 `TabsTab`, 내용은 `TabsPanel`을 같은 `value`로 짝짓는다.
 */
export function Tabs<T extends string = string>(props: TabsProps<T>): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="tabs" css={CSS} />
      <Root<T> {...props} data-tobi="tabs" />
    </>
  )
}

export type TabsListProps = ComponentProps<typeof List> & {
  /** 렌즈 유리 옵션. `false`면 유리 없이 옅은 알약. */
  glass?: Partial<GlassOptions> | false
  /** `false`면 렌즈가 스프링 없이 바로 옮겨 간다. `prefers-reduced-motion`은 늘 따른다. */
  motion?: boolean
}

/** 탭 줄. 고른 탭의 자리를 재서 렌즈를 그리로 옮긴다 (탭이 바뀌거나 줄 크기가 바뀌면 다시 잰다). */
export function TabsList({ glass, motion = true, children, ref, ...props }: TabsListProps): ReactElement {
  const root = useRef<HTMLDivElement | null>(null)
  const lens = useRef<HTMLSpanElement | null>(null)
  const merged = useMergedRef(ref, root)
  const glassKey = keyOf(glass)

  useLayoutEffect(() => {
    const host = root.current
    const el = lens.current
    if (!host || !el) return
    const skin = lensSkin(host, el, { glass: JSON.parse(glassKey) ?? undefined, motion })
    const read = (instant: boolean): void => {
      const tab = host.querySelector<HTMLElement>('[data-slot=tabs-tab][data-selected]')
      // 세로 줄은 렌즈 없이 칠한다
      if (!tab || host.getAttribute('data-orientation') === 'vertical' || !tab.offsetWidth) {
        el.removeAttribute('data-placed')
        return skin.hide()
      }
      el.setAttribute('data-placed', '')
      skin.place(tab.offsetLeft, tab.offsetWidth, instant)
    }
    read(true)
    const watch = new MutationObserver(() => read(false))
    watch.observe(host, { subtree: true, attributes: true, attributeFilter: ['data-selected', 'data-orientation'], childList: true })
    const size = typeof ResizeObserver === 'function' ? new ResizeObserver(() => read(true)) : null
    size?.observe(host)
    return () => {
      watch.disconnect()
      size?.disconnect()
      skin.destroy()
      el.hidden = false
    }
  }, [glassKey, motion])

  return (
    <>
      <Style name="tabs" css={CSS} />
      <List {...props} data-tobi={NAME} ref={merged}>
        {withParts(<span className="lens" aria-hidden="true" ref={lens} />, children)}
      </List>
    </>
  )
}

export type TabsPanelProps = ComponentProps<typeof Panel>

/** 탭 하나의 내용. 탭과 같은 `value`. */
export const TabsPanel = (props: TabsPanelProps): ReactElement => <Panel {...props} data-tobi="tabs-panel" />

export { TabsTab }
