import { createContext, useContext, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { DIALOG_AWAY, DIALOG_BOX, DIALOG_MOVE, DIALOG_SCRIM } from '../dom/skins/dialog'
import { popupItems } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  type CommandProps,
  CommandList,
  CommandSeparator as CommandPaletteSeparator,
  CommandShortcut,
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogContent as Content,
  type DialogController,
  type DialogProps,
  DialogShortcut,
  DialogTitle,
  DialogTrigger as Trigger,
} from './sdk/command-palette'
import { mapChildren, Tokens } from './tokens'

const D = '[data-slot=dialog-content][data-tobi=command-palette]'
const B = '[data-tobi=command-palette-backdrop]'
const T = '[data-tobi=command-palette-trigger]'
const I = `${D} [data-slot=command-input]`
const ITEM = `${D} [data-slot=command-item]`
const ICON = 'width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round'
// 화면 위쪽에 뜨는 유리 패널: 맨 위에 돋보기 달린 우물 검색칸, 아래에 묶음 이름과 메뉴 같은 줄들
// 거르기는 줄에 hidden을 단다: 줄 모양(display:flex)이 그것을 덮지 않게 다시 숨긴다
// 닫힌 모습은 셀렉트 같은 유리 알약에 돋보기와 단축키 키캡
const CSS = `${T}{appearance:none;border:0;font:inherit;display:inline-flex;align-items:center;gap:10px;min-width:240px;min-height:46px;padding-block:0;padding-inline:16px 10px;border-radius:999px;font-size:15px;font-weight:500;color:var(--tobi-ink);cursor:pointer;--glass-tint:var(--tobi-tint);--glass-bevel:10;--glass-depth:18;--glass-blur:4;--glass-shadow:inset 0 0 0 1px var(--tobi-line)}${T}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${T}>svg,[data-tobi=command-palette-search]>svg{${ICON};color:var(--tobi-soft)}${T} [data-slot=dialog-shortcut]{margin-inline-start:auto;padding:4px 7px;border-radius:7px;border:1px solid var(--tobi-edge);font:600 12px/1 ui-monospace,SFMono-Regular,Menlo,monospace}${B}{position:fixed;inset:0;z-index:50;background:${DIALOG_SCRIM};transition:opacity .22s ease-out}${B}:is([data-starting-style],[data-ending-style]){opacity:0}${D}{${DIALOG_BOX};position:fixed;inset:12vh 0 auto;z-index:50;height:fit-content;max-height:76vh;margin:0 auto;padding:10px;border-radius:24px;width:min(var(--command-palette-width,560px),calc(100vw - 32px));display:flex;flex-direction:column;outline:none;color:var(--tobi-ink);--glass-tint:var(--dialog-tint,var(--tobi-panel));transition:${DIALOG_MOVE}}${D}:is([data-starting-style],[data-ending-style]){${DIALOG_AWAY}}[data-tobi=command-palette-title]{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}${D} [data-slot=command]{display:flex;flex-direction:column;gap:6px;min-height:0}[data-tobi=command-palette-search]{position:relative;display:flex;align-items:center}[data-tobi=command-palette-search]>svg{position:absolute;inset-inline-start:14px;pointer-events:none}${I}{box-sizing:border-box;width:100%;min-height:48px;margin:0;padding-block:0;padding-inline:44px 14px;font:inherit;font-size:16px;color:var(--tobi-ink);border:1px solid var(--tobi-edge);border-radius:14px;background:var(--tobi-well);outline:none;transition:border-color var(--tobi-dur-1,.15s),box-shadow var(--tobi-dur-1,.15s)}${I}::placeholder{color:var(--tobi-soft);opacity:1}${I}:focus{border-color:var(--tobi-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--tobi-accent) 30%,transparent)}${D} [data-slot=command-list]{overflow:auto;overscroll-behavior:contain;max-height:min(360px,56vh);scroll-padding-block:6px}${popupItems(ITEM)}:is(${ITEM}){min-height:44px;cursor:default}${D} [hidden]{display:none!important}${ITEM}[data-pending]{opacity:.6}${D} [data-slot=command-group-label]{padding:10px 12px 4px;font-size:12px;font-weight:600;color:var(--tobi-soft)}${D} [data-slot=command-separator]{height:1px;margin:6px 8px;background:color-mix(in srgb,var(--tobi-ink) 14%,transparent)}${D} [data-slot=command-shortcut]{margin-inline-start:auto;font:500 12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--tobi-soft)}${D} [data-slot=command-empty]:not(:empty){padding:28px 12px;text-align:center;color:var(--tobi-soft)}@media (prefers-reduced-motion:reduce){${B},${D}{transition:opacity .15s}${D}:is([data-starting-style],[data-ending-style]){scale:1;translate:0 0}${I},:is(${ITEM}){transition:none}}@media (prefers-reduced-transparency:reduce){${I}{background:Canvas}}@media (forced-colors:active){${D},${T}{border:1px solid CanvasText}${I}{border-color:CanvasText}${I}:focus{outline:2px solid Highlight}${D} [data-slot=command-separator]{background:CanvasText}}`

const SEARCH = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
)

// 명령을 고르면 팔레트를 닫는다: 뿌리의 다이얼로그 컨트롤러를 내용에 건넨다
const Close = createContext<DialogController<any, any> | null>(null)

/**
 * 명령 팔레트의 뿌리. 열림 상태(`open`, `defaultOpen`, `onOpenChange`)와 `controller`는 UI SDK Dialog 그대로 받는다.
 * 컨트롤러를 주지 않으면 하나 만들어, 명령이 돌면 팔레트를 닫는 데 쓴다.
 */
export function CommandPalette({ controller, ...props }: DialogProps): ReactElement {
  const [own] = useState(() => createDialogController())
  const used = controller ?? own
  return (
    <Close.Provider value={used}>
      <Dialog {...props} controller={used} />
    </Close.Provider>
  )
}

export type CommandPaletteTriggerProps = ComponentProps<typeof Trigger> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 젤 같은 누름. 기본 켜짐, `false`면 끈다. */
  press?: boolean | Partial<PressOptions>
}

/** 팔레트를 여는 유리 알약. 앞에 돋보기, 끝에 단축키 키캡. `shortcut`(기본 `"mod+k"`)은 페이지 어디서나 팔레트를 연다. */
export function CommandPaletteTrigger({ glass, press = true, shortcut = 'mod+k', ref, children, ...props }: CommandPaletteTriggerProps): ReactElement {
  const merged = useMergedRef(ref, useGlass<HTMLButtonElement>(glass, press))
  return (
    <>
      <Tokens />
      <Style name="command-palette" css={CSS} />
      <Trigger {...props} shortcut={shortcut} data-tobi="command-palette-trigger" ref={merged}>
        {mapChildren(children, (node) => (
          <>
            {SEARCH}
            {node}
            <DialogShortcut />
          </>
        ))}
      </Trigger>
    </>
  )
}

export type CommandPaletteContentProps = Omit<ComponentProps<typeof Content>, 'children'> &
  Pick<CommandProps, 'onAction' | 'filter' | 'query' | 'defaultQuery' | 'onQueryChange' | 'value' | 'defaultValue' | 'onValueChange' | 'loop'> & {
    /** 팔레트의 이름. 화면에는 안 보이고 다이얼로그를 이름 짓는다. */
    label: string
    /** 검색칸의 이름. 기본 `"Search commands"`. */
    searchLabel?: string
    /** 검색칸의 자리 글. */
    placeholder?: string
    /** 맞는 명령이 없을 때의 글. 나타날 때 읽어 준다. 기본 `"No results."`. */
    empty?: ReactNode
    /** 패널 유리 옵션. */
    glass?: Partial<GlassOptions>
    /** 명령들: `CommandPaletteGroup`, `CommandPaletteItem`, `CommandPaletteSeparator`. */
    children?: ReactNode
  }

/**
 * 모달 유리 패널 안의 검색칸과 명령 목록. 동작은 UI SDK: 초점 가두기, Esc, 뒤 페이지 잠금은 Dialog,
 * 거르기, 화살표(검색칸에 초점을 둔 채), Enter, 빈 결과 알림, Esc로 검색어 지우기는 Command.
 * 명령이 돌면(`onAction`) 팔레트가 닫히고 초점은 여는 버튼으로 돌아간다.
 */
export function CommandPaletteContent({
  label,
  searchLabel = 'Search commands',
  placeholder,
  empty = 'No results.',
  onAction,
  filter,
  query,
  defaultQuery,
  onQueryChange,
  value,
  defaultValue,
  onValueChange,
  loop,
  glass,
  ref,
  children,
  ...props
}: CommandPaletteContentProps): ReactElement {
  const close = useContext(Close)
  const merged = useMergedRef(ref, useGlass<HTMLDivElement>(glass))
  const run: CommandProps['onAction'] = (picked, details) => {
    const result = onAction?.(picked, details)
    close?.close()
    return result
  }
  const options = { filter, query, defaultQuery, onQueryChange, value, defaultValue, onValueChange, loop }
  return (
    <>
      <Tokens />
      <Style name="command-palette" css={CSS} />
      <DialogBackdrop data-tobi="command-palette-backdrop" />
      <Content {...props} data-tobi="command-palette" ref={merged}>
        <DialogTitle data-tobi="command-palette-title">{label}</DialogTitle>
        <Command {...options} onAction={run}>
          <div data-tobi="command-palette-search">
            {SEARCH}
            <CommandInput aria-label={searchLabel} placeholder={placeholder} />
          </div>
          <CommandList>{children}</CommandList>
          <CommandEmpty>{empty}</CommandEmpty>
        </Command>
      </Content>
    </>
  )
}

export type CommandPaletteGroupProps = ComponentProps<typeof CommandGroup> & {
  /** 묶음의 이름. 보이고, 묶음을 이름 짓는다. */
  heading: string
}

/** 명령 묶음. 맞는 명령이 하나도 없으면 숨는다. */
export const CommandPaletteGroup = ({ heading, children, ...props }: CommandPaletteGroupProps): ReactElement => (
  <CommandGroup {...props}>
    {mapChildren(children, (node) => (
      <>
        <CommandGroupLabel>{heading}</CommandGroupLabel>
        {node}
      </>
    ))}
  </CommandGroup>
)

/** 명령 하나. 누르거나 강조된 채 Enter면 돈다. `shortcut`이 있으면 팔레트가 열린 동안 그 키로도 돌고, 끝에 키를 보여 준다. */
export const CommandPaletteItem = ({ children, shortcut, ...props }: ComponentProps<typeof CommandItem>): ReactElement => (
  <CommandItem {...props} shortcut={shortcut}>
    {mapChildren(children, (node) => (
      <>
        {node}
        {shortcut ? <CommandShortcut /> : null}
      </>
    ))}
  </CommandItem>
)

export { CommandPaletteSeparator }
