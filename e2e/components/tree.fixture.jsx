import { useState } from 'react'

import { Tree, TreeGroup, TreeItem, TreeItemLabel } from '../../src/react/tree.tsx'

export function App() {
  const [value, setValue] = useState(null)
  return (
    <>
      <Tree id="files" aria-label="Files" defaultExpanded={['src']} onValueChange={(next) => setValue(next)} style={{ width: 320 }}>
        <TreeItem value="src">
          <TreeItemLabel>src</TreeItemLabel>
          <TreeGroup>
            <TreeItem value="components">
              <TreeItemLabel>components</TreeItemLabel>
              <TreeGroup>
                <TreeItem value="button">
                  <TreeItemLabel>button.tsx</TreeItemLabel>
                </TreeItem>
              </TreeGroup>
            </TreeItem>
            <TreeItem value="index">
              <TreeItemLabel>index.ts</TreeItemLabel>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem value="docs">
          <TreeItemLabel>docs</TreeItemLabel>
          <TreeGroup>
            <TreeItem value="guide">
              <TreeItemLabel>guide.md</TreeItemLabel>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem value="readme">
          <TreeItemLabel>README.md</TreeItemLabel>
        </TreeItem>
        <TreeItem value="package">
          <TreeItemLabel>package.json</TreeItemLabel>
        </TreeItem>
      </Tree>
      <output id="value">{String(value)}</output>
      <Tree
        id="data"
        aria-label="Chapters"
        defaultExpanded={['one']}
        style={{ width: 320 }}
        items={[
          { value: 'one', label: 'Getting started', children: [{ value: 'install', label: 'Install' }] },
          { value: 'two', label: 'Guides' },
        ]}
      />
    </>
  )
}
