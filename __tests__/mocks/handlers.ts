import { http, HttpResponse } from 'msw'
import { 
  mockUser, 
  mockProject, 
  mockTask, 
  mockSubmission, 
  mockMessage, 
  mockMeeting, 
  mockFile, 
  mockNotification, 
  mockFeedback 
} from '../utils/test-utils'

export const handlers = [
  // Auth endpoints
  http.post('/api/auth/register', () => {
    return HttpResponse.json({ 
      success: true, 
      user: mockUser 
    })
  }),

  http.post('/api/auth/login', () => {
    return HttpResponse.json({ 
      success: true, 
      user: mockUser 
    })
  }),

  http.post('/api/auth/logout', () => {
    return HttpResponse.json({ success: true })
  }),

  http.post('/api/auth/forgot-password', () => {
    return HttpResponse.json({ success: true })
  }),

  http.post('/api/auth/reset-password', () => {
    return HttpResponse.json({ success: true })
  }),

  // User endpoints
  http.get('/api/users/profile', () => {
    return HttpResponse.json(mockUser)
  }),

  http.put('/api/users/profile', () => {
    return HttpResponse.json({ ...mockUser, firstName: 'Updated' })
  }),

  http.get('/api/users/students', () => {
    return HttpResponse.json([mockUser])
  }),

  // Project endpoints
  http.get('/api/projects', () => {
    return HttpResponse.json([mockProject])
  }),

  http.post('/api/projects', () => {
    return HttpResponse.json(mockProject)
  }),

  http.get('/api/projects/:id', ({ params }) => {
    return HttpResponse.json({ ...mockProject, id: params.id })
  }),

  http.put('/api/projects/:id', ({ params }) => {
    return HttpResponse.json({ ...mockProject, id: params.id, title: 'Updated Project' })
  }),

  http.delete('/api/projects/:id', () => {
    return HttpResponse.json({ success: true })
  }),

  // Task endpoints
  http.get('/api/projects/:id/tasks', () => {
    return HttpResponse.json([mockTask])
  }),

  http.post('/api/projects/:id/tasks', () => {
    return HttpResponse.json(mockTask)
  }),

  http.get('/api/tasks', () => {
    return HttpResponse.json([mockTask])
  }),

  http.get('/api/tasks/:id', ({ params }) => {
    return HttpResponse.json({ ...mockTask, id: params.id })
  }),

  http.put('/api/tasks/:id', ({ params }) => {
    return HttpResponse.json({ ...mockTask, id: params.id, status: 'COMPLETED' })
  }),

  http.delete('/api/tasks/:id', () => {
    return HttpResponse.json({ success: true })
  }),

  // Submission endpoints
  http.get('/api/submissions', () => {
    return HttpResponse.json([mockSubmission])
  }),

  http.post('/api/submissions', () => {
    return HttpResponse.json(mockSubmission)
  }),

  http.get('/api/submissions/:id', ({ params }) => {
    return HttpResponse.json({ ...mockSubmission, id: params.id })
  }),

  http.put('/api/submissions/:id', ({ params }) => {
    return HttpResponse.json({ ...mockSubmission, id: params.id, status: 'GRADED' })
  }),

  // Message endpoints
  http.get('/api/messages', () => {
    return HttpResponse.json([mockMessage])
  }),

  http.post('/api/messages', () => {
    return HttpResponse.json(mockMessage)
  }),

  http.get('/api/messages/:conversationId', () => {
    return HttpResponse.json([mockMessage])
  }),

  // Meeting endpoints
  http.get('/api/meetings', () => {
    return HttpResponse.json([mockMeeting])
  }),

  http.post('/api/meetings', () => {
    return HttpResponse.json(mockMeeting)
  }),

  http.get('/api/meetings/:id', ({ params }) => {
    return HttpResponse.json({ ...mockMeeting, id: params.id })
  }),

  http.put('/api/meetings/:id', ({ params }) => {
    return HttpResponse.json({ ...mockMeeting, id: params.id, status: 'COMPLETED' })
  }),

  // File endpoints
  http.get('/api/files', () => {
    return HttpResponse.json([mockFile])
  }),

  http.post('/api/files/upload', () => {
    return HttpResponse.json(mockFile)
  }),

  http.get('/api/files/:id', ({ params }) => {
    return HttpResponse.json({ ...mockFile, id: params.id })
  }),

  http.delete('/api/files/:id', () => {
    return HttpResponse.json({ success: true })
  }),

  // Notification endpoints
  http.get('/api/notifications', () => {
    return HttpResponse.json([mockNotification])
  }),

  http.put('/api/notifications/:id/read', ({ params }) => {
    return HttpResponse.json({ ...mockNotification, id: params.id, read: true })
  }),

  // Feedback endpoints
  http.get('/api/feedback', () => {
    return HttpResponse.json([mockFeedback])
  }),

  http.post('/api/feedback', () => {
    return HttpResponse.json(mockFeedback)
  }),

  // Dashboard endpoints
  http.get('/api/dashboard/student', () => {
    return HttpResponse.json({
      projects: [mockProject],
      tasks: [mockTask],
      submissions: [mockSubmission],
      notifications: [mockNotification],
      upcomingDeadlines: [
        { ...mockTask, dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000) }
      ],
    })
  }),

  http.get('/api/dashboard/lecturer', () => {
    return HttpResponse.json({
      students: [mockUser],
      projects: [mockProject],
      submissions: [mockSubmission],
      meetings: [mockMeeting],
      pendingActions: 5,
    })
  }),

  // Analytics endpoints
  http.get('/api/analytics/learning', () => {
    return HttpResponse.json({
      engagement: 85,
      progress: 70,
      timeOnTask: 120,
      completionRate: 80,
    })
  }),

  http.get('/api/analytics/supervision-effectiveness', () => {
    return HttpResponse.json({
      responseTime: 24,
      feedbackQuality: 4.5,
      studentSatisfaction: 4.2,
      supervisionLoad: 8,
    })
  }),

  // Citation endpoints
  http.get('/api/citations', () => {
    return HttpResponse.json([
      {
        id: '1',
        title: 'Test Citation',
        authors: ['John Doe'],
        year: 2023,
        type: 'ARTICLE',
        doi: '10.1000/test',
        url: 'https://example.com',
        createdAt: new Date(),
      }
    ])
  }),

  http.post('/api/citations', () => {
    return HttpResponse.json({
      id: '1',
      title: 'New Citation',
      authors: ['Jane Smith'],
      year: 2024,
      type: 'BOOK',
      createdAt: new Date(),
    })
  }),

  // Plagiarism check endpoints
  http.post('/api/plagiarism/check', () => {
    return HttpResponse.json({
      similarity: 15,
      sources: [
        {
          url: 'https://example.com/source1',
          similarity: 10,
          title: 'Similar Document 1',
        }
      ],
      report: 'Plagiarism check completed',
    })
  }),

  // AI endpoints
  http.post('/api/ai/recommendations', () => {
    return HttpResponse.json({
      suggestions: [
        'Consider exploring machine learning applications',
        'Review recent literature on your topic',
        'Plan your methodology section',
      ],
    })
  }),

  // Calendar endpoints
  http.get('/api/calendar/events', () => {
    return HttpResponse.json([
      {
        id: '1',
        title: 'Project Meeting',
        start: new Date(),
        end: new Date(Date.now() + 60 * 60 * 1000),
        type: 'MEETING',
      }
    ])
  }),

  // Error scenarios
  http.get('/api/error/500', () => {
    return HttpResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    )
  }),

  http.get('/api/error/404', () => {
    return HttpResponse.json(
      { error: 'Not Found' },
      { status: 404 }
    )
  }),

  http.get('/api/error/401', () => {
    return HttpResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }),

  http.get('/api/error/403', () => {
    return HttpResponse.json(
      { error: 'Forbidden' },
      { status: 403 }
    )
  }),
]