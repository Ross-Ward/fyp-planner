describe('Project Management', () => {
  beforeEach(() => {
    cy.loginAsStudent()
  })

  describe('Project Timeline', () => {
    beforeEach(() => {
      cy.visit('/dashboard/timeline')
    })

    it('should display project timeline with tasks', () => {
      cy.get('[data-testid="project-timeline"]').should('be.visible')
      cy.get('[data-testid="timeline-header"]').should('contain', 'Project Timeline')
      cy.get('[data-testid="task-item"]').should('have.length.at.least', 1)
    })

    it('should show task details', () => {
      cy.get('[data-testid="task-item"]').first().within(() => {
        cy.get('[data-testid="task-title"]').should('be.visible')
        cy.get('[data-testid="task-description"]').should('be.visible')
        cy.get('[data-testid="task-status"]').should('be.visible')
        cy.get('[data-testid="task-due-date"]').should('be.visible')
        cy.get('[data-testid="task-priority"]').should('be.visible')
      })
    })

    it('should allow creating new tasks', () => {
      cy.intercept('POST', '/api/tasks', {
        statusCode: 201,
        body: {
          id: 'new-task-1',
          title: 'New Test Task',
          description: 'This is a new test task',
          status: 'TODO',
          priority: 'MEDIUM',
          dueDate: '2024-12-31T23:59:59.999Z'
        }
      }).as('createTask')

      cy.get('[data-testid="add-task-button"]').click()
      cy.get('[data-testid="task-form-modal"]').should('be.visible')
      
      cy.get('[data-testid="task-title-input"]').type('New Test Task')
      cy.get('[data-testid="task-description-input"]').type('This is a new test task')
      cy.get('[data-testid="task-priority-select"]').select('MEDIUM')
      cy.get('[data-testid="task-due-date-input"]').type('2024-12-31')
      cy.get('[data-testid="submit-task-button"]').click()

      cy.wait('@createTask')
      cy.get('[data-testid="task-form-modal"]').should('not.exist')
      cy.get('[data-testid="task-item"]').should('contain', 'New Test Task')
    })

    it('should allow editing existing tasks', () => {
      cy.intercept('PUT', '/api/tasks/*', {
        statusCode: 200,
        body: {
          id: '1',
          title: 'Updated Task Title',
          description: 'Updated description',
          status: 'IN_PROGRESS',
          priority: 'HIGH'
        }
      }).as('updateTask')

      cy.get('[data-testid="task-item"]').first().within(() => {
        cy.get('[data-testid="edit-task-button"]').click()
      })

      cy.get('[data-testid="task-form-modal"]').should('be.visible')
      cy.get('[data-testid="task-title-input"]').clear().type('Updated Task Title')
      cy.get('[data-testid="task-priority-select"]').select('HIGH')
      cy.get('[data-testid="submit-task-button"]').click()

      cy.wait('@updateTask')
      cy.get('[data-testid="task-item"]').should('contain', 'Updated Task Title')
    })

    it('should allow updating task status via drag and drop', () => {
      cy.intercept('PUT', '/api/tasks/*', {
        statusCode: 200,
        body: { id: '1', status: 'COMPLETED' }
      }).as('updateTaskStatus')

      // Simulate drag and drop
      cy.get('[data-testid="task-item"]').first()
        .trigger('dragstart')
      
      cy.get('[data-testid="completed-column"]')
        .trigger('dragover')
        .trigger('drop')

      cy.wait('@updateTaskStatus')
      cy.get('[data-testid="completed-column"]').should('contain', 'Literature Review')
    })

    it('should filter tasks by status', () => {
      cy.get('[data-testid="filter-dropdown"]').click()
      cy.get('[data-testid="filter-completed"]').click()

      cy.get('[data-testid="task-item"]').each(($task) => {
        cy.wrap($task).find('[data-testid="task-status"]').should('contain', 'COMPLETED')
      })
    })

    it('should show progress calculation', () => {
      cy.get('[data-testid="progress-summary"]').should('be.visible')
      cy.get('[data-testid="completed-tasks-count"]').should('be.visible')
      cy.get('[data-testid="total-tasks-count"]').should('be.visible')
      cy.get('[data-testid="progress-percentage"]').should('be.visible')
    })
  })

  describe('File Management', () => {
    beforeEach(() => {
      cy.visit('/dashboard/files')
    })

    it('should display file manager interface', () => {
      cy.get('[data-testid="file-manager"]').should('be.visible')
      cy.get('[data-testid="file-upload-area"]').should('be.visible')
      cy.get('[data-testid="file-list"]').should('be.visible')
    })

    it('should upload files via drag and drop', () => {
      cy.intercept('POST', '/api/files/upload', {
        statusCode: 200,
        body: {
          id: 'file-1',
          filename: 'test-document.txt',
          originalName: 'test-document.txt',
          size: 1024,
          mimeType: 'text/plain'
        }
      }).as('uploadFile')

      cy.get('[data-testid="file-upload-area"]').selectFile('cypress/fixtures/test-document.txt', {
        action: 'drag-drop'
      })

      cy.wait('@uploadFile')
      cy.get('[data-testid="file-item"]').should('contain', 'test-document.txt')
    })

    it('should upload files via file input', () => {
      cy.intercept('POST', '/api/files/upload', {
        statusCode: 200,
        body: {
          id: 'file-2',
          filename: 'uploaded-document.txt',
          originalName: 'uploaded-document.txt',
          size: 2048,
          mimeType: 'text/plain'
        }
      }).as('uploadFile')

      cy.get('[data-testid="file-input"]').selectFile('cypress/fixtures/test-document.txt')

      cy.wait('@uploadFile')
      cy.get('[data-testid="file-item"]').should('contain', 'uploaded-document.txt')
    })

    it('should show upload progress', () => {
      // Mock slow upload
      cy.intercept('POST', '/api/files/upload', (req) => {
        req.reply((res) => {
          res.delay(2000)
          res.send({
            statusCode: 200,
            body: {
              id: 'file-3',
              filename: 'slow-upload.txt',
              originalName: 'slow-upload.txt'
            }
          })
        })
      }).as('slowUpload')

      cy.get('[data-testid="file-input"]').selectFile('cypress/fixtures/test-document.txt')
      
      cy.get('[data-testid="upload-progress"]').should('be.visible')
      cy.get('[data-testid="progress-bar"]').should('be.visible')
      
      cy.wait('@slowUpload')
      cy.get('[data-testid="upload-progress"]').should('not.exist')
    })

    it('should organize files in folders', () => {
      cy.intercept('POST', '/api/folders', {
        statusCode: 201,
        body: { id: 'folder-1', name: 'Documents' }
      }).as('createFolder')

      cy.get('[data-testid="create-folder-button"]').click()
      cy.get('[data-testid="folder-name-input"]').type('Documents')
      cy.get('[data-testid="create-folder-submit"]').click()

      cy.wait('@createFolder')
      cy.get('[data-testid="folder-item"]').should('contain', 'Documents')
    })

    it('should allow file deletion', () => {
      cy.intercept('DELETE', '/api/files/*', {
        statusCode: 200,
        body: { success: true }
      }).as('deleteFile')

      cy.get('[data-testid="file-item"]').first().within(() => {
        cy.get('[data-testid="file-menu-button"]').click()
      })

      cy.get('[data-testid="delete-file-option"]').click()
      cy.get('[data-testid="confirm-delete-button"]').click()

      cy.wait('@deleteFile')
      cy.get('[data-testid="success-message"]').should('contain', 'File deleted successfully')
    })

    it('should validate file types', () => {
      cy.get('[data-testid="file-input"]').selectFile({
        contents: Cypress.Buffer.from('fake executable'),
        fileName: 'malicious.exe',
        mimeType: 'application/x-executable'
      })

      cy.get('[data-testid="error-message"]').should('contain', 'File type not allowed')
    })

    it('should validate file size', () => {
      // Create a large file buffer
      const largeContent = 'x'.repeat(100 * 1024 * 1024) // 100MB
      
      cy.get('[data-testid="file-input"]').selectFile({
        contents: Cypress.Buffer.from(largeContent),
        fileName: 'large-file.txt',
        mimeType: 'text/plain'
      })

      cy.get('[data-testid="error-message"]').should('contain', 'File too large')
    })
  })

  describe('Submissions', () => {
    beforeEach(() => {
      cy.visit('/dashboard/submissions')
    })

    it('should display submission manager', () => {
      cy.get('[data-testid="submission-manager"]').should('be.visible')
      cy.get('[data-testid="create-submission-button"]').should('be.visible')
      cy.get('[data-testid="submission-list"]').should('be.visible')
    })

    it('should create new submission', () => {
      cy.intercept('POST', '/api/submissions', {
        statusCode: 201,
        body: {
          id: 'submission-1',
          title: 'Literature Review Submission',
          description: 'My literature review submission',
          status: 'SUBMITTED'
        }
      }).as('createSubmission')

      cy.get('[data-testid="create-submission-button"]').click()
      cy.get('[data-testid="submission-form"]').should('be.visible')

      cy.get('[data-testid="submission-title-input"]').type('Literature Review Submission')
      cy.get('[data-testid="submission-description-input"]').type('My literature review submission')
      cy.get('[data-testid="submission-files-input"]').selectFile('cypress/fixtures/test-document.txt')
      cy.get('[data-testid="submit-submission-button"]').click()

      cy.wait('@createSubmission')
      cy.get('[data-testid="submission-item"]').should('contain', 'Literature Review Submission')
    })

    it('should show submission history', () => {
      cy.get('[data-testid="submission-item"]').should('have.length.at.least', 1)
      
      cy.get('[data-testid="submission-item"]').first().within(() => {
        cy.get('[data-testid="submission-title"]').should('be.visible')
        cy.get('[data-testid="submission-status"]').should('be.visible')
        cy.get('[data-testid="submission-date"]').should('be.visible')
        cy.get('[data-testid="submission-grade"]').should('be.visible')
      })
    })

    it('should view submission feedback', () => {
      cy.get('[data-testid="submission-item"]').first().within(() => {
        cy.get('[data-testid="view-feedback-button"]').click()
      })

      cy.get('[data-testid="feedback-modal"]').should('be.visible')
      cy.get('[data-testid="feedback-content"]').should('be.visible')
      cy.get('[data-testid="feedback-grade"]').should('be.visible')
    })
  })
})