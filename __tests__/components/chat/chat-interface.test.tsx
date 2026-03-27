import { render, screen, fireEvent, waitFor } from '../../../__tests__/utils/test-utils'
import { ChatInterface } from '@/components/chat/chat-interface'
import { mockSession, mockMessage } from '../../utils/test-utils'
import { server } from '../../mocks/server'
import { http, HttpResponse } from 'msw'

// Mock socket hook
const mockSocket = {
  on: jest.fn(),
  off: jest.fn(),
  emit: jest.fn(),
  connected: true,
}

jest.mock('@/hooks/use-socket', () => ({
  useSocket: () => mockSocket,
}))

describe('ChatInterface', () => {
  const conversationId = 'conv-1'
  const recipientId = '2'

  beforeEach(() => {
    server.listen()
    jest.clearAllMocks()
  })

  afterEach(() => {
    server.resetHandlers()
  })

  afterAll(() => {
    server.close()
  })

  it('renders chat interface', async () => {
    server.use(
      http.get(`/api/messages/${conversationId}`, () => {
        return HttpResponse.json([mockMessage])
      })
    )

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    await waitFor(() => {
      expect(screen.getByText('Chat')).toBeInTheDocument()
      expect(screen.getByText('Test message')).toBeInTheDocument()
    })
  })

  it('displays messages in chronological order', async () => {
    const messages = [
      { ...mockMessage, id: '1', content: 'First message', sentAt: new Date('2024-01-01T10:00:00Z') },
      { ...mockMessage, id: '2', content: 'Second message', sentAt: new Date('2024-01-01T10:01:00Z') },
      { ...mockMessage, id: '3', content: 'Third message', sentAt: new Date('2024-01-01T10:02:00Z') },
    ]

    server.use(
      http.get(`/api/messages/${conversationId}`, () => {
        return HttpResponse.json(messages)
      })
    )

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    await waitFor(() => {
      const messageElements = screen.getAllByText(/message/)
      expect(messageElements[0]).toHaveTextContent('First message')
      expect(messageElements[1]).toHaveTextContent('Second message')
      expect(messageElements[2]).toHaveTextContent('Third message')
    })
  })

  it('sends new messages', async () => {
    server.use(
      http.get(`/api/messages/${conversationId}`, () => HttpResponse.json([])),
      http.post('/api/messages', () => {
        return HttpResponse.json({
          ...mockMessage,
          content: 'New test message',
        })
      })
    )

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    const messageInput = screen.getByPlaceholderText('Type a message...')
    const sendButton = screen.getByLabelText('Send message')

    fireEvent.change(messageInput, { target: { value: 'New test message' } })
    fireEvent.click(sendButton)

    await waitFor(() => {
      expect(mockSocket.emit).toHaveBeenCalledWith('send_message', expect.objectContaining({
        content: 'New test message',
        conversationId,
        recipientId,
      }))
    })

    expect(messageInput).toHaveValue('')
  })

  it('sends messages on Enter key press', async () => {
    server.use(
      http.get(`/api/messages/${conversationId}`, () => HttpResponse.json([])),
      http.post('/api/messages', () => HttpResponse.json(mockMessage))
    )

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    const messageInput = screen.getByPlaceholderText('Type a message...')

    fireEvent.change(messageInput, { target: { value: 'Message via Enter' } })
    fireEvent.keyDown(messageInput, { key: 'Enter', code: 'Enter' })

    await waitFor(() => {
      expect(mockSocket.emit).toHaveBeenCalledWith('send_message', expect.objectContaining({
        content: 'Message via Enter',
      }))
    })
  })

  it('prevents sending empty messages', () => {
    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    const messageInput = screen.getByPlaceholderText('Type a message...')
    const sendButton = screen.getByLabelText('Send message')

    fireEvent.change(messageInput, { target: { value: '   ' } }) // Only whitespace
    fireEvent.click(sendButton)

    expect(mockSocket.emit).not.toHaveBeenCalled()
  })

  it('receives real-time messages', async () => {
    server.use(
      http.get(`/api/messages/${conversationId}`, () => HttpResponse.json([]))
    )

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    // Verify socket listener is set up
    expect(mockSocket.on).toHaveBeenCalledWith('new_message', expect.any(Function))

    // Simulate receiving a message
    const messageHandler = mockSocket.on.mock.calls.find(call => call[0] === 'new_message')[1]
    const newMessage = { ...mockMessage, content: 'Real-time message' }
    
    messageHandler(newMessage)

    await waitFor(() => {
      expect(screen.getByText('Real-time message')).toBeInTheDocument()
    })
  })

  it('shows typing indicator', async () => {
    server.use(
      http.get(`/api/messages/${conversationId}`, () => HttpResponse.json([]))
    )

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    // Verify typing listener is set up
    expect(mockSocket.on).toHaveBeenCalledWith('user_typing', expect.any(Function))

    // Simulate user typing
    const typingHandler = mockSocket.on.mock.calls.find(call => call[0] === 'user_typing')[1]
    typingHandler({ userId: recipientId, isTyping: true })

    await waitFor(() => {
      expect(screen.getByText('User is typing...')).toBeInTheDocument()
    })

    // Stop typing
    typingHandler({ userId: recipientId, isTyping: false })

    await waitFor(() => {
      expect(screen.queryByText('User is typing...')).not.toBeInTheDocument()
    })
  })

  it('emits typing events when user types', async () => {
    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    const messageInput = screen.getByPlaceholderText('Type a message...')

    fireEvent.change(messageInput, { target: { value: 'T' } })

    await waitFor(() => {
      expect(mockSocket.emit).toHaveBeenCalledWith('typing', {
        conversationId,
        isTyping: true,
      })
    })

    // Stop typing after delay
    await waitFor(() => {
      expect(mockSocket.emit).toHaveBeenCalledWith('typing', {
        conversationId,
        isTyping: false,
      })
    }, { timeout: 3000 })
  })

  it('handles file attachments', async () => {
    server.use(
      http.get(`/api/messages/${conversationId}`, () => HttpResponse.json([])),
      http.post('/api/files/upload', () => {
        return HttpResponse.json({
          id: '1',
          filename: 'attachment.pdf',
          url: '/uploads/attachment.pdf',
        })
      }),
      http.post('/api/messages', () => {
        return HttpResponse.json({
          ...mockMessage,
          attachments: [{ filename: 'attachment.pdf', url: '/uploads/attachment.pdf' }],
        })
      })
    )

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    const fileInput = screen.getByLabelText('Attach file')
    const file = new File(['test content'], 'attachment.pdf', { type: 'application/pdf' })

    fireEvent.change(fileInput, { target: { files: [file] } })

    await waitFor(() => {
      expect(screen.getByText('attachment.pdf')).toBeInTheDocument()
    })
  })

  it('shows message status indicators', async () => {
    const messageWithStatus = {
      ...mockMessage,
      read: false,
      sentAt: new Date(),
    }

    server.use(
      http.get(`/api/messages/${conversationId}`, () => {
        return HttpResponse.json([messageWithStatus])
      })
    )

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    await waitFor(() => {
      expect(screen.getByText('Sent')).toBeInTheDocument()
    })
  })

  it('scrolls to bottom on new messages', async () => {
    const scrollIntoViewMock = jest.fn()
    Element.prototype.scrollIntoView = scrollIntoViewMock

    server.use(
      http.get(`/api/messages/${conversationId}`, () => HttpResponse.json([mockMessage]))
    )

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalled()
    })
  })

  it('handles connection status', async () => {
    mockSocket.connected = false

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    expect(screen.getByText('Disconnected')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Type a message...')).toBeDisabled()
  })

  it('loads more messages on scroll', async () => {
    const initialMessages = Array(20).fill(null).map((_, i) => ({
      ...mockMessage,
      id: `msg-${i}`,
      content: `Message ${i}`,
    }))

    const moreMessages = Array(10).fill(null).map((_, i) => ({
      ...mockMessage,
      id: `msg-${i + 20}`,
      content: `Message ${i + 20}`,
    }))

    server.use(
      http.get(`/api/messages/${conversationId}`, ({ request }) => {
        const url = new URL(request.url)
        const page = url.searchParams.get('page')
        
        if (page === '2') {
          return HttpResponse.json(moreMessages)
        }
        return HttpResponse.json(initialMessages)
      })
    )

    render(
      <ChatInterface 
        conversationId={conversationId} 
        recipientId={recipientId} 
      />, 
      { session: mockSession }
    )

    await waitFor(() => {
      expect(screen.getByText('Message 0')).toBeInTheDocument()
    })

    // Simulate scroll to top
    const messageContainer = screen.getByTestId('message-container')
    fireEvent.scroll(messageContainer, { target: { scrollTop: 0 } })

    await waitFor(() => {
      expect(screen.getByText('Message 20')).toBeInTheDocument()
    })
  })
})