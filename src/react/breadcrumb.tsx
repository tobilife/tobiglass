import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'

export type BreadcrumbProps = ComponentProps<'nav'> & { label?: string; glass?: boolean | Partial<GlassOptions> }

// 시험 먼저: 아직 구현 전
export const Breadcrumb = ({ children }: BreadcrumbProps): ReactElement => <div>{children}</div>
export const BreadcrumbItem = ({ children }: ComponentProps<'li'>): ReactElement => <div>{children}</div>
export const BreadcrumbLink = (props: ComponentProps<'a'>): ReactElement => <a {...props} />
export const BreadcrumbPage = (props: ComponentProps<'span'>): ReactElement => <span {...props} />
export const BreadcrumbEllipsis = (_: ComponentProps<'span'> & { label?: string }): ReactElement => <span>…</span>
