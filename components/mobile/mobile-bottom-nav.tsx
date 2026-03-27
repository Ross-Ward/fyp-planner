"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  Home, 
  FolderOpen, 
  MessageCircle, 
  Calendar, 
  FileText,
  Users,
  BarChart3,
  Search
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

interface BottomNavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: number
}

interface MobileBottomNavProps {
  role?: 'student' | 'lecturer' | 'admin'
  className?: string
}

const studentNavItems: BottomNavItem[] = [
  {
    title: "Home",
    href: "/dashboard",
    icon: Home,
  },
  {
    title: "Project",
    href: "/dashboard/timeline",
    icon: FolderOpen,
  },
  {
    title: "Messages",
    href: "/dashboard/messages",
    icon: MessageCircle,
    badge: 3,
  },
  {
    title: "Calendar",
    href: "/dashboard/calendar",
    icon: Calendar,
  },
  {
    title: "Research",
    href: "/dashboard/research",
    icon: Search,
  },
]

const lecturerNavItems: BottomNavItem[] = [
  {
    title: "Home",
    href: "/dashboard",
    icon: Home,
  },
  {
    title: "Students",
    href: "/dashboard/students",
    icon: Users,
  },
  {
    title: "Messages",
    href: "/dashboard/messages",
    icon: MessageCircle,
    badge: 5,
  },
  {
    title: "Calendar",
    href: "/dashboard/calendar",
    icon: Calendar,
  },
  {
    title: "Analytics",
    href: "/dashboard/analytics",
    icon: BarChart3,
  },
]

export function MobileBottomNav({ role = 'student', className }: MobileBottomNavProps) {
  const pathname = usePathname()
  const navItems = role === 'lecturer' ? lecturerNavItems : studentNavItems

  return (
    <nav className={cn(
      "fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-t",
      "md:hidden", // Only show on mobile
      className
    )}>
      <div className="flex items-center justify-around px-2 py-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || 
            (item.href !== '/dashboard' && pathname.startsWith(item.href))
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center min-w-0 flex-1 px-1 py-2 text-xs font-medium transition-colors",
                "hover:text-primary focus:text-primary focus:outline-none",
                "active:scale-95 transition-transform",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
            >
              <div className="relative mb-1">
                <item.icon className={cn(
                  "h-5 w-5 transition-all",
                  isActive && "scale-110"
                )} />
                {item.badge && (
                  <Badge 
                    variant="destructive" 
                    className="absolute -top-2 -right-2 h-4 w-4 rounded-full p-0 text-xs flex items-center justify-center"
                  >
                    {item.badge > 9 ? '9+' : item.badge}
                  </Badge>
                )}
              </div>
              <span className={cn(
                "truncate max-w-full transition-all",
                isActive && "font-semibold"
              )}>
                {item.title}
              </span>
            </Link>
          )
        })}
      </div>
      
      {/* Safe area for devices with home indicator */}
      <div className="h-safe-area-inset-bottom" />
    </nav>
  )
}