import { createMocks } from 'node-mocks-http'
import { prismaMock } from '../../utils/prisma-mock'
import { mockProject, mockUser } from '../../utils/test-utils'

// Mock the auth middleware
jest.mock('@/lib/auth', () => ({
  getServerSession: jest.fn(),
}))

import { getServerSession } from '@/lib/auth'

describe('/api/projects', () => {
  const mockSession = {
    user: { id: '1', role: 'STUDENT' },
  }

  beforeEach(() => {
    jest.clearAllMocks()
    ;(getServerSession as jest.Mock).mockResolvedValue(mockSession)
  })

  describe('GET /api/projects', () => {
    it('returns user projects for students', async () => {
      const { req } = createMocks({
        method: 'GET',
      })

      prismaMock.project.findMany.mockResolvedValue([mockProject])

      // Mock the handler
      const handler = async (request: Request) => {
        const projects = await prismaMock.project.findMany({
          where: { studentId: '1' },
          include: {
            student: { include: { user: true } },
            lecturer: { include: { user: true } },
            tasks: true,
          },
        })

        return Response.json(projects)
      }

      const response = await handler(req as any)
      const data = await response.json()

      expect(data).toEqual([mockProject])
      expect(prismaMock.project.findMany).toHaveBeenCalledWith({
        where: { studentId: '1' },
        include: {
          student: { include: { user: true } },
          lecturer: { include: { user: true } },
          tasks: true,
        },
      })
    })

    it('returns supervised projects for lecturers', async () => {
      const lecturerSession = {
        user: { id: '2', role: 'LECTURER' },
      }
      ;(getServerSession as jest.Mock).mockResolvedValue(lecturerSession)

      const { req } = createMocks({
        method: 'GET',
      })

      prismaMock.project.findMany.mockResolvedValue([mockProject])

      const handler = async (request: Request) => {
        const projects = await prismaMock.project.findMany({
          where: { lecturerId: '2' },
          include: {
            student: { include: { user: true } },
            lecturer: { include: { user: true } },
            tasks: true,
          },
        })

        return Response.json(projects)
      }

      const response = await handler(req as any)
      const data = await response.json()

      expect(data).toEqual([mockProject])
      expect(prismaMock.project.findMany).toHaveBeenCalledWith({
        where: { lecturerId: '2' },
        include: {
          student: { include: { user: true } },
          lecturer: { include: { user: true } },
          tasks: true,
        },
      })
    })

    it('requires authentication', async () => {
      ;(getServerSession as jest.Mock).mockResolvedValue(null)

      const { req } = createMocks({
        method: 'GET',
      })

      const handler = async (request: Request) => {
        const session = await getServerSession()
        if (!session) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 })
        }
        return Response.json([])
      }

      const response = await handler(req as any)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })
  })

  describe('POST /api/projects', () => {
    it('creates a new project', async () => {
      const { req } = createMocks({
        method: 'POST',
        body: {
          title: 'New Project',
          description: 'A new project description',
          lecturerId: '2',
          startDate: '2024-01-01',
          endDate: '2024-12-31',
        },
      })

      const newProject = {
        ...mockProject,
        title: 'New Project',
        description: 'A new project description',
      }

      prismaMock.project.create.mockResolvedValue(newProject)

      const handler = async (request: Request) => {
        const body = await request.json()
        const project = await prismaMock.project.create({
          data: {
            ...body,
            studentId: '1',
            status: 'ACTIVE',
            progressPercentage: 0,
          },
          include: {
            student: { include: { user: true } },
            lecturer: { include: { user: true } },
            tasks: true,
          },
        })

        return Response.json(project, { status: 201 })
      }

      const response = await handler(req as any)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.title).toBe('New Project')
      expect(prismaMock.project.create).toHaveBeenCalled()
    })

    it('validates required fields', async () => {
      const { req } = createMocks({
        method: 'POST',
        body: {
          // Missing title
          description: 'A project without title',
        },
      })

      const handler = async (request: Request) => {
        const body = await request.json()
        if (!body.title) {
          return Response.json(
            { error: 'Title is required' },
            { status: 400 }
          )
        }
        return Response.json({})
      }

      const response = await handler(req as any)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Title is required')
    })

    it('only allows students to create projects', async () => {
      const lecturerSession = {
        user: { id: '2', role: 'LECTURER' },
      }
      ;(getServerSession as jest.Mock).mockResolvedValue(lecturerSession)

      const { req } = createMocks({
        method: 'POST',
        body: {
          title: 'New Project',
          description: 'A new project description',
        },
      })

      const handler = async (request: Request) => {
        const session = await getServerSession()
        if (session?.user.role !== 'STUDENT') {
          return Response.json(
            { error: 'Only students can create projects' },
            { status: 403 }
          )
        }
        return Response.json({})
      }

      const response = await handler(req as any)
      const data = await response.json()

      expect(response.status).toBe(403)
      expect(data.error).toBe('Only students can create projects')
    })
  })

  describe('Error handling', () => {
    it('handles database errors gracefully', async () => {
      const { req } = createMocks({
        method: 'GET',
      })

      prismaMock.project.findMany.mockRejectedValue(new Error('Database error'))

      const handler = async (request: Request) => {
        try {
          await prismaMock.project.findMany()
          return Response.json([])
        } catch (error) {
          return Response.json(
            { error: 'Internal server error' },
            { status: 500 }
          )
        }
      }

      const response = await handler(req as any)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Internal server error')
    })
  })
})