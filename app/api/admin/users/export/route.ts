import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { filters, userIds } = await request.json()

    let where: any = {}

    // If specific users are selected, export only those
    if (userIds && userIds.length > 0) {
      where.id = { in: userIds }
    } else if (filters) {
      // Apply filters for export
      if (filters.search) {
        where.OR = [
          { firstName: { contains: filters.search, mode: 'insensitive' } },
          { lastName: { contains: filters.search, mode: 'insensitive' } },
          { email: { contains: filters.search, mode: 'insensitive' } }
        ]
      }

      if (filters.role !== 'all') {
        where.role = filters.role
      }

      if (filters.status !== 'all') {
        switch (filters.status) {
          case 'active':
            where.emailVerified = { not: null }
            break
          case 'pending':
            where.emailVerified = null
            break
        }
      }

      if (filters.dateRange !== 'all') {
        const now = new Date()
        let startDate: Date

        switch (filters.dateRange) {
          case 'today':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
            break
          case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
            break
          case 'month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1)
            break
          case 'quarter':
            const quarterStart = Math.floor(now.getMonth() / 3) * 3
            startDate = new Date(now.getFullYear(), quarterStart, 1)
            break
          default:
            startDate = new Date(0)
        }

        where.createdAt = { gte: startDate }
      }
    }

    // Fetch users for export
    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Generate CSV content
    const headers = [
      'ID',
      'First Name',
      'Last Name',
      'Email',
      'Role',
      'Status',
      'Email Verified',
      'Created At'
    ]

    const csvRows = [
      headers.join(','),
      ...users.map(user => [
        user.id,
        `"${user.firstName}"`,
        `"${user.lastName}"`,
        `"${user.email}"`,
        user.role,
        user.emailVerified ? 'Active' : 'Pending',
        user.emailVerified ? user.emailVerified.toISOString() : 'Not Verified',
        user.createdAt.toISOString()
      ].join(','))
    ]

    const csvContent = csvRows.join('\n')

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="users-export-${new Date().toISOString().split('T')[0]}.csv"`
      }
    })
  } catch (error) {
    console.error('Failed to export users:', error)
    return NextResponse.json(
      { error: 'Failed to export users' },
      { status: 500 }
    )
  }
}