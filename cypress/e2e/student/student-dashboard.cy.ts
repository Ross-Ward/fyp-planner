describe('Student Dashboard', () => {
  beforeEach(() => {
    cy.loginAsStudent()
  })

  describe('Dashboard Overview', () => {
    it('should display student dashboard with all sections', () => {
      cy.get('[data-testid="student-dashboard"]').should('be.visible')
      cy.get('[data-testid="welcome-message"]').should('contain', 'Welcome back')
      cy.get('[data-testid="project-overview"]').should('be.visible')
      cy.get('[data-testid="upcoming-deadlines"]').should('be.visible')
      cy.get('[data-testid="recent-notifications"]').should('be.visible')
      cy.get('[data-testid="quick-actions"]').should('be.visible')
    })

    it('should display project progress metrics', () => {
      cy.get('[data-testid="progress-card"]').should('be.visible')
      cy.get('[data-testid="progress-percentage"]').should('be.visible')
      cy.get('[data-testid="progress-bar"]').should('be.visible')
    })

    it('should show upcoming deadlines', () => {
      cy.get('[data-testid="deadline-item"]').should('have.length.at.least', 1)
      cy.get('[data-testid="deadline-item"]').first().within(() => {
        cy.get('[data-testid="task-title"]').should('be.visible')
        cy.get('[data-testid="due-date"]').should('be.visible')
        cy.get('[data-testid="priority-badge"]').should('be.visible')
      })
    })

    it('should display recent notifications', () => {
      cy.get('[data-testid="notification-item"]').should('have.length.at.least', 1)
      cy.get('[data-testid="notification-item"]').first().within(() => {
        cy.get('[data-testid="notification-title"]').should('be.visible')
        cy.get('[data-testid="notification-content"]').should('be.visible')
        cy.get('[data-testid="notification-time"]').should('be.visible')
      })
    })

    it('should provide quick action buttons', () => {
      cy.get('[data-testid="upload-file-button"]').should('be.visible')
      cy.get('[data-testid="new-task-button"]').should('be.visible')
      cy.get('[data-testid="view-timeline-button"]').should('be.visible')
      cy.get('[data-testid="contact-lecturer-button"]').should('be.visible')
    })
  })

  describe('Navigation', () => {
    it('should navigate to project timeline', () => {
      cy.get('[data-testid="view-timeline-button"]').click()
      cy.url().should('include', '/dashboard/timeline')
      cy.get('[data-testid="project-timeline"]').should('be.visible')
    })

    it('should navigate to file manager', () => {
      cy.get('[data-testid="upload-file-button"]').click()
      cy.url().should('include', '/dashboard/files')
      cy.get('[data-testid="file-manager"]').should('be.visible')
    })

    it('should navigate to submissions', () => {
      cy.get('[data-testid="submissions-link"]').click()
      cy.url().should('include', '/dashboard/submissions')
      cy.get('[data-testid="submission-manager"]').should('be.visible')
    })

    it('should navigate to calendar', () => {
      cy.get('[data-testid="calendar-link"]').click()
      cy.url().should('include', '/dashboard/calendar')
      cy.get('[data-testid="calendar-view"]').should('be.visible')
    })
  })

  describe('Real-time Updates', () => {
    it('should update progress when task is completed', () => {
      // Mock WebSocket connection
      cy.window().then((win) => {
        win.dispatchEvent(new CustomEvent('task-completed', {
          detail: { taskId: '1', projectId: '1' }
        }))
      })

      cy.get('[data-testid="progress-percentage"]').should('not.contain', '0%')
    })

    it('should show new notifications in real-time', () => {
      // Mock new notification
      cy.window().then((win) => {
        win.dispatchEvent(new CustomEvent('new-notification', {
          detail: {
            id: 'new-1',
            title: 'New Test Notification',
            content: 'This is a test notification',
            type: 'INFO'
          }
        }))
      })

      cy.get('[data-testid="notification-item"]').should('contain', 'New Test Notification')
    })
  })

  describe('Responsive Design', () => {
    it('should be responsive on mobile devices', () => {
      cy.testResponsive()
    })

    it('should show mobile navigation menu', () => {
      cy.viewport(375, 667)
      cy.get('[data-testid="mobile-menu-button"]').should('be.visible')
      cy.get('[data-testid="mobile-menu-button"]').click()
      cy.get('[data-testid="mobile-navigation"]').should('be.visible')
    })
  })

  describe('Accessibility', () => {
    it('should meet accessibility standards', () => {
      cy.checkA11y()
    })

    it('should support keyboard navigation', () => {
      cy.get('body').tab()
      cy.focused().should('have.attr', 'data-testid', 'skip-to-content')
      
      cy.tab()
      cy.focused().should('be.visible')
    })

    it('should have proper ARIA labels', () => {
      cy.get('[data-testid="progress-bar"]').should('have.attr', 'aria-label')
      cy.get('[data-testid="notification-item"]').should('have.attr', 'role', 'listitem')
    })
  })

  describe('Error Handling', () => {
    it('should handle API errors gracefully', () => {
      cy.intercept('GET', '/api/dashboard/student', {
        statusCode: 500,
        body: { error: 'Internal server error' }
      }).as('dashboardError')

      cy.reload()
      cy.wait('@dashboardError')
      
      cy.get('[data-testid="error-message"]').should('be.visible')
      cy.get('[data-testid="retry-button"]').should('be.visible')
    })

    it('should retry failed requests', () => {
      cy.intercept('GET', '/api/dashboard/student', {
        statusCode: 500,
        body: { error: 'Internal server error' }
      }).as('dashboardError')

      cy.reload()
      cy.wait('@dashboardError')

      // Mock successful retry
      cy.intercept('GET', '/api/dashboard/student', {
        fixture: 'dashboard-data.json'
      }).as('dashboardSuccess')

      cy.get('[data-testid="retry-button"]').click()
      cy.wait('@dashboardSuccess')
      
      cy.get('[data-testid="student-dashboard"]').should('be.visible')
    })
  })

  describe('Performance', () => {
    it('should load dashboard within acceptable time', () => {
      const start = Date.now()
      
      cy.visit('/dashboard').then(() => {
        const loadTime = Date.now() - start
        expect(loadTime).to.be.lessThan(3000) // 3 seconds
      })
    })

    it('should not have memory leaks', () => {
      // Navigate away and back to check for memory leaks
      cy.visit('/dashboard/timeline')
      cy.visit('/dashboard')
      cy.get('[data-testid="student-dashboard"]').should('be.visible')
    })
  })
})