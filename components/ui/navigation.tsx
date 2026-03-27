import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X, ChevronDown, ChevronRight } from "lucide-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

const navigationVariants = cva(
  "flex items-center space-x-4 lg:space-x-6",
  {
    variants: {
      orientation: {
        horizontal: "flex-row",
        vertical: "flex-col space-x-0 space-y-1",
      },
    },
    defaultVariants: {
      orientation: "horizontal",
    },
  }
)

interface NavigationProps extends React.HTMLAttributes<HTMLElement>,
  VariantProps<typeof navigationVariants> {}

const Navigation = React.forwardRef<HTMLElement, NavigationProps>(
  ({ className, orientation, ...props }, ref) => (
    <nav
      ref={ref}
      className={cn(navigationVariants({ orientation }), className)}
      {...props}
    />
  )
)
Navigation.displayName = "Navigation"

interface NavigationItemProps {
  href: string
  children: React.ReactNode
  active?: boolean
  disabled?: boolean
  className?: string
}

const NavigationItem = React.forwardRef<
  HTMLAnchorElement,
  NavigationItemProps
>(({ className, href, children, active, disabled, ...props }, ref) => {
  const pathname = usePathname()
  const isActive = active ?? pathname === href

  return (
    <Link
      ref={ref}
      href={disabled ? "#" : href}
      className={cn(
        "text-sm font-medium transition-colors hover:text-primary",
        isActive
          ? "text-foreground"
          : "text-muted-foreground",
        disabled && "pointer-events-none opacity-50",
        className
      )}
      aria-current={isActive ? "page" : undefined}
      {...props}
    >
      {children}
    </Link>
  )
})
NavigationItem.displayName = "NavigationItem"

interface MobileNavigationProps {
  children: React.ReactNode
  trigger?: React.ReactNode
}

const MobileNavigation = ({ children, trigger }: MobileNavigationProps) => {
  const [open, setOpen] = React.useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle navigation menu</span>
          </Button>
        )}
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] sm:w-[400px]">
        <nav className="flex flex-col space-y-4">
          {children}
        </nav>
      </SheetContent>
    </Sheet>
  )
}

interface NavigationMenuProps {
  children: React.ReactNode
  className?: string
}

const NavigationMenu = ({ children, className }: NavigationMenuProps) => {
  return (
    <div className={cn("flex items-center space-x-4", className)}>
      {children}
    </div>
  )
}

interface NavigationDropdownProps {
  trigger: React.ReactNode
  children: React.ReactNode
  className?: string
}

const NavigationDropdown = ({ trigger, children, className }: NavigationDropdownProps) => {
  const [isOpen, setIsOpen] = React.useState(false)

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className={className}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="flex items-center space-x-1">
          {trigger}
          {isOpen ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2 pl-4">
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}

export {
  Navigation,
  NavigationItem,
  MobileNavigation,
  NavigationMenu,
  NavigationDropdown,
}