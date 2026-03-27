/// <reference types="cypress" />

describe('Complete Student Workflow', () => {
  beforeEach(() => {
    // Reset database state
    cy.task('db:seed')
    cy.visit('/')
  })

  it('should complete full student project lifecycle', () => {
    // 1. Registration and Profile Setup
    cy.visit('/auth/signup')
    cy.get('[data-testid="role-select"]').select('student')
    cy.get('[data-testid="email-input"]').type('newstudent@example.com')
    cy.get('[data-testid="password-input"]').type('SecurePass123!')
    cy.get('[data-testid="confirm-password-input"]').type('SecurePass123!')
    cy.get('[data-testid="first-name-input"]').type('John')
    cy.get('[data-testid="last-name-input"]').type('Doe')
    cy.get('[data-testid="signup-button"]').click()

    // Complete profile setup
    cy.url().should('include', '/auth/welcome')
    cy.get('[data-testid="student-number-input"]').type('S12345678')
    cy.get('[data-testid="program-select"]').select('Computer Science')
    cy.get('[data-testid="year-select"]').select('4')
    cy.get('[data-testid="department-select"]').select('Engineering')
    cy.get('[data-testid="complete-profile-button"]').click()

    // 2. Dashboard Access and Navigation
    cy.url().should('include', '/dashboard')
    cy.get('[data-testid="student-dashboard"]').should('be.visible')
    cy.get('[data-testid="welcome-message"]').should('contain', 'John')

    // 3. Project Creation
    cy.get('[data-testid="create-project-button"]').click()
    cy.get('[data-testid="project-title-input"]').type('AI-Powered Learning Platform')
    cy.get('[data-testid="project-description-input"]').type('A comprehensive platform for personalized learning using machine learning algorithms')
    cy.get('[data-testid="project-category-select"]').select('Software Development')
    cy.get('[data-testid="expected-completion-date"]').type('2024-12-15')
    cy.get('[data-testid="submit-project-button"]').click()

    // Verify project creation
    cy.get('[data-testid="project-card"]').should('contain', 'AI-Powered Learning Platform')
    cy.get('[data-testid="project-progress"]').should('contain', '0%')

    // 4. Task Management
    cy.get('[data-testid="project-card"]').click()
    cy.url().should('include', '/dashboard/timeline')

    // Create first milestone
    cy.get('[data-testid="add-task-button"]').click()
    cy.get('[data-testid="task-title-input"]').type('Literature Review')
    cy.get('[data-testid="task-description-input"]').type('Comprehensive review of existing AI learning platforms')
    cy.get('[data-testid="task-priority-select"]').select('High')
    cy.get('[data-testid="task-due-date"]').type('2024-03-15')
    cy.get('[data-testid="create-task-button"]').click()

    // Create second task
    cy.get('[data-testid="add-task-button"]').click()
    cy.get('[data-testid="task-title-input"]').type('System Architecture Design')
    cy.get('[data-testid="task-description-input"]').type('Design the overall system architecture and technology stack')
    cy.get('[data-testid="task-priority-select"]').select('High')
    cy.get('[data-testid="task-due-date"]').type('2024-04-30')
    cy.get('[data-testid="create-task-button"]').click()

    // Verify tasks are created
    cy.get('[data-testid="task-item"]').should('have.length', 2)
    cy.get('[data-testid="task-item"]').first().should('contain', 'Literature Review')

    // 5. File Upload and Management
    cy.visit('/dashboard/files')
    cy.get('[data-testid="upload-button"]').click()
    
    // Upload research document
    cy.fixture('sample-research.pdf', 'base64').then(fileContent => {
      cy.get('[data-testid="file-input"]').selectFile({
        contents: Cypress.Buffer.from(fileContent, 'base64'),
        fileName: 'literature-review.pdf',
        mimeType: 'application/pdf'
      }, { force: true })
    })

    cy.get('[data-testid="file-category-select"]').select('Research')
    cy.get('[data-testid="file-description-input"]').type('Initial literature review findings')
    cy.get('[data-testid="upload-submit-button"]').click()

    // Verify file upload
    cy.get('[data-testid="file-item"]').should('contain', 'literature-review.pdf')
    cy.get('[data-testid="upload-progress"]').should('not.exist')

    // 6. Communication with Lecturer
    cy.visit('/dashboard/chat')
    cy.get('[data-testid="lecturer-chat"]').click()
    cy.get('[data-testid="message-input"]').type('Hello Professor, I have uploaded my initial literature review. Could you please provide feedback?')
    cy.get('[data-testid="send-message-button"]').click()

    // Verify message sent
    cy.get('[data-testid="message-item"]').should('contain', 'Hello Professor')
    cy.get('[data-testid="message-status"]').should('contain', 'Sent')

    // 7. Submission Creation
    cy.visit('/dashboard/submissions')
    cy.get('[data-testid="create-submission-button"]').click()
    cy.get('[data-testid="submission-title-input"]').type('Literature Review Submission')
    cy.get('[data-testid="submission-description-input"]').type('Comprehensive review of 50+ research papers on AI in education')
    
    // Attach files to submission
    cy.get('[data-testid="attach-files-button"]').click()
    cy.get('[data-testid="file-selector"]').check() // Select uploaded file
    cy.get('[data-testid="confirm-attachment-button"]').click()
    
    cy.get('[data-testid="submit-submission-button"]').click()

    // Verify submission created
    cy.get('[data-testid="submission-item"]').should('contain', 'Literature Review Submission')
    cy.get('[data-testid="submission-status"]').should('contain', 'Submitted')

    // 8. Calendar and Meeting Management
    cy.visit('/dashboard/calendar')
    cy.get('[data-testid="schedule-meeting-button"]').click()
    cy.get('[data-testid="meeting-title-input"]').type('Project Progress Discussion')
    cy.get('[data-testid="meeting-description-input"]').type('Discuss literature review findings and next steps')
    cy.get('[data-testid="meeting-date-input"]').type('2024-03-20')
    cy.get('[data-testid="meeting-time-input"]').type('14:00')
    cy.get('[data-testid="meeting-duration-select"]').select('60')
    cy.get('[data-testid="request-meeting-button"]').click()

    // Verify meeting request
    cy.get('[data-testid="meeting-request"]').should('contain', 'Project Progress Discussion')
    cy.get('[data-testid="meeting-status"]').should('contain', 'Pending')

    // 9. Research Tools Usage
    cy.visit('/dashboard/research')
    cy.get('[data-testid="add-citation-button"]').click()
    cy.get('[data-testid="citation-type-select"]').select('Journal Article')
    cy.get('[data-testid="citation-title-input"]').type('Machine Learning in Educational Technology: A Systematic Review')
    cy.get('[data-testid="citation-authors-input"]').type('Smith, J., Johnson, A., Brown, M.')
    cy.get('[data-testid="citation-journal-input"]').type('Journal of Educational Technology')
    cy.get('[data-testid="citation-year-input"]').type('2023')
    cy.get('[data-testid="citation-pages-input"]').type('45-67')
    cy.get('[data-testid="save-citation-button"]').click()

    // Verify citation added
    cy.get('[data-testid="citation-item"]').should('contain', 'Machine Learning in Educational Technology')

    // 10. Progress Tracking and Analytics
    cy.visit('/dashboard')
    
    // Mark first task as completed
    cy.get('[data-testid="task-item"]').first().find('[data-testid="task-checkbox"]').check()
    cy.get('[data-testid="mark-complete-button"]').click()

    // Verify progress update
    cy.get('[data-testid="project-progress"]').should('contain', '50%')
    cy.get('[data-testid="completed-tasks"]').should('contain', '1 of 2')

    // Check analytics
    cy.get('[data-testid="analytics-widget"]').should('be.visible')
    cy.get('[data-testid="time-spent"]').should('contain', 'hours')
    cy.get('[data-testid="productivity-score"]').should('be.visible')

    // 11. Mobile Responsiveness Test
    cy.testResponsive()

    // 12. Accessibility Check
    cy.checkA11y()

    // 13. Performance Verification
    cy.window().then((win) => {
      const performance = win.performance
      const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
      
      // Check page load time
      const loadTime = navigationTiming.loadEventEnd - navigationTiming.navigationStart
      expect(loadTime).to.be.lessThan(5000) // 5 seconds max
      
      // Check First Contentful Paint
      const paintEntries = performance.getEntriesByType('paint')
      const fcp = paintEntries.find(entry => entry.name === 'first-contentful-paint')
      if (fcp) {
        expect(fcp.startTime).to.be.lessThan(2000) // 2 seconds max
      }
    })
  })

  it('should handle error scenarios gracefully', () => {
    cy.loginAsStudent()

    // Test network failure handling
    cy.intercept('POST', '/api/projects', { forceNetworkError: true }).as('networkError')
    
    cy.get('[data-testid="create-project-button"]').click()
    cy.get('[data-testid="project-title-input"]').type('Test Project')
    cy.get('[data-testid="project-description-input"]').type('Test Description')
    cy.get('[data-testid="submit-project-button"]').click()

    // Verify error handling
    cy.get('[data-testid="error-message"]').should('contain', 'Network error')
    cy.get('[data-testid="retry-button"]').should('be.visible')

    // Test form validation
    cy.get('[data-testid="create-project-button"]').click()
    cy.get('[data-testid="submit-project-button"]').click()
    cy.get('[data-testid="validation-error"]').should('contain', 'Title is required')

    // Test file upload size limit
    cy.visit('/dashboard/files')
    cy.get('[data-testid="upload-button"]').click()
    
    // Simulate large file
    const largeFile = new File(['x'.repeat(50 * 1024 * 1024)], 'large-file.pdf', { type: 'application/pdf' })
    cy.get('[data-testid="file-input"]').selectFile(largeFile, { force: true })
    cy.get('[data-testid="upload-submit-button"]').click()
    
    cy.get('[data-testid="error-message"]').should('contain', 'File size exceeds limit')
  })

  it('should maintain data consistency across sessions', () => {
    cy.loginAsStudent()
    
    // Create project
    cy.createProject('Session Test Project', 'Testing session persistence')
    
    // Logout and login again
    cy.get('[data-testid="user-menu"]').click()
    cy.get('[data-testid="logout-button"]').click()
    
    cy.loginAsStudent()
    
    // Verify project persists
    cy.get('[data-testid="project-card"]').should('contain', 'Session Test Project')
    
    // Test auto-save functionality
    cy.get('[data-testid="project-card"]').click()
    cy.get('[data-testid="add-task-button"]').click()
    cy.get('[data-testid="task-title-input"]').type('Auto-save Test Task')
    
    // Wait for auto-save
    cy.wait(3000)
    cy.get('[data-testid="auto-save-indicator"]').should('contain', 'Saved')
    
    // Refresh page
    cy.reload()
    
    // Verify auto-saved data
    cy.get('[data-testid="task-title-input"]').should('have.value', 'Auto-save Test Task')
  })
})