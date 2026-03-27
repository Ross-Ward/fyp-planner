import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SessionProvider } from 'next-auth/react'
import { ThemeProvider } from 'next-themes'

// Mock session data
export const mockSession = {
  user: {
    id: '1',
    email: 'test@example.com',
    name: 'Test User',
    role: 'STUDENT',
    image: null,
  },
  expires: '2024-12-31',
}

export const mockLecturerSession = {
  user: {
    id: '2',
    email: 'lecturer@example.com',
    name: 'Test Lecturer',
    role: 'LECTURER',
    image: null,
  },
  expires: '2024-12-31',
}

export const mockAdminSession = {
  user: {
    id: '3',
    email: 'admin@example.com',
    name: 'Test Admin',
    role: 'ADMIN',
    image: null,
  },
  expires: '2024-12-31',
}

// Create a custom render function that includes providers
const AllTheProviders = ({ 
  children, 
  session = null,
  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
}: {
  children: React.ReactNode
  session?: any
  queryClient?: QueryClient
}) => {
  return (
    <SessionProvider session={session}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider attribute="class" defaultTheme="light">
          {children}
        </ThemeProvider>
      </QueryClientProvider>
    </SessionProvider>
  )
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'> & {
    session?: any
    queryClient?: QueryClient
  }
) => {
  const { session, queryClient, ...renderOptions } = options || {}
  
  return render(ui, {
    wrapper: ({ children }) => (
      <AllTheProviders session={session} queryClient={queryClient}>
        {children}
      </AllTheProviders>
    ),
    ...renderOptions,
  })
}

// Mock API responses
export const mockApiResponse = (data: any, status = 200) => {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
  })
}

// Mock fetch
export const mockFetch = (response: any, status = 200) => {
  global.fetch = jest.fn(() => mockApiResponse(response, status)) as jest.Mock
}

// Mock database entities
export const mockUser = {
  id: '1',
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
  role: 'STUDENT',
  avatar: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  emailVerified: true,
  preferences: {},
}

export const mockProject = {
  id: '1',
  title: 'Test Project',
  description: 'A test project',
  status: 'ACTIVE',
  startDate: new Date(),
  endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days from now
  progressPercentage: 50,
  studentId: '1',
  lecturerId: '2',
  createdAt: new Date(),
  updatedAt: new Date(),
}

export const mockTask = {
  id: '1',
  title: 'Test Task',
  description: 'A test task',
  status: 'TODO',
  priority: 'MEDIUM',
  dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
  projectId: '1',
  assignedTo: '1',
  createdAt: new Date(),
  updatedAt: new Date(),
}

export const mockSubmission = {
  id: '1',
  title: 'Test Submission',
  description: 'A test submission',
  status: 'SUBMITTED',
  submittedAt: new Date(),
  grade: null,
  feedback: null,
  projectId: '1',
  studentId: '1',
  files: [],
  createdAt: new Date(),
  updatedAt: new Date(),
}

export const mockMessage = {
  id: '1',
  content: 'Test message',
  type: 'TEXT',
  senderId: '1',
  receiverId: '2',
  conversationId: 'conv-1',
  sentAt: new Date(),
  read: false,
  attachments: [],
}

export const mockMeeting = {
  id: '1',
  title: 'Test Meeting',
  description: 'A test meeting',
  scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // tomorrow
  duration: 60,
  status: 'SCHEDULED',
  organizerId: '2',
  projectId: '1',
  participants: ['1', '2'],
  notes: null,
  recordings: [],
  createdAt: new Date(),
  updatedAt: new Date(),
}

export const mockFile = {
  id: '1',
  filename: 'test-file.pdf',
  originalName: 'Test File.pdf',
  mimeType: 'application/pdf',
  size: 1024,
  path: '/uploads/test-file.pdf',
  uploaderId: '1',
  projectId: '1',
  isPublic: false,
  metadata: {},
  uploadedAt: new Date(),
}

export const mockNotification = {
  id: '1',
  title: 'Test Notification',
  content: 'This is a test notification',
  type: 'INFO',
  userId: '1',
  read: false,
  data: {},
  createdAt: new Date(),
  readAt: null,
}

export const mockFeedback = {
  id: '1',
  content: 'Great work! Keep it up.',
  score: 85,
  submissionId: '1',
  lecturerId: '2',
  annotations: [],
  rubric: {},
  createdAt: new Date(),
  updatedAt: new Date(),
}

// Test helpers
export const waitFor = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const createMockFile = (name = 'test.txt', type = 'text/plain', size = 1024) => {
  return new File(['test content'], name, { type, size })
}

export const createMockFormData = (data: Record<string, any>) => {
  const formData = new FormData()
  Object.entries(data).forEach(([key, value]) => {
    if (value instanceof File) {
      formData.append(key, value)
    } else {
      formData.append(key, String(value))
    }
  })
  return formData
}

// Re-export everything
export * from '@testing-library/react'
export { customRender as render }