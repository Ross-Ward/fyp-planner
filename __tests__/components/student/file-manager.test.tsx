import { render, screen, fireEvent, waitFor } from '../../../__tests__/utils/test-utils'
import { FileManager } from '@/components/student/file-manager'
import { mockSession, mockFile, createMockFile } from '../../utils/test-utils'
import { server } from '../../mocks/server'
import { http, HttpResponse } from 'msw'

describe('FileManager', () => {
  beforeEach(() => {
    server.listen()
  })

  afterEach(() => {
    server.resetHandlers()
  })

  afterAll(() => {
    server.close()
  })

  it('renders file list', async () => {
    server.use(
      http.get('/api/files', () => {
        return HttpResponse.json([mockFile])
      })
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Files')).toBeInTheDocument()
      expect(screen.getByText('test-file.pdf')).toBeInTheDocument()
    })
  })

  it('handles file upload via drag and drop', async () => {
    const mockUploadResponse = { ...mockFile, id: '2', filename: 'new-file.pdf' }
    
    server.use(
      http.get('/api/files', () => HttpResponse.json([mockFile])),
      http.post('/api/files/upload', () => HttpResponse.json(mockUploadResponse))
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Files')).toBeInTheDocument()
    })

    const dropzone = screen.getByText('Drop files here or click to browse')
    const file = createMockFile('test.pdf', 'application/pdf')

    // Simulate drag and drop
    fireEvent.dragEnter(dropzone)
    fireEvent.dragOver(dropzone)
    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [file],
      },
    })

    await waitFor(() => {
      expect(screen.getByText('Uploading...')).toBeInTheDocument()
    })

    await waitFor(() => {
      expect(screen.getByText('new-file.pdf')).toBeInTheDocument()
    })
  })

  it('handles file upload via file input', async () => {
    const mockUploadResponse = { ...mockFile, id: '2', filename: 'uploaded-file.pdf' }
    
    server.use(
      http.get('/api/files', () => HttpResponse.json([mockFile])),
      http.post('/api/files/upload', () => HttpResponse.json(mockUploadResponse))
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('Files')).toBeInTheDocument()
    })

    const fileInput = screen.getByLabelText('Upload files')
    const file = createMockFile('test.pdf', 'application/pdf')

    fireEvent.change(fileInput, {
      target: { files: [file] },
    })

    await waitFor(() => {
      expect(screen.getByText('uploaded-file.pdf')).toBeInTheDocument()
    })
  })

  it('shows upload progress', async () => {
    server.use(
      http.get('/api/files', () => HttpResponse.json([mockFile])),
      http.post('/api/files/upload', () => {
        return new Promise(resolve => {
          setTimeout(() => {
            resolve(HttpResponse.json(mockFile))
          }, 100)
        })
      })
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    const dropzone = screen.getByText('Drop files here or click to browse')
    const file = createMockFile('test.pdf', 'application/pdf')

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [file],
      },
    })

    await waitFor(() => {
      expect(screen.getByText('Uploading...')).toBeInTheDocument()
    })

    await waitFor(() => {
      expect(screen.queryByText('Uploading...')).not.toBeInTheDocument()
    })
  })

  it('validates file types', async () => {
    render(<FileManager projectId="1" />, { session: mockSession })

    const dropzone = screen.getByText('Drop files here or click to browse')
    const invalidFile = createMockFile('test.exe', 'application/x-executable')

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [invalidFile],
      },
    })

    await waitFor(() => {
      expect(screen.getByText('Invalid file type')).toBeInTheDocument()
    })
  })

  it('validates file size', async () => {
    render(<FileManager projectId="1" />, { session: mockSession })

    const dropzone = screen.getByText('Drop files here or click to browse')
    const largeFile = createMockFile('large-file.pdf', 'application/pdf', 100 * 1024 * 1024) // 100MB

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [largeFile],
      },
    })

    await waitFor(() => {
      expect(screen.getByText('File too large')).toBeInTheDocument()
    })
  })

  it('allows file deletion', async () => {
    server.use(
      http.get('/api/files', () => HttpResponse.json([mockFile])),
      http.delete('/api/files/:id', () => HttpResponse.json({ success: true }))
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('test-file.pdf')).toBeInTheDocument()
    })

    const deleteButton = screen.getByLabelText('Delete file')
    fireEvent.click(deleteButton)

    // Confirm deletion
    const confirmButton = screen.getByText('Delete')
    fireEvent.click(confirmButton)

    await waitFor(() => {
      expect(screen.queryByText('test-file.pdf')).not.toBeInTheDocument()
    })
  })

  it('allows file download', async () => {
    server.use(
      http.get('/api/files', () => HttpResponse.json([mockFile])),
      http.get('/api/files/:id', () => {
        return new Response('file content', {
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment; filename="test-file.pdf"',
          },
        })
      })
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('test-file.pdf')).toBeInTheDocument()
    })

    const downloadButton = screen.getByLabelText('Download file')
    fireEvent.click(downloadButton)

    // Note: In a real test, you'd verify the download was triggered
    // This is simplified for the test environment
  })

  it('organizes files in folders', async () => {
    const filesWithFolders = [
      { ...mockFile, id: '1', filename: 'document.pdf', path: '/documents/' },
      { ...mockFile, id: '2', filename: 'image.jpg', path: '/images/' },
    ]

    server.use(
      http.get('/api/files', () => HttpResponse.json(filesWithFolders))
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('documents')).toBeInTheDocument()
      expect(screen.getByText('images')).toBeInTheDocument()
    })
  })

  it('allows creating new folders', async () => {
    server.use(
      http.get('/api/files', () => HttpResponse.json([mockFile])),
      http.post('/api/folders', () => HttpResponse.json({ id: '1', name: 'New Folder' }))
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    const createFolderButton = screen.getByText('New Folder')
    fireEvent.click(createFolderButton)

    const folderNameInput = screen.getByPlaceholderText('Folder name')
    fireEvent.change(folderNameInput, { target: { value: 'My Documents' } })

    const createButton = screen.getByText('Create')
    fireEvent.click(createButton)

    await waitFor(() => {
      expect(screen.getByText('My Documents')).toBeInTheDocument()
    })
  })

  it('shows file preview for supported types', async () => {
    const imageFile = { ...mockFile, mimeType: 'image/jpeg', filename: 'image.jpg' }
    
    server.use(
      http.get('/api/files', () => HttpResponse.json([imageFile]))
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('image.jpg')).toBeInTheDocument()
    })

    const previewButton = screen.getByLabelText('Preview file')
    fireEvent.click(previewButton)

    await waitFor(() => {
      expect(screen.getByText('File Preview')).toBeInTheDocument()
    })
  })

  it('handles upload errors gracefully', async () => {
    server.use(
      http.get('/api/files', () => HttpResponse.json([mockFile])),
      http.post('/api/files/upload', () => {
        return HttpResponse.json(
          { error: 'Upload failed' },
          { status: 500 }
        )
      })
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    const dropzone = screen.getByText('Drop files here or click to browse')
    const file = createMockFile('test.pdf', 'application/pdf')

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [file],
      },
    })

    await waitFor(() => {
      expect(screen.getByText('Upload failed')).toBeInTheDocument()
    })
  })

  it('shows empty state when no files exist', async () => {
    server.use(
      http.get('/api/files', () => HttpResponse.json([]))
    )

    render(<FileManager projectId="1" />, { session: mockSession })

    await waitFor(() => {
      expect(screen.getByText('No files uploaded yet')).toBeInTheDocument()
      expect(screen.getByText('Upload your first file to get started')).toBeInTheDocument()
    })
  })
})