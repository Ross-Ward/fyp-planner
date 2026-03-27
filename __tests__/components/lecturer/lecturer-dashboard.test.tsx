import { render, screen, waitFor } from '../../../__tests__/utils/test-utils'
import { LecturerDashboard } from '@/components/lecturer/lecturer-dashboard'
import { mockLecturerSession, mockUser, mockProject, mockSubmission, mockMeeting } from '../../utils/test-utils'
import { server } from '../../mocks/server'
import { http, HttpResponse } from 'msw'

describe('LecturerDashboard', () => {
  beforeEach(() => {
    server.listen()
    server.use(
      http.get('/api/lecturer/dashboard', () => {
        return HttpResponse.json({
          students: [mockUser],
          projects: [mockProject],
          submissions: [mockSubmission],
          meetings: [mockMeeting],
          pendingActions: 5,
          supervisionLoad: 8,
          responseTime: 24,
        })
      })
    )
  })

  afterEach(() => {
    server.resetHandlers()
  })

  afterAll(() => {
    server.close()
  })

  it('renders dashboard with supervision overview', async () => {
    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('Welcome back, Test Lecturer')).toBeInTheDocument()
      expect(screen.getByText('Supervision Overview')).toBeInTheDocument()
    })
  })

  it('displays student count and supervision metrics', async () => {
    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('1')).toBeInTheDocument() // Student count
      expect(screen.getByText('Students')).toBeInTheDocument()
      expect(screen.getByText('8')).toBeInTheDocument() // Supervision load
      expect(screen.getByText('Supervision Load')).toBeInTheDocument()
    })
  })

  it('shows pending actions queue', async () => {
    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('Pending Actions')).toBeInTheDocument()
      expect(screen.getByText('5')).toBeInTheDocument() // Pending actions count
      expect(screen.getByText('items need attention')).toBeInTheDocument()
    })
  })

  it('displays recent submissions', async () => {
    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('Recent Submissions')).toBeInTheDocument()
      expect(screen.getByText('Test Submission')).toBeInTheDocument()
      expect(screen.getByText('SUBMITTED')).toBeInTheDocument()
    })
  })

  it('shows upcoming meetings', async () => {
    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('Upcoming Meetings')).toBeInTheDocument()
      expect(screen.getByText('Test Meeting')).toBeInTheDocument()
    })
  })

  it('displays supervision analytics', async () => {
    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('Response Time')).toBeInTheDocument()
      expect(screen.getByText('24h')).toBeInTheDocument()
      expect(screen.getByText('avg response time')).toBeInTheDocument()
    })
  })

  it('provides quick access to supervision tools', async () => {
    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('Grade Submissions')).toBeInTheDocument()
      expect(screen.getByText('Schedule Meeting')).toBeInTheDocument()
      expect(screen.getByText('View Analytics')).toBeInTheDocument()
    })
  })

  it('shows student progress overview', async () => {
    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('Student Progress')).toBeInTheDocument()
      expect(screen.getByText('Test User')).toBeInTheDocument()
      expect(screen.getByText('50%')).toBeInTheDocument() // Progress from mockProject
    })
  })

  it('handles loading state', () => {
    server.use(
      http.get('/api/lecturer/dashboard', () => {
        return new Promise(() => {}) // Never resolves to simulate loading
      })
    )

    render(<LecturerDashboard />, { session: mockLecturerSession })
    expect(screen.getByText('Loading dashboard...')).toBeInTheDocument()
  })

  it('handles error state', async () => {
    server.use(
      http.get('/api/lecturer/dashboard', () => {
        return HttpResponse.json(
          { error: 'Failed to load dashboard' },
          { status: 500 }
        )
      })
    )

    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('Error loading dashboard')).toBeInTheDocument()
    })
  })

  it('redirects non-lecturer users', () => {
    render(<LecturerDashboard />, { session: { ...mockLecturerSession, user: { ...mockLecturerSession.user, role: 'STUDENT' } } })
    expect(screen.getByText('Access denied. Lecturer role required.')).toBeInTheDocument()
  })

  it('shows empty state when no students assigned', async () => {
    server.use(
      http.get('/api/lecturer/dashboard', () => {
        return HttpResponse.json({
          students: [],
          projects: [],
          submissions: [],
          meetings: [],
          pendingActions: 0,
          supervisionLoad: 0,
          responseTime: 0,
        })
      })
    )

    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('No students assigned yet')).toBeInTheDocument()
      expect(screen.getByText('Students will appear here once assigned to you')).toBeInTheDocument()
    })
  })

  it('displays workload warnings when overloaded', async () => {
    server.use(
      http.get('/api/lecturer/dashboard', () => {
        return HttpResponse.json({
          students: Array(15).fill(mockUser), // High student count
          projects: Array(15).fill(mockProject),
          submissions: [mockSubmission],
          meetings: [mockMeeting],
          pendingActions: 20, // High pending actions
          supervisionLoad: 15, // High supervision load
          responseTime: 72, // High response time
        })
      })
    )

    render(<LecturerDashboard />, { session: mockLecturerSession })

    await waitFor(() => {
      expect(screen.getByText('High workload detected')).toBeInTheDocument()
      expect(screen.getByText('Consider redistributing supervision load')).toBeInTheDocument()
    })
  })
})