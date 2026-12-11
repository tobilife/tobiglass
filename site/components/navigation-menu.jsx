import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from 'tobiglass/react/navigation-menu'

export default function Demo() {
  return (
    <NavigationMenu label="Main">
      <NavigationMenuList>
        <NavigationMenuItem value="products">
          <NavigationMenuTrigger>Products</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul>
              <li>
                <NavigationMenuLink href="#glass">
                  Glass
                  <small>Refraction for any element</small>
                </NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#components">
                  Components
                  <small>React controls with glass and UI SDK behaviour</small>
                </NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#templates">
                  Templates
                  <small>Copy-ready pages</small>
                </NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="docs">
          <NavigationMenuTrigger>Docs</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul>
              <li>
                <NavigationMenuLink href="#start">Getting started</NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#api">API reference</NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="pricing">
          <NavigationMenuLink href="#pricing" current>
            Pricing
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}
