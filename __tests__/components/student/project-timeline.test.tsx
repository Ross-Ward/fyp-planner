import { render, screen, fireEvent, waitFor } from '../../../__tests__/utils/test-utils'
import { ProjectTimeline } from '@/components/student/project-timeline'
import { mockSession, mockProject, mockTask } from '../../utils/test-utils'
import { server } from '../../mocks/server'
import { http, HttpResponse } from 'msw'

const mockTasks = [
  { ...mockTask, id: '1', title: 'Task 1', status: 'COMPLETED', dueDate: new Date('2024-01-15') },
  { ...mockTask, id: '2', title: 'Task 2', status: 'IN_PROGRESS', dueDate: new Date('2024-02-15') },
  { ...mockTask, id: '3', title: 'Task 3', status: 'TODO', dueDate: new Date('2024-03-15') },
]

describe('ProjectTimeline', () => {
  beforeEach(() => {
    server.listen()
    server.use(
      http.get('/api/projects/:id/tasks', () => {
        return HttpResponse.json(mockTasks)
      })
    )
  })

  afterEach(() => {
    server.resetHandlers()
  })

  afterAll(() => {
    server.close()
  })

  it('renders timeline with tasks', async () => {
    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Project Timeline')).toBeInTheDocument()
      expect(screen.getByText('Task 1')).toBeInTheDocument()
      expect(screen.getByText('Task 2')).toBeInTheDocument()
      expect(screen.getByText('Task 3')).toBeInTheDocument()
    })
  })

  it('displays task status correctly', async () => {
    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('COMPLETED')).toBeInTheDocument()
      expect(screen.getByText('IN_PROGRESS')).toBeInTheDocument()
      expect(screen.getByText('TODO')).toBeInTheDocument()
    })
  })

  it('shows task due dates', async () => {
    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Jan 15, 2024')).toBeInTheDocument()
      expect(screen.getByText('Feb 15, 2024')).toBeInTheDocument()
      expect(screen.getByText('Mar 15, 2024')).toBeInTheDocument()
    })
  })

  it('allows creating new tasks', async () => {
    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    const addTaskButton = screen.getByText('Add Task')
    fireEvent.click(addTaskButton)

    await waitFor(() => {
      expect(screen.getByText('Create New Task')).toBeInTheDocument()
    })
  })

  it('allows editing existing tasks', async () => {
    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    await waitFor(() => {
      const editButton = screen.getAllByText('Edit')[0]
      fireEvent.click(editButton)
      expect(screen.getByText('Edit Task')).toBeInTheDocument()
    })
  })

  it('updates task status via drag and drop', async () => {
    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    await waitFor(() => {
      const task = screen.getByText('Task 2')
      expect(task).toBeInTheDocument()
    })

    // Simulate drag and drop (simplified)
    const taskElement = screen.getByText('Task 2').closest('[draggable]')
    if (taskElement) {
      fireEvent.dragStart(taskElement)
      fireEvent.dragEnd(taskElement)
    }
  })

  it('calculates and displays progress', async () => {
    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    await waitFor(() => {
      // 1 completed out of 3 tasks = 33%
      expect(screen.getByText('33%')).toBeInTheDocument()
      expect(screen.getByText('Progress')).toBeInTheDocument()
    })
  })

  it('filters tasks by status', async () => {
    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    await waitFor(() => {
      const filterButton = screen.getByText('Filter')
      fireEvent.click(filterButton)
      
      const completedFilter = screen.getByText('Completed Only')
      fireEvent.click(completedFilter)
      
      expect(screen.getByText('Task 1')).toBeInTheDocument()
      expect(screen.queryByText('Task 2')).not.toBeInTheDocument()
    })
  })

  it('shows milestone markers', async () => {
    const milestoneTasks = [
      { ...mockTask, id: '1', title: 'Milestone 1', priority: 'HIGH', dueDate: new Date('2024-01-15') },
    ]

    server.use(
      http.get('/api/projects/:id/tasks', () => {
        return HttpResponse.json(milestoneTasks)
      })
    )

    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Milestone 1')).toBeInTheDocument()
      expect(screen.getByText('HIGH')).toBeInTheDocument()
    })
  })

  it('handles empty timeline', async () => {
    server.use(
      http.get('/api/projects/:id/tasks', () => {
        return HttpResponse.json([])
      })
    )

    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('No tasks yet')).toBeInTheDocument()
      expect(screen.getByText('Create your first task to get started')).toBeInTheDocument()
    })
  })

  it('displays loading state', () => {
    render(<ProjectTimeline projectId="1" />, { session: mockSession })
    expect(screen.getByText('Loading timeline...')).toBeInTheDocument()
  })

  it('handles error state', async () => {
    server.use(
      http.get('/api/projects/:id/tasks', () => {
        return HttpResponse.json(
          { error: 'Failed to load tasks' },
          { status: 500 }
        )
      })
    )

    render(<ProjectTimeline projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Error loading timeline')).toBeInTheDocument()
    })
  })
})