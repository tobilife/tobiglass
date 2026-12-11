import { Toolbar, ToolbarButton, ToolbarLink, ToolbarSeparator, ToolbarToggle } from 'tobiglass/react/toolbar'

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

export default function Demo() {
  return (
    <div className="row" style={{ alignItems: 'flex-start', gap: 24 }}>
      <Toolbar label="Text formatting">
        <ToolbarToggle aria-label="Bold">
          <Icon d="M7 5h6a3.5 3.5 0 0 1 0 7H7zm0 7h7a3.5 3.5 0 0 1 0 7H7z" />
        </ToolbarToggle>
        <ToolbarToggle aria-label="Italic" defaultPressed>
          <Icon d="M14 5h-4m4 14h-4m3-14-2 14" />
        </ToolbarToggle>
        <ToolbarToggle aria-label="Underline">
          <Icon d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14" />
        </ToolbarToggle>
        <ToolbarSeparator />
        <ToolbarButton>Undo</ToolbarButton>
        <ToolbarButton disabled>Redo</ToolbarButton>
        <ToolbarSeparator />
        <ToolbarLink href="#help">Help</ToolbarLink>
      </Toolbar>
      <Toolbar label="Drawing tools" orientation="vertical">
        <ToolbarButton aria-label="Pen">
          <Icon d="m4 20 4-1 11-11-3-3L5 16zM14 7l3 3" />
        </ToolbarButton>
        <ToolbarButton aria-label="Eraser">
          <Icon d="m7 20-3-3 10-10 6 6-7 7zm6 0h7" />
        </ToolbarButton>
        <ToolbarButton aria-label="Shapes">
          <Icon d="M4 4h7v7H4zm9 9a4 4 0 1 0 8 0 4 4 0 1 0-8 0" />
        </ToolbarButton>
      </Toolbar>
    </div>
  )
}
