/// <reference types="cypress" />

describe('Complete Lecturer Workflow', () => {
  beforeEach(() => {
    // Reset database state
    cy.task('db:seed')
    cy.visit('/')
  })

  it('should complete full lecturer supervision lifecycle', () => {
    // 1. Login as lecturer
    cy.loginAsLecturer()
    cy.url().should('include', '/dashboard')
    cy.get('[data-testid="lecturer-dashboard"]').should('be.visible')

    // 2. Student Management and Assignment
    cy.visit('/dashboard/students')
    cy.get('[data-testid="assign-student-button"]').click()
    cy.get('[data-testid="student-search"]').type('John Doe')
    cy.get('[data-testid="student-result"]').first().click()
    cy.get('[data-testid="assign-button"]').click()

    // Verify student assignment
    cy.get('[data-testid="supervised-student"]').should('contain', 'John Doe')
    cy.get('[data-testid="student-status"]').should('contain', 'Active')

    // 3. Project Review and Approval
    cy.get('[data-testid="student-card"]').first().click()
    cy.get('[data-testid="project-details"]').should('be.visible')
    cy.get('[data-testid="project-title"]').should('contain', 'AI-Powered Learning Platform')

    // Review project proposal
    cy.get('[data-testid="review-project-button"]').click()
    cy.get('[data-testid="approval-status-select"]').select('Approved')
    cy.get('[data-testid="review-comments"]').type('Excellent project proposal. The scope is appropriate and the methodology is sound. Please proceed with the literature review phase.')
    cy.get('[data-testid="submit-review-button"]').click()

    // Verify project approval
    cy.get('[data-testid="project-status"]').should('contain', 'Approved')
    cy.get('[data-testid="approval-date"]').should('be.visible')

    // 4. Submission Review and Grading
    cy.visit('/dashboard/submissions')
    cy.get('[data-testid="pending-submissions"]').should('be.visible')
    cy.get('[data-testid="submission-item"]').first().click()

    // Open grading interface
    cy.get('[data-testid="grade-submission-button"]').click()
    cy.get('[data-testid="grading-interface"]').should('be.visible')

    // Create and apply rubric
    cy.get('[data-testid="create-rubric-button"]').click()
    cy.get('[data-testid="rubric-name"]').type('Literature Review Rubric')
    
    // Add rubric criteria
    cy.get('[data-testid="add-criteria-button"]').click()
    cy.get('[data-testid="criteria-name"]').type('Comprehensiveness')
    cy.get('[data-testid="criteria-weight"]').type('30')
    cy.get('[data-testid="criteria-description"]').type('Coverage of relevant literature and sources')
    
    cy.get('[data-testid="add-criteria-button"]').click()
    cy.get('[data-testid="criteria-name"]').last().type('Critical Analysis')
    cy.get('[data-testid="criteria-weight"]').last().type('40')
    cy.get('[data-testid="criteria-description"]').last().type('Quality of analysis and synthesis')
    
    cy.get('[data-testid="add-criteria-button"]').click()
    cy.get('[data-testid="criteria-name"]').last().type('Writing Quality')
    cy.get('[data-testid="criteria-weight"]').last().type('30')
    cy.get('[data-testid="criteria-description"]').last().type('Clarity, organization, and academic writing standards')
    
    cy.get('[data-testid="save-rubric-button"]').click()

    // Apply grades using rubric
    cy.get('[data-testid="criteria-score"]').first().select('8') // Comprehensiveness: 8/10
    cy.get('[data-testid="criteria-score"]').eq(1).select('7') // Critical Analysis: 7/10
    cy.get('[data-testid="criteria-score"]').last().select('9') // Writing Quality: 9/10

    // Add detailed feedback
    cy.get('[data-testid="feedback-editor"]').type('Excellent work on the literature review. Your coverage of the topic is comprehensive and you have identified key themes effectively. The critical analysis could be strengthened by comparing methodologies across studies. The writing is clear and well-organized.')

    // Add inline annotations
    cy.get('[data-testid="document-viewer"]').should('be.visible')
    cy.get('[data-testid="annotation-tool"]').click()
    cy.get('[data-testid="document-text"]').first().click()
    cy.get('[data-testid="annotation-input"]').type('Good introduction to the topic')
    cy.get('[data-testid="save-annotation-button"]').click()

    // Submit grade
    cy.get('[data-testid="submit-grade-button"]').click()
    cy.get('[data-testid="grade-confirmation"]').should('contain', 'Grade submitted successfully')

    // 5. Meeting Scheduling and Management
    cy.visit('/dashboard/calendar')
    cy.get('[data-testid="schedule-meeting-button"]').click()
    cy.get('[data-testid="meeting-title-input"]').type('Literature Review Discussion')
    cy.get('[data-testid="meeting-description-input"]').type('Discuss feedback on literature review and plan next phase')
    cy.get('[data-testid="student-select"]').select('John Doe')
    cy.get('[data-testid="meeting-date-input"]').type('2024-03-25')
    cy.get('[data-testid="meeting-time-input"]').type('10:00')
    cy.get('[data-testid="meeting-duration-select"]').select('60')
    cy.get('[data-testid="create-meeting-button"]').click()

    // Verify meeting created
    cy.get('[data-testid="calendar-event"]').should('contain', 'Literature Review Discussion')

    // Approve student meeting request
    cy.get('[data-testid="meeting-requests"]').should('be.visible')
    cy.get('[data-testid="meeting-request-item"]').first().click()
    cy.get('[data-testid="approve-meeting-button"]').click()
    cy.get('[data-testid="approval-message"]').type('Approved. Looking forward to our discussion.')
    cy.get('[data-testid="confirm-approval-button"]').click()

    // 6. Communication and Feedback
    cy.visit('/dashboard/chat')
    cy.get('[data-testid="student-conversation"]').first().click()
    cy.get('[data-testid="message-input"]').type('Hi John, I have reviewed your literature review submission. Overall, excellent work! I have provided detailed feedback in the grading system. Please review my comments and let me know if you have any questions.')
    cy.get('[data-testid="send-message-button"]').click()

    // Send audio feedback
    cy.get('[data-testid="audio-message-button"]').click()
    cy.get('[data-testid="record-button"]').click()
    cy.wait(3000) // Simulate recording
    cy.get('[data-testid="stop-recording-button"]').click()
    cy.get('[data-testid="send-audio-button"]').click()

    // Verify messages sent
    cy.get('[data-testid="message-item"]').should('contain', 'I have reviewed your literature review')
    cy.get('[data-testid="audio-message"]').should('be.visible')

    // 7. Analytics and Progress Monitoring
    cy.visit('/dashboard/analytics')
    cy.get('[data-testid="supervision-analytics"]').should('be.visible')

    // Check student progress metrics
    cy.get('[data-testid="student-progress-chart"]').should('be.visible')
    cy.get('[data-testid="completion-rate"]').should('contain', '%')
    cy.get('[data-testid="average-grade"]').should('be.visible')

    // View detailed student analytics
    cy.get('[data-testid="student-analytics-button"]').first().click()
    cy.get('[data-testid="engagement-metrics"]').should('be.visible')
    cy.get('[data-testid="time-on-task"]').should('be.visible')
    cy.get('[data-testid="submission-frequency"]').should('be.visible')

    // Generate supervision report
    cy.get('[data-testid="generate-report-button"]').click()
    cy.get('[data-testid="report-type-select"]').select('Monthly Progress Report')
    cy.get('[data-testid="report-period-start"]').type('2024-03-01')
    cy.get('[data-testid="report-period-end"]').type('2024-03-31')
    cy.get('[data-testid="generate-button"]').click()

    // Verify report generation
    cy.get('[data-testid="report-status"]').should('contain', 'Generated successfully')
    cy.get('[data-testid="download-report-button"]').should('be.visible')

    // 8. Collaborative Review Process
    cy.visit('/dashboard/collaborative-review')
    cy.get('[data-testid="create-review-session-button"]').click()
    cy.get('[data-testid="review-title"]').type('Literature Review Peer Assessment')
    cy.get('[data-testid="review-description"]').type('Collaborative review of literature review methodology')
    cy.get('[data-testid="invite-reviewers-button"]').click()
    cy.get('[data-testid="reviewer-search"]').type('Dr. Smith')
    cy.get('[data-testid="reviewer-result"]').first().click()
    cy.get('[data-testid="add-reviewer-button"]').click()
    cy.get('[data-testid="create-review-button"]').click()

    // Verify collaborative review created
    cy.get('[data-testid="review-session"]').should('contain', 'Literature Review Peer Assessment')

    // 9. Research Guidance and Citation Review
    cy.visit('/dashboard/students/john-doe/research')
    cy.get('[data-testid="citation-review"]').should('be.visible')
    cy.get('[data-testid="citation-item"]').first().click()
    cy.get('[data-testid="citation-feedback"]').type('Good source. Consider also looking at the 2024 update of this study.')
    cy.get('[data-testid="citation-rating-select"]').select('Excellent')
    cy.get('[data-testid="save-citation-feedback-button"]').click()

    // Suggest additional resources
    cy.get('[data-testid="suggest-resource-button"]').click()
    cy.get('[data-testid="resource-title"]').type('Deep Learning in Education: A Comprehensive Survey')
    cy.get('[data-testid="resource-url"]').type('https://example.com/deep-learning-education')
    cy.get('[data-testid="resource-description"]').type('Comprehensive survey covering recent advances in deep learning applications for educational technology')
    cy.get('[data-testid="suggest-button"]').click()

    // 10. Performance and Quality Assurance
    cy.visit('/dashboard')
    
    // Check supervision workload
    cy.get('[data-testid="workload-indicator"]').should('be.visible')
    cy.get('[data-testid="supervised-students-count"]').should('contain', '1')
    cy.get('[data-testid="pending-reviews-count"]').should('be.visible')

    // Test mobile responsiveness
    cy.testResponsive()

    // Test accessibility
    cy.checkA11y()

    // Performance check
    cy.window().then((win) => {
      const performance = win.performance
      const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
      
      const loadTime = navigationTiming.loadEventEnd - navigationTiming.navigationStart
      expect(loadTime).to.be.lessThan(5000)
    })
  })

  it('should handle bulk operations efficiently', () => {
    cy.loginAsLecturer()
    
    // Bulk grade submissions
    cy.visit('/dashboard/submissions')
    cy.get('[data-testid="bulk-actions-button"]').click()
    cy.get('[data-testid="select-all-checkbox"]').check()
    cy.get('[data-testid="bulk-grade-button"]').click()
    
    // Apply bulk feedback template
    cy.get('[data-testid="feedback-template-select"]').select('Standard Literature Review Feedback')
    cy.get('[data-testid="apply-template-button"]').click()
    
    // Verify bulk operation
    cy.get('[data-testid="bulk-operation-status"]').should('contain', 'Applied to 5 submissions')

    // Bulk meeting scheduling
    cy.visit('/dashboard/calendar')
    cy.get('[data-testid="bulk-schedule-button"]').click()
    cy.get('[data-testid="meeting-template-select"]').select('Weekly Check-in')
    cy.get('[data-testid="select-students"]').check()
    cy.get('[data-testid="schedule-bulk-meetings-button"]').click()
    
    cy.get('[data-testid="bulk-schedule-status"]').should('contain', 'Scheduled 3 meetings')
  })

  it('should provide effective supervision insights', () => {
    cy.loginAsLecturer()
    cy.visit('/dashboard/analytics')
    
    // Check supervision effectiveness metrics
    cy.get('[data-testid="effectiveness-score"]').should('be.visible')
    cy.get('[data-testid="student-satisfaction"]').should('be.visible')
    cy.get('[data-testid="completion-rate"]').should('be.visible')
    
    // View recommendations
    cy.get('[data-testid="ai-recommendations"]').should('be.visible')
    cy.get('[data-testid="recommendation-item"]').should('contain', 'Consider')
    
    // Export analytics data
    cy.get('[data-testid="export-analytics-button"]').click()
    cy.get('[data-testid="export-format-select"]').select('PDF')
    cy.get('[data-testid="export-button"]').click()
    
    cy.get('[data-testid="export-status"]').should('contain', 'Export completed')
  })
})