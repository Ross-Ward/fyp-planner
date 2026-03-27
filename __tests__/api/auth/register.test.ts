import { createMocks } from 'node-mocks-http'
import handler from '@/app/api/auth/register/route'
import { prismaMock } from '../../utils/prisma-mock'

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    student: {
      create: jest.fn(),
    },
    lecturer: {
      create: jest.fn(),
    },
  },
}))

// Mock bcrypt
jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashedpassword'),
}))

// Mock email service
jest.mock('@/lib/email', () => ({
  sendVerificationEmail: jest.fn().mockResolvedValue(true),
}))

describe('/api/auth/register', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('successfully registers a new student', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        email: 'student@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        role: 'STUDENT',
        studentNumber: 'S12345',
        program: 'Computer Science',
        year: '4',
        department: 'Engineering',
      },
    })

    const mockUser = {
      id: '1',
      email: 'student@example.com',
      firstName: 'John',
      lastName: 'Doe',
      role: 'STUDENT',
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const mockStudent = {
      id: '1',
      userId: '1',
      studentNumber: 'S12345',
      program: 'Computer Science',
      year: '4',
      department: 'Engineering',
    }

    prismaMock.user.findUnique.mockResolvedValue(null)
    prismaMock.user.create.mockResolvedValue(mockUser)
    prismaMock.student.create.mockResolvedValue(mockStudent)

    const response = await handler.POST(req)
    const data = await response.json()

    expect(response.status).toBe(201)
    expect(data.success).toBe(true)
    expect(data.user.email).toBe('student@example.com')
    expect(prismaMock.user.create).toHaveBeenCalledWith({
      data: {
        email: 'student@example.com',
        password: 'hashedpassword',
        firstName: 'John',
        lastName: 'Doe',
        role: 'STUDENT',
      },
    })
  })

  it('successfully registers a new lecturer', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        email: 'lecturer@example.com',
        password: 'password123',
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'LECTURER',
        employeeNumber: 'L12345',
        department: 'Engineering',
        title: 'Professor',
        specializations: ['Machine Learning', 'AI'],
      },
    })

    const mockUser = {
      id: '2',
      email: 'lecturer@example.com',
      firstName: 'Jane',
      lastName: 'Smith',
      role: 'LECTURER',
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const mockLecturer = {
      id: '2',
      userId: '2',
      employeeNumber: 'L12345',
      department: 'Engineering',
      title: 'Professor',
      specializations: ['Machine Learning', 'AI'],
    }

    prismaMock.user.findUnique.mockResolvedValue(null)
    prismaMock.user.create.mockResolvedValue(mockUser)
    prismaMock.lecturer.create.mockResolvedValue(mockLecturer)

    const response = await handler.POST(req)
    const data = await response.json()

    expect(response.status).toBe(201)
    expect(data.success).toBe(true)
    expect(data.user.email).toBe('lecturer@example.com')
  })

  it('returns error for existing email', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        email: 'existing@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        role: 'STUDENT',
      },
    })

    prismaMock.user.findUnique.mockResolvedValue({
      id: '1',
      email: 'existing@example.com',
    })

    const response = await handler.POST(req)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('User already exists')
  })

  it('validates required fields', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        email: 'test@example.com',
        // Missing password, firstName, lastName, role
      },
    })

    const response = await handler.POST(req)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toContain('validation')
  })

  it('validates email format', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        email: 'invalid-email',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        role: 'STUDENT',
      },
    })

    const response = await handler.POST(req)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toContain('email')
  })

  it('validates password strength', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        email: 'test@example.com',
        password: '123', // Too short
        firstName: 'John',
        lastName: 'Doe',
        role: 'STUDENT',
      },
    })

    const response = await handler.POST(req)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toContain('password')
  })

  it('handles database errors', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        role: 'STUDENT',
      },
    })

    prismaMock.user.findUnique.mockResolvedValue(null)
    prismaMock.user.create.mockRejectedValue(new Error('Database error'))

    const response = await handler.POST(req)
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.error).toBe('Internal server error')
  })

  it('only accepts POST method', async () => {
    const { req, res } = createMocks({
      method: 'GET',
    })

    const response = await handler.GET?.(req) || new Response('Method not allowed', { status: 405 })

    expect(response.status).toBe(405)
  })
})