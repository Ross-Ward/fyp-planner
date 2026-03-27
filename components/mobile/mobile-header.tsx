"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, Search, ArrowLeft, MoreVertical } from "lucide-react"
import { useSession } from "next-auth/react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { MobileNavigation } from "./mobile-navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface MobileHeaderProps {
  title?: string
  showBack?: boolean
  onBack?: () => void
  actions?: React.ReactNode
  className?: string
  role?: 'student' | 'lecturer' | 'admin'
}

export function MobileHeader({ 
  title, 
  showBack = false, 
  onBack, 
  actions,
  className,
  role = 'student'
}: MobileHeaderProps) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [notifications] = React.useState(3) // Mock notification count

  // Auto-generate title from pathname if not provided
  const displayTitle = title || getPageTitle(pathname)

  const handleBack = () => {
    if (onBack) {
      onBack()
    } else {
      window.history.back()
    }
  }

  return (
    <header className={cn(
      "sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60",
      "md:hidden", // Only show on mobile
      className
    )}>
      <div className="flex h-14 items-center px-4">
        {/* Left Section */}
        <div className="flex items-center space-x-2">
          {showBack ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBack}
              className="h-8 w-8"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Go back</span>
            </Button>
          ) : (
            <MobileNavigation role={role} />
          )}
          
          {!showBack && (
            <Link href="/dashboard" className="flex items-center space-x-2">
              <div className="h-7 w-7 rounded-md bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-xs">FYP</span>
              </div>
            </Link>
          )}
        </div>

        {/* Center Section - Title */}
        <div className="flex-1 px-4">
          <h1 className="text-sm font-semibold truncate text-center">
            {displayTitle}
          </h1>
        </div>

        {/* Right Section */}
        <div className="flex items-center space-x-1">
          {/* Search Button */}
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Search className="h-4 w-4" />
            <span className="sr-only">Search</span>
          </Button>

          {/* Notifications */}
          <Button variant="ghost" size="icon" className="h-8 w-8 relative">
            <Bell className="h-4 w-4" />
            {notifications > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-4 w-4 rounded-full p-0 text-xs flex items-center justify-center"
              >
                {notifications > 9 ? '9+' : notifications}
              </Badge>
            )}
            <span className="sr-only">Notifications</span>
          </Button>

          {/* User Avatar / More Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 rounded-full p-0">
                <Avatar className="h-7 w-7">
                  <AvatarImage src={session?.user?.image || ""} />
                  <AvatarFallback className="text-xs">
                    {session?.user?.name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem asChild>
                <Link href="/profile">Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/help">Help & Support</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Custom Actions */}
          {actions}
        </div>
      </div>
    </header>
  )
}

function getPageTitle(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean)
  const lastSegment = segments[segments.length - 1]
  
  const titleMap: Record<string, string> = {
    'dashboard': 'Dashboard',
    'timeline': 'Project Timeline',
    'submissions': 'Submissions',
    'messages': 'Messages',
    'calendar': 'Calendar',
    'research': 'Research',
    'students': 'My Students',
    'feedback': 'Feedback',
    'analytics': 'Analytics',
    'settings': 'Settings',
    'profile': 'Profile',
  }

  return titleMap[lastSegment] || 'FYP Planner'
}