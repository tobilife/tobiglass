import { EmptyState, EmptyStateActions, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from '../../src/react/empty-state.tsx'

export function App() {
  return (
    <EmptyState id="empty" style={{ width: 360 }}>
      <EmptyStateIcon>
        <svg viewBox="0 0 24 24" width="32" height="32">
          <path d="M4 6h16v12H4z" fill="none" stroke="currentColor" />
        </svg>
      </EmptyStateIcon>
      <EmptyStateTitle level={2}>No messages</EmptyStateTitle>
      <EmptyStateDescription>New mail shows up here.</EmptyStateDescription>
      <EmptyStateActions>
        <button type="button" id="compose">
          Compose
        </button>
      </EmptyStateActions>
    </EmptyState>
  )
}
