import { SplitView, SplitViewHandle, SplitViewPanel } from 'tobiglass/react/split-view'

const pane = { display: 'grid', placeItems: 'center', height: '100%', padding: 16, boxSizing: 'border-box' }

export default function Demo() {
  return (
    <SplitView style={{ width: 'min(520px, 86vw)', height: 260 }}>
      <SplitViewPanel defaultSize={32} minSize={20} maxSize={60}>
        <div style={pane}>Folders</div>
      </SplitViewPanel>
      <SplitViewHandle label="Resize folders" />
      <SplitViewPanel minSize={30}>
        <SplitView orientation="vertical" style={{ height: '100%', border: 0, borderRadius: 0 }}>
          <SplitViewPanel defaultSize={60} minSize={25}>
            <div style={pane}>Message</div>
          </SplitViewPanel>
          <SplitViewHandle label="Resize preview" />
          <SplitViewPanel minSize={20}>
            <div style={pane}>Preview</div>
          </SplitViewPanel>
        </SplitView>
      </SplitViewPanel>
    </SplitView>
  )
}
