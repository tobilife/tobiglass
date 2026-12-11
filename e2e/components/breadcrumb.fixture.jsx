import { Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage } from '../../src/react/breadcrumb.tsx'

export function App() {
  return (
    <Breadcrumb id="crumbs">
      <BreadcrumbItem>
        <BreadcrumbLink href="#home" id="home">
          Home
        </BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbEllipsis />
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbLink href="#men" id="men">
          Men
        </BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbPage id="here">Running shoes</BreadcrumbPage>
      </BreadcrumbItem>
    </Breadcrumb>
  )
}
