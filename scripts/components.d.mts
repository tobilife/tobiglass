// components.mjs의 타입: tsup.config.ts와 시험(TS)이 읽는다.
export type Group = 'actions' | 'selection' | 'inputs' | 'navigation' | 'overlays' | 'feedback' | 'display' | 'layout' | 'media' | 'desktop'
export interface Component {
  name: string
  group: Group
  title: string
  summary: string
  sdk: string | string[] | null
  exports: string[]
  useFor: string[]
  notFor: string[]
  props: [string, string, string][]
  experimental?: boolean
  budget?: number
  flat?: boolean
}
export declare const GROUPS: [Group, string][]
export declare const COMPONENTS: Component[]
export declare function sdkModules(c: Component): string[]
