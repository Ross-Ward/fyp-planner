"use client"

import { useState, useEffect } from "react"
import { AdminLayout } from "@/components/layouts/admin-layout"
import { UserManagementTable } from "@/components/admin/user-management-table"
import { UserFilters } from "@/components/admin/user-filters"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { UserPlus, Download, Upload } from "lucide-react"
import Link from "next/link"

interface User {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
  emailVerified: string | null
  createdAt: string
  lastLogin?: string
}

interface UserFilters {
  search: string
  role: string
  status: string
  dateRange: string
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<UserFilters>({
    search: '',
    role: 'all',
    status: 'all',
    dateRange: 'all'
  })
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])

  useEffect(() => {
    fetchUsers()
  }, [filters])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const queryParams = new URLSearchParams()
      
      if (filters.search) queryParams.set('search', filters.search)
      if (filters.role !== 'all') queryParams.set('role', filters.role)
      if (filters.status !== 'all') queryParams.set('status', filters.status)
      if (filters.dateRange !== 'all') queryParams.set('dateRange', filters.dateRange)

      const response = await fetch(`/api/admin/users?${queryParams}`)
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users)
      }
    } catch (error) {
      console.error('Failed to fetch users:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleBulkAction = async (action: string) => {
    if (selectedUsers.length === 0) return

    try {
      const response = await fetch('/api/admin/users/bulk-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, userIds: selectedUsers })
      })

      if (response.ok) {
        await fetchUsers()
        setSelectedUsers([])
      }
    } catch (error) {
      console.error('Bulk action failed:', error)
    }
  }

  const handleExport = async () => {
    try {
      const response = await fetch('/api/admin/users/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters, userIds: selectedUsers })
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'users-export.csv'
        a.click()
        window.URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Export failed:', error)
    }
  }

  return (
    <AdminLayout
      breadcrumbs={[
        { label: "User Management" }
      ]}
    >
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
            <p className="text-muted-foreground">
              Manage user accounts, roles, and permissions
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button asChild>
              <Link href="/admin/users/new">
                <UserPlus className="h-4 w-4 mr-2" />
                Add User
              </Link>
            </Button>
          </div>
        </div>

        {/* Filters */}
        <UserFilters 
          filters={filters} 
          onFiltersChange={setFilters}
          selectedCount={selectedUsers.length}
          onBulkAction={handleBulkAction}
        />

        {/* User Table */}
        <UserManagementTable
          users={users}
          loading={loading}
          selectedUsers={selectedUsers}
          onSelectionChange={setSelectedUsers}
          onRefresh={fetchUsers}
        />
      </div>
    </AdminLayout>
  )
}