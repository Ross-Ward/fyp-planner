"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  FolderOpen,
  MessageSquare,
  Calendar,
  FileText,
  BookOpen,
  BarChart3,
  Settings,
  Users,
  Video,
  Shield,
  Brain,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { BaseLayout } from "./base-layout"
import { NavigationItem } from "@/components/ui/navigation"
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"

interface StudentLayoutProps {
  children: React.ReactNode
  breadcrumbs?: Array<{
    label: string
    href?: string
  }>
}

const studentNavigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "My Project",
    href: "/project",
    icon: FolderOpen,
  },
  {
    name: "Tasks",
    href: "/tasks",
    icon: FileText,
  },
  {
    name: "Submissions",
    href: "/submissions",
    icon: BookOpen,
  },
  {
    name: "Messages",
    href: "/messages",
    icon: MessageSquare,
  },
  {
    name: "Calendar",
    href: "/dashboard/calendar",
    icon: Calendar,
  },
  {
    name: "Video Calls",
    href: "/calls",
    icon: Video,
  },
  {
    name: "Research",
    href: "/dashboard/research",
    icon: BookOpen,
  },
  {
    name: "AI Assistant",
    href: "/dashboard/ai",
    icon: Brain,
  },
  {
    name: "Plagiarism Check",
    href: "/dashboard/plagiarism",
    icon: Shield,
  },
  {
    name: "Analytics",
    href: "/analytics",
    icon: BarChart3,
  },
  {
    name: "Peer Review",
    href: "/peer-review",
    icon: Users,
  },
]

const studentSecondaryNavigation = [
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
  },
]

function StudentSidebar() {
  const pathname = usePathname()

  return (
    <div className="flex flex-col h-full">
      {/* Primary Navigation */}
      <div className="flex-1">
        <nav className="space-y-1">
          {studentNavigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                )}
              >
                <item.icon
                  className={cn(
                    "mr-3 h-5 w-5 flex-shrink-0",
                    isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Secondary Navigation */}
      <div className="border-t pt-4">
        <nav className="space-y-1">
          {studentSecondaryNavigation.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                )}
              >
                <item.icon
                  className={cn(
                    "mr-3 h-5 w-5 flex-shrink-0",
                    isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}

export function StudentLayout({ children, breadcrumbs }: StudentLayoutProps) {
  return (
    <BaseLayout sidebar={<StudentSidebar />}>
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className="mb-6">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
              </BreadcrumbItem>
              {breadcrumbs.map((crumb, index) => (
                <React.Fragment key={index}>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    {crumb.href && index < breadcrumbs.length - 1 ? (
                      <BreadcrumbLink href={crumb.href}>
                        {crumb.label}
                      </BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                </React.Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      )}
      
      {children}
    </BaseLayout>
  )
}