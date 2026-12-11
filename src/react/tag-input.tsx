import { useEffect, useRef, useState, type ComponentProps, type FocusEvent, type ReactElement } from 'react'

import { WELL_CSS } from '../dom/skins/well'
import { keyOf, lightCss, Style, useMergedRef } from './parts'
import { createTokenInputController, type Token, TokenInput, TokenInputEditor, TokenInputToken, TokenInputTokenRemove, type TokenInputValue } from './sdk/tag-input'
import { Tokens } from './tokens'

const G = '[data-tobi=tag-input]'
// 템플릿 84(주제 넣기): 오목한 칸 안에 강조색 알약들, 알약마다 ×. 글자는 칸 끝에서 이어 친다
const CSS = `${lightCss(WELL_CSS, 'tag-input')}${G}{min-height:52px;padding:7px 10px;line-height:36px;cursor:text;white-space:pre-wrap;overflow-wrap:anywhere}${G}[data-empty]::before{content:attr(aria-placeholder);color:var(--tobi-soft);pointer-events:none}${G} [data-slot=token-input-host]{display:inline-flex;align-items:center;height:30px;margin:3px 2px;padding:0 4px 0 12px;border-radius:999px;vertical-align:middle;line-height:1;font-size:14px;font-weight:600;color:var(--tobi-ink);background:color-mix(in srgb,var(--tobi-accent) 16%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tobi-accent) 30%,transparent);cursor:default;transition:scale .32s cubic-bezier(.2,1.5,.4,1),opacity .18s,box-shadow .15s}@starting-style{${G} [data-slot=token-input-host]{scale:.4;opacity:0}}${G} [data-slot=token-input-host]:not(:has([data-slot=token-input-token-remove])){padding-inline-end:12px}${G} [data-slot=token-input-host][data-selected]{box-shadow:inset 0 0 0 2px var(--tobi-accent)}${G} [data-slot=token-input-token]{display:inline-flex;align-items:center;gap:2px}${G} [data-slot=token-input-token-remove]{display:grid;place-items:center;width:24px;height:24px;border-radius:999px;cursor:pointer}${G} [data-slot=token-input-token-remove]:hover{background:color-mix(in srgb,var(--tobi-ink) 12%,transparent)}${G} [data-slot=token-input-token-remove] svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round}@media (prefers-reduced-motion:reduce){${G} [data-slot=token-input-host]{transition:opacity .18s;scale:none}}@media (forced-colors:active){${G} [data-slot=token-input-host]{border:1px solid CanvasText}}`

const tokens = (tags: readonly string[]): Token[] => tags.map((tag) => ({ type: 'tag', value: tag, label: tag }))
const tagsOf = (value: TokenInputValue): string[] => value.flatMap((part) => (typeof part === 'string' ? [] : [part.value]))
const textOf = (value: TokenInputValue): string => value.filter((part): part is string => typeof part === 'string').join('')

const renderToken = (token: Token): ReactElement => (
  <TokenInputToken>
    {token.label}
    <TokenInputTokenRemove>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </TokenInputTokenRemove>
  </TokenInputToken>
)

export type TagInputProps = Omit<ComponentProps<typeof TokenInputEditor>, 'defaultValue' | 'onChange'> & {
  /** 태그들. 넘기면 제어 모드: `onValueChange`에서 새 값을 돌려준다. */
  value?: readonly string[]
  /** 처음 태그들 (비제어). */
  defaultValue?: readonly string[]
  /** 태그가 더해지거나 빠질 때. */
  onValueChange?: (tags: string[]) => void
  /** 폼에 태그마다 이 이름의 값 하나씩 보낸다 (`FormData.getAll(name)`). */
  name?: string
  /** 태그 개수의 상한. 넘치는 글자는 칸에 남는다. */
  max?: number
  disabled?: boolean
  readOnly?: boolean
  /** 태그가 하나도 없으면 폼 제출을 막는다. */
  required?: boolean
}

/**
 * 태그 칸. Enter나 쉼표로 친 글자가 태그가 되고, Backspace나 ×로 뺀다. 같은 태그는 한 번만.
 * 동작(편집, 태그 단위 커서·지우기, 되돌리기, 화면 읽기 안내, `Field`와의 이음)은 UI SDK의 TokenInput.
 * 태그가 없을 때 Enter는 감싼 폼을 제출한다.
 */
export function TagInput({ value, defaultValue = [], onValueChange, name, max = Infinity, disabled, readOnly, required, onBlur, ref, ...props }: TagInputProps): ReactElement {
  const [control] = useState(createTokenInputController)
  const [own, setOwn] = useState<readonly string[]>(defaultValue)
  const tags = value ?? own
  const latest = useRef({ tags, max, value, onValueChange })
  latest.current = { tags, max, value, onValueChange }
  const editor = useRef<HTMLDivElement | null>(null)
  const merged = useMergedRef(ref, editor)

  // 칸에 친 글자를 태그로 바꾼다. 태그가 바뀌면 아래 onValueChange가 알린다
  const commit = (): boolean => {
    const current = control.getValue()
    const next = tagsOf(current)
    const text = textOf(current)
    let left = ''
    for (const part of text.split(',')) {
      const tag = part.trim()
      if (!tag || next.includes(tag)) continue
      if (next.length < latest.current.max) next.push(tag)
      else left += (left ? ', ' : '') + tag
    }
    if (!text.trim()) return false
    control.setValue([...tokens(next), ...(left ? [left] : [])])
    return true
  }

  const change = (next: TokenInputValue): void => {
    if (textOf(next).includes(',')) {
      queueMicrotask(commit)
      return
    }
    const now = tagsOf(next)
    if (keyOf(now) === keyOf(latest.current.tags)) return
    if (latest.current.value === undefined) setOwn(now)
    latest.current.onValueChange?.(now)
  }

  // 제어 모드에서 바깥 값이 바뀌면 칸을 맞춘다 (친 글자는 남긴다)
  useEffect(() => {
    const current = control.getValue()
    if (keyOf(tagsOf(current)) !== keyOf(tags)) control.setValue([...tokens(tags), ...(textOf(current) ? [textOf(current)] : [])])
  }, [control, keyOf(tags)])

  return (
    <>
      <Tokens />
      <Style name="tag-input" css={CSS} />
      <TokenInput
        controller={control}
        defaultValue={tokens(tags)}
        onValueChange={change}
        onSubmit={() => {
          if (!commit()) editor.current?.closest('form')?.requestSubmit()
        }}
        tokenDeletion="whole"
        renderToken={renderToken}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
      >
        <TokenInputEditor
          {...props}
          data-tobi="tag-input"
          ref={merged}
          onBlur={(event: FocusEvent<HTMLDivElement>) => {
            commit()
            onBlur?.(event)
          }}
        />
      </TokenInput>
      {name && tags.map((tag) => <input key={tag} type="hidden" name={name} value={tag} disabled={disabled} />)}
    </>
  )
}
