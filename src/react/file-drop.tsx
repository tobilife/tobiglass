import { type ComponentProps, type ReactElement, type ReactNode, useId, useState } from 'react'

import { Style } from './parts'
import { type FileInputChange, FileInput, FileInputDropzone as Zone, FileInputItem as Item, FileInputItemRemove as Remove, FileInputList as List, FileInputTrigger as Trigger, type FileRejection, formatFileSize } from './sdk/file-drop'
import { Tokens } from './tokens'

const R = '[data-tobi=file-drop]'
const Z = '[data-tobi=file-drop-zone]'
const B = '[data-tobi=file-drop-button]'
const L = '[data-tobi=file-drop-list]'
const F = '[data-tobi=file-drop-item]'
const X = '[data-tobi=file-drop-remove]'
const E = '[data-tobi=file-drop-errors]'
// 끌어다 놓는 자리는 점선 우물, 파일을 올리면 실선과 강조색, 받지 않을 파일이면 위험색. 자리 자체는 조작 요소가 아니다:
// 키보드와 화면 낭독기는 그 안의 진짜 단추로 고른다. 목록의 줄마다 이름, 크기, ×(28px에 가상 테두리로 44pt)
const CSS = `${R}{display:grid;gap:10px;color:var(--tobi-ink)}${Z}{box-sizing:border-box;display:grid;justify-items:center;gap:8px;padding:24px 16px;border-radius:var(--field-radius,18px);border:2px dashed var(--tobi-edge);background:var(--tobi-well);text-align:center;transition:border-color var(--tobi-dur-1,.15s),background-color var(--tobi-dur-1,.15s),scale var(--tobi-dur-2,.3s) var(--tobi-ease-spring,cubic-bezier(.2,1.5,.4,1))}${Z}[data-dragging]{border-style:solid;border-color:var(--tobi-accent);background:color-mix(in srgb,var(--tobi-accent) 12%,var(--tobi-well));scale:1.02}${Z}[data-drag-reject]{border-color:var(--tobi-danger);background:color-mix(in srgb,var(--tobi-danger) 10%,var(--tobi-well))}${Z}[data-disabled]{opacity:.55}${Z}>svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;color:var(--tobi-soft)}[data-tobi=file-drop-prompt]{margin:0;font-weight:600}${B}{min-height:44px;padding:0 20px;border:0;border-radius:999px;background:var(--tobi-accent);color:var(--tobi-on-accent);font:inherit;font-weight:600;cursor:pointer}${B}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${B}:disabled{cursor:not-allowed}[data-tobi=file-drop-hint]{margin:0;font-size:14px;color:var(--tobi-soft)}${E}{margin:0;padding:0;list-style:none;display:grid;gap:4px;font-size:14px;color:var(--tobi-danger)}${L}{display:grid;gap:6px}${L}:empty{display:none}${F}{display:flex;align-items:center;gap:10px;min-height:48px;padding-inline:12px 8px;border-radius:12px;border:1px solid var(--tobi-edge);background:var(--tobi-well);outline:none}${F}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:1px}${F}>svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;color:var(--tobi-soft)}[data-tobi=file-drop-name]{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}[data-tobi=file-drop-size]{font-size:14px;color:var(--tobi-soft);font-variant-numeric:tabular-nums}${X}{position:relative;display:grid;place-items:center;width:28px;height:28px;margin:0;padding:0;border:0;border-radius:999px;background:none;color:inherit;cursor:pointer}${X}::before{content:"";position:absolute;inset:-8px}${X}:hover{background:color-mix(in srgb,var(--tobi-ink) 12%,transparent)}${X} svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round}@media (prefers-reduced-motion:reduce){${Z}{transition:none}${Z}[data-dragging]{scale:1}}@media (prefers-reduced-transparency:reduce){${Z},${F}{background:Canvas}}@media (forced-colors:active){${Z}{border-color:CanvasText}${Z}[data-dragging]{border-color:Highlight}${Z}[data-drag-reject]{border-style:double}${B}{border:1px solid ButtonText}${F}{border-color:CanvasText}${E}{color:CanvasText}}`

const UPLOAD = (
  <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 16V4M7 9l5-5 5 5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
  </svg>
)

const DOC = (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 3h8l4 4v14H6zM14 3v4h4" />
  </svg>
)

const CROSS = (
  <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

export type FileDropProps = Omit<ComponentProps<typeof FileInput>, 'children'> & {
  /** 자리 안의 안내. 기본 "Drop files here, or" (하나만 받으면 "Drop a file here, or"). */
  prompt?: ReactNode
  /** 고르기 단추의 글. 기본 "Choose files" 또는 "Choose a file". */
  button?: ReactNode
  /** 받는 종류와 크기 같은 도움말. 단추의 설명(aria-describedby)이 된다. */
  hint?: ReactNode
  /** 받지 않은 파일마다 보일 문장. 기본은 이유(종류, 크기, 개수)를 영어로. */
  rejectionMessage?: (rejection: FileRejection) => string
}

/**
 * 파일을 끌어다 놓거나 단추로 고르는 자리, 고른 파일의 목록(줄마다 ×), 받지 않은 파일의 이유.
 * 동작(진짜 `<input type=file>`과 폼 값, 끌기 상태, 종류와 크기 검사, 목록의 화살표와 Delete, 읽어 주기)은 UI SDK의 FileInput.
 */
export function FileDrop({ prompt, button, hint, rejectionMessage, onValueChange, onReject, announcement, ...props }: FileDropProps): ReactElement {
  const id = useId()
  const [rejected, setRejected] = useState<FileRejection[]>([])
  const many = !!(props.multiple || props.directory)
  // 첫 이유 하나로 한 문장. 크기는 파일 크기처럼 사람이 읽는 단위로
  const message =
    rejectionMessage ??
    (({ file, reasons }: FileRejection) => {
      const reason = reasons[0]
      if (reason === 'file-type') return `${file.name} isn't a type this takes.`
      if (reason === 'file-too-large') return `${file.name} is larger than ${formatFileSize(props.maxSize ?? 0)}.`
      if (reason === 'file-too-small') return `${file.name} is smaller than ${formatFileSize(props.minSize ?? 0)}.`
      if (reason === 'too-many-files') return `${file.name} wasn't added: ${many && props.maxFiles ? `${props.maxFiles} files at most` : 'only one file fits'}.`
      return `${file.name}: ${reason}.`
    })
  // 받은 것과 뺀 것은 이름으로, 받지 않은 것은 보이는 문장 그대로 읽어 준다
  const announce =
    announcement ??
    (({ added, removed, rejected: failed }: FileInputChange) =>
      [added.length > 1 ? `${added.length} files added.` : added.map((f) => `${f.name} added.`), removed.map((f) => `${f.name} removed.`), failed.map(message)].flat().join(' ') || null)
  const errorsId = `${id}-errors`
  const hintId = `${id}-hint`
  const describedBy = [hint ? hintId : '', rejected.length ? errorsId : ''].filter(Boolean).join(' ') || undefined
  return (
    <>
      <Tokens />
      <Style name="file-drop" css={CSS} />
      <FileInput
        {...props}
        data-tobi="file-drop"
        announcement={announce}
        onValueChange={(value, details) => {
          // 파일이 들고 날 때마다 지난 거절은 지운다: 이번 묶음의 거절은 onReject가 다시 채운다.
          // 아무것도 바뀌지 않은 알림(WebKit은 숨은 칸에 파일을 다시 넣을 때 change를 한 번 더 낸다)은 이유를 그대로 둔다
          if (details.added.length || details.removed.length || details.rejected.length) setRejected(details.rejected)
          onValueChange?.(value, details)
        }}
        onReject={(failed, details) => {
          setRejected(failed)
          onReject?.(failed, details)
        }}
      >
        <Zone data-tobi="file-drop-zone">
          {UPLOAD}
          <p data-tobi="file-drop-prompt">{prompt ?? (many ? 'Drop files here, or' : 'Drop a file here, or')}</p>
          <Trigger data-tobi="file-drop-button" aria-describedby={describedBy}>
            {button ?? (many ? 'Choose files' : 'Choose a file')}
          </Trigger>
          {hint ? (
            <p data-tobi="file-drop-hint" id={hintId}>
              {hint}
            </p>
          ) : null}
        </Zone>
        {rejected.length ? (
          <ul data-tobi="file-drop-errors" id={errorsId}>
            {rejected.map((r, i) => (
              <li key={`${i}-${r.file.name}`}>{message(r)}</li>
            ))}
          </ul>
        ) : null}
        <List data-tobi="file-drop-list">
          <Item data-tobi="file-drop-item">
            {({ file }) => (
              <>
                {DOC}
                <span data-tobi="file-drop-name">{file.name}</span>
                <span data-tobi="file-drop-size">{formatFileSize(file.size)}</span>
                <Remove data-tobi="file-drop-remove">{CROSS}</Remove>
              </>
            )}
          </Item>
        </List>
      </FileInput>
    </>
  )
}
