import { EmptyState, EmptyStateActions, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from 'tobiglass/react/empty-state'

export default function Demo() {
  return (
    <EmptyState style={{ width: 'min(420px, 100%)' }}>
      <EmptyStateIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 7l9 6 9-6M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />
        </svg>
      </EmptyStateIcon>
      <EmptyStateTitle>No messages</EmptyStateTitle>
      <EmptyStateDescription>New mail shows up here. Nothing has arrived yet.</EmptyStateDescription>
      <EmptyStateActions>
        <button type="button" className="btn primary">Compose</button>
      </EmptyStateActions>
    </EmptyState>
  )
}
