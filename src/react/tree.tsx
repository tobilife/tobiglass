import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { Tree as Root, TreeGroup, TreeItem, TreeItemIndicator, TreeItemLabel as Label, treeFromPaths, type TreeItemData, type TreeMode, type TreeProps as RootProps } from './sdk/tree'
import { mapChildren, Tokens } from './tokens'

export type { TreeItemData, TreeMode }

const R = '[data-tobi=tree]'
const L = `${R} [data-slot=tree-label]`
const V = '[data-tobi=tree-chevron]'
// 줄 하나는 항목의 글(label)이다: 44pt 높이, 깊이(--tree-level)만큼 글 시작 쪽을 띄운다(논리 속성이라 RTL에서는 오른쪽).
// 초점은 항목(treeitem) 전체가 받지만 링은 그 항목의 줄에만 그린다: 펼친 가지 전체를 두르지 않게.
// 꺾쇠는 가지에만 보이고(잎은 자리만 차지), 글 끝 쪽(›)을 보다가 펼치면 아래로 돈다. RTL에서는 뒤집혀 반대로 돈다
const CSS = `${R}{display:grid;min-width:0;padding:4px;color:var(--tobi-ink);font-size:15px}${R} [role=treeitem]{display:block;outline:none}${L}{box-sizing:border-box;display:flex;align-items:center;gap:6px;min-height:44px;padding-block:4px;padding-inline:calc((var(--tree-level,1) - 1)*var(--tree-indent,20px) + 6px) 10px;border-radius:10px;color:inherit;text-decoration:none;cursor:default;user-select:none;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}${L}:hover{background:color-mix(in srgb,var(--tobi-ink) 7%,transparent)}${L}[data-selected]{background:color-mix(in srgb,var(--tobi-accent) 16%,transparent);font-weight:600}${L}[data-disabled]{opacity:.5}${R} [role=treeitem]:focus-visible>[data-slot=tree-label]{outline:2px solid var(--tobi-accent);outline-offset:-2px}${V}{flex:none;display:grid;place-items:center;width:24px;height:24px;color:var(--tobi-soft);transition:rotate var(--tobi-dur-2,.25s) cubic-bezier(.3,1.3,.5,1)}${V}:not([data-branch]){visibility:hidden}${V} svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}${V}[data-expanded]{rotate:90deg}${V}:dir(rtl){scale:-1 1}${V}[data-expanded]:dir(rtl){rotate:-90deg}${R} [data-slot=tree-group]{height:var(--tree-group-height,auto);overflow:hidden;transition:height var(--tobi-dur-2,.28s) cubic-bezier(.3,1,.4,1)}${R} [data-slot=tree-group]:is([data-starting-style],[data-ending-style]){height:0}@media (prefers-reduced-motion:reduce){${L},${V},${R} [data-slot=tree-group]{transition:none}${R} [data-slot=tree-group]:is([data-starting-style],[data-ending-style]){height:var(--tree-group-height,auto)}}@media (forced-colors:active){${L}[data-selected]{background:Highlight;color:HighlightText;forced-color-adjust:none}${L}[data-selected] ${V}{color:inherit}}`

// 표시(indicator)는 UI SDK의 부분이다: 누르면 고르지 않고 펼치기만 하고, Alt·Option과 함께면 안쪽까지 모두 펼친다
const CHEVRON = (
  <TreeItemIndicator data-tobi="tree-chevron">
    <svg viewBox="0 0 24 24">
      <path d="M9 6l6 6-6 6" />
    </svg>
  </TreeItemIndicator>
)

/** 이 컴포넌트는 체크 상자를 그리지 않는다: 체크 옵션은 받지 않는다. */
type NoChecks = { checkable?: never; checked?: never; defaultChecked?: never; onCheckedChange?: never; checkStrategy?: never }

export type TreeProps<Mode extends TreeMode = 'single'> = RootProps<Mode> & NoChecks

/** `items`(또는 `paths`) 자료를 우리 줄(꺾쇠가 붙은 글)로 그린다. UI SDK의 기본 렌더러에는 꺾쇠가 없다. */
function Items({ items }: { items: readonly TreeItemData[] }): ReactElement {
  return (
    <>
      {items.map((item) => (
        <TreeItem key={item.value} value={item.value} branch={item.children !== undefined} disabled={item.disabled}>
          <TreeItemLabel render={item.href ? <a href={item.href} /> : undefined}>{item.label}</TreeItemLabel>
          {item.children && (
            <TreeGroup>
              <Items items={item.children} />
            </TreeGroup>
          )}
        </TreeItem>
      ))}
    </>
  )
}

/**
 * 펼치고 접는 나무 목록(파일, 폴더, 목차). 탭 자리는 하나, 위아래 화살표로 오가고 글 끝 쪽 화살표로 펼치고
 * 글 시작 쪽 화살표로 접거나 부모로 간다(RTL에서는 좌우가 바뀐다). Home, End, `*`, 첫 글자로 찾기, 고르기(`mode`)는
 * UI SDK의 Tree. `aria-label`로 이름을 준다. 항목은 `TreeItem` 안에 `TreeItemLabel`과, 가지면 `TreeGroup`을 둔다.
 */
export function Tree<Mode extends TreeMode = 'single'>(props: TreeProps<Mode>): ReactElement {
  const { items, paths, children } = props
  const data = children === undefined ? (items ?? (paths ? treeFromPaths(paths) : undefined)) : undefined
  return (
    <>
      <Tokens />
      <Style name="tree" css={CSS} />
      <Root<Mode> {...props} data-tobi="tree">
        {children ?? (data && <Items items={data} />)}
      </Root>
    </>
  )
}

/** 항목의 글: 항목의 이름이고, 화면에서는 한 줄이다. 앞에 펼침 꺾쇠가 붙는다. `render={<a href />}`면 링크가 된다. */
export function TreeItemLabel({ children, ...props }: ComponentProps<typeof Label>): ReactElement {
  return (
    <Label {...props}>
      {mapChildren(children, (node) => (
        <>
          {CHEVRON}
          {node}
        </>
      ))}
    </Label>
  )
}

export { TreeGroup, TreeItem }
