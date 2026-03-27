import { render, screen, waitFor } from '../../../__tests__/utils/test-utils'
import { StudentDashboard } from '@/components/student/student-dashboard'
import { mockSession, mockProject, mockTask, mockNotification } from '../../utils/test-utils'
import { server } from '../../mocks/server'
import { http, HttpResponse } from 'msw'

// Mock the dashboard data hook
jest.mock('@/hooks/use-dashboard-data', () => ({
  useDashboardData: () => ({
    data: {
      projects: [mockProject],
      tasks: [mockTask],
      notifications: [mockNotification],
      upcomingDeadlines: [
        { ...mockTask, dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000) }
      ],
    },
    isLoading: false,
    error: null,
  }),
}))

describe('StudentDashboard', () => {
  beforeEach(() => {
    server.listen()
  })

  afterEach(() => {
    server.resetHandlers()
  })

  afterAll(() => {
    server.close()
  })

  it('renders dashboard with project overview', async () => {
    render(<StudentDashboard />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Welcome back, Test User')).toBeInTheDocument()
      expect(screen.getByText('Project Overview')).toBeInTheDocument()
      expect(screen.getByText('Test Project')).toBeInTheDocument()
    })
  })

  it('displays progress metrics', async () => {
    render(<StudentDashboard />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('50%')).toBeInTheDocument() // Progress percentage
      expect(screen.getByText('Progress')).toBeInTheDocument()
    })
  })

  it('shows upcoming deadlines', async () => {
    render(<StudentDashboard />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Upcoming Deadlines')).toBeInTheDocument()
      expect(screen.getByText('Test Task')).toBeInTheDocument()
    })
  })

  it('displays recent notifications', async () => {
    render(<StudentDashboard />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Recent Updates')).toBeInTheDocument()
      expect(screen.getByText('Test Notification')).toBeInTheDocument()
    })
  })

  it('shows quick action buttons', async () => {
    render(<StudentDashboard />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Upload File')).toBeInTheDocument()
      expect(screen.getByText('New Task')).toBeInTheDocument()
      expect(screen.getByText('View Timeline')).toBeInTheDocument()
    })
  })

  it('handles loading state', () => {
    // Mock loading state
    jest.doMock('@/hooks/use-dashboard-data', () => ({
      useDashboardData: () => ({
        data: null,
        isLoading: true,
        error: null,
      }),
    }))

    render(<StudentDashboard />, { session: mockSession })
    expect(screen.getByText('Loading...')).toBeInTheDocument()
  })

  it('handles error state', () => {
    // Mock error state
    jest.doMock('@/hooks/use-dashboard-data', () => ({
      useDashboardData: () => ({
        data: null,
        isLoading: false,
        error: new Error('Failed to load dashboard data'),
      }),
    }))

    render(<StudentDashboard />, { session: mockSession })
    expect(screen.getByText('Error loading dashboard')).toBeInTheDocument()
  })

  it('redirects unauthenticated users', () => {
    render(<StudentDashboard />)
    expect(screen.getByText('Please sign in to access your dashboard')).toBeInTheDocument()
  })

  it('shows empty state when no projects exist', async () => {
    server.use(
      http.get('/api/dashboard/student', () => {
        return HttpResponse.json({
          projects: [],
          tasks: [],
          submissions: [],
          notifications: [],
          upcomingDeadlines: [],
        })
      })
    )

    render(<StudentDashboard />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('No projects yet')).toBeInTheDocument()
      expect(screen.getByText('Create your first project to get started')).toBeInTheDocument()
    })
  })
})