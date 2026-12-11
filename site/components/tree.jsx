import { Tree, TreeGroup, TreeItem, TreeItemLabel } from 'tobiglass/react/tree'

export default function Demo() {
  return (
    <Tree aria-label="Files" defaultExpanded={['src', 'components']} defaultValue="button" style={{ width: 'min(320px, 100%)' }}>
      <TreeItem value="src">
        <TreeItemLabel>src</TreeItemLabel>
        <TreeGroup>
          <TreeItem value="components">
            <TreeItemLabel>components</TreeItemLabel>
            <TreeGroup>
              <TreeItem value="button">
                <TreeItemLabel>button.tsx</TreeItemLabel>
              </TreeItem>
              <TreeItem value="dialog">
                <TreeItemLabel>dialog.tsx</TreeItemLabel>
              </TreeItem>
            </TreeGroup>
          </TreeItem>
          <TreeItem value="index">
            <TreeItemLabel>index.ts</TreeItemLabel>
          </TreeItem>
        </TreeGroup>
      </TreeItem>
      <TreeItem value="readme">
        <TreeItemLabel>README.md</TreeItemLabel>
      </TreeItem>
    </Tree>
  )
}
