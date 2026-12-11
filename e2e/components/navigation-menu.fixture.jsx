import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from '../../src/react/navigation-menu.tsx'

export function App() {
  return (
    <>
      <button id="before">Before</button>
      <NavigationMenu id="site">
        <NavigationMenuList>
          <NavigationMenuItem value="products">
            <NavigationMenuTrigger className="n-products">Products</NavigationMenuTrigger>
            <NavigationMenuContent className="p-products">
              <ul>
                <li>
                  <NavigationMenuLink href="#glass" className="n-glass">
                    Glass
                    <small>Refraction for any element</small>
                  </NavigationMenuLink>
                </li>
                <li>
                  <NavigationMenuLink href="#icons" className="n-icons">
                    Icons
                  </NavigationMenuLink>
                </li>
                <li>
                  <NavigationMenuLink href="#templates" className="n-templates">
                    Templates
                  </NavigationMenuLink>
                </li>
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem value="docs">
            <NavigationMenuTrigger className="n-docs">Docs</NavigationMenuTrigger>
            <NavigationMenuContent className="p-docs">
              <ul>
                <li>
                  <NavigationMenuLink href="#start" className="n-start">
                    Getting started
                  </NavigationMenuLink>
                </li>
                <li>
                  <NavigationMenuLink href="#api" className="n-api">
                    API
                  </NavigationMenuLink>
                </li>
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem value="pricing">
            <NavigationMenuLink href="#pricing" current className="n-pricing">
              Pricing
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
      <button id="after">After</button>
    </>
  )
}
