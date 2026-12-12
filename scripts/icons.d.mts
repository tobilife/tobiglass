export interface CatalogIcon {
  name: string
  id: string
  tags: string[]
  body: string
  set: 'lucide' | 'tobiglass'
}
export const OWN_SVG_OPEN: string
export function exportName(name: string): string
export function ownNodes(name: string, text: string): [string, Record<string, string>][]
export function ownIcons(taken?: Set<string>): CatalogIcon[]
export function iconCatalog(): { version: string; icons: CatalogIcon[]; aliases: Record<string, string> }
