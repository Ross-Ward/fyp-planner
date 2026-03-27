"use client"

import * as React from "react"
import { useSession } from "next-auth/react"

import { cn } from "@/lib/utils"
import { MobileHeader } from "./mobile-header"
import { MobileBottomNav } from "./mobile-bottom-nav"

interface MobileLayoutProps {
  children: React.ReactNode
  title?: string
  showBack?: boolean
  onBack?: () => void
  headerActions?: React.ReactNode
  showBottomNav?: boolean
  className?: string
}

export function MobileLayout({
  children,
  title,
  showBack = false,
  onBack,
  headerActions,
  showBottomNav = true,
  className
}: MobileLayoutProps) {
  const { data: session } = useSession()
  
  // Determine user role from session
  const role = session?.user?.role as 'student' | 'lecturer' | 'admin' || 'student'

  return (
    <div className={cn("min-h-screen bg-background md:hidden", className)}>
      {/* Mobile Header */}
      <MobileHeader
        title={title}
        showBack={showBack}
        onBack={onBack}
        actions={headerActions}
        role={role}
      />

      {/* Main Content */}
      <main className={cn(
        "flex-1",
        showBottomNav ? "pb-16" : "pb-4" // Add bottom padding for bottom nav
      )}>
        <div className="px-4 py-4">
          {children}
        </div>
      </main>

      {/* Bottom Navigation */}
      {showBottomNav && (
        <MobileBottomNav role={role} />
      )}
    </div>
  )
}

// Hook for mobile-specific functionality
export function useMobile() {
  const [isMobile, setIsMobile] = React.useState(false)

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  return isMobile
}

// Mobile-specific container component
interface MobileContainerProps {
  children: React.ReactNode
  className?: string
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

export function MobileContainer({ 
  children, 
  className, 
  padding = 'md' 
}: MobileContainerProps) {
  const paddingClasses = {
    none: '',
    sm: 'p-2',
    md: 'p-4',
    lg: 'p-6'
  }

  return (
    <div className={cn(
      "w-full max-w-sm mx-auto md:max-w-none",
      paddingClasses[padding],
      className
    )}>
      {children}
    </div>
  )
}

// Mobile card component optimized for touch
interface MobileCardProps {
  children: React.ReactNode
  className?: string
  onClick?: () => void
  pressable?: boolean
}

export function MobileCard({ 
  children, 
  className, 
  onClick, 
  pressable = false 
}: MobileCardProps) {
  return (
    <div
      className={cn(
        "bg-card text-card-foreground rounded-lg border shadow-sm",
        pressable && "active:scale-[0.98] transition-transform",
        onClick && "cursor-pointer hover:shadow-md transition-shadow",
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  )
}