/// <reference types="cypress" />

describe('Cross-Browser Compatibility', () => {
  const browsers = ['chrome', 'firefox', 'edge']
  
  beforeEach(() => {
    cy.task('db:seed')
  })

  browsers.forEach(browser => {
    describe(`${browser.toUpperCase()} Browser Tests`, () => {
      beforeEach(() => {
        cy.task('setBrowserConfig', browser)
      })

      it('should render UI components correctly', () => {
        cy.visit('/')
        
        // Test landing page rendering
        cy.get('[data-testid="hero-section"]').should('be.visible')
        cy.get('[data-testid="navigation-menu"]').should('be.visible')
        cy.get('[data-testid="cta-button"]').should('be.visible')
        
        // Test responsive navigation
        cy.viewport(768, 1024) // Tablet view
        cy.get('[data-testid="mobile-menu-button"]').should('be.visible')
        cy.get('[data-testid="mobile-menu-button"]').click()
        cy.get('[data-testid="mobile-navigation"]').should('be.visible')
        
        // Test form elements
        cy.visit('/auth/signin')
        cy.get('[data-testid="email-input"]').should('be.visible').and('be.enabled')
        cy.get('[data-testid="password-input"]').should('be.visible').and('be.enabled')
        cy.get('[data-testid="signin-button"]').should('be.visible').and('be.enabled')
        
        // Test CSS Grid and Flexbox layouts
        cy.loginAsStudent()
        cy.get('[data-testid="dashboard-grid"]').should('be.visible')
        cy.get('[data-testid="widget-container"]').should('have.css', 'display', 'flex')
      })

      it('should handle JavaScript features correctly', () => {
        cy.loginAsStudent()
        
        // Test ES6+ features
        cy.window().then((win) => {
          // Test Promise support
          expect(win.Promise).to.exist
          
          // Test async/await support
          expect(win.eval('(async () => true)()')).to.be.instanceOf(win.Promise)
          
          // Test arrow functions
          expect(win.eval('(() => true)()')).to.be.true
          
          // Test template literals
          expect(win.eval('`test ${1 + 1}`')).to.equal('test 2')
        })
        
        // Test modern DOM APIs
        cy.window().then((win) => {
          expect(win.fetch).to.exist
          expect(win.IntersectionObserver).to.exist
          expect(win.ResizeObserver).to.exist
        })
        
        // Test WebSocket support
        cy.get('[data-testid="chat-interface"]').should('be.visible')
        cy.window().then((win) => {
          expect(win.WebSocket).to.exist
        })
      })

      it('should handle file operations correctly', () => {
        cy.loginAsStudent()
        cy.visit('/dashboard/files')
        
        // Test file upload
        cy.get('[data-testid="upload-button"]').click()
        cy.fixture('sample-document.pdf', 'base64').then(fileContent => {
          cy.get('[data-testid="file-input"]').selectFile({
            contents: Cypress.Buffer.from(fileContent, 'base64'),
            fileName: 'test-document.pdf',
            mimeType: 'application/pdf'
          }, { force: true })
        })
        
        cy.get('[data-testid="upload-submit-button"]').click()
        cy.get('[data-testid="upload-progress"]').should('be.visible')
        cy.get('[data-testid="file-item"]', { timeout: 10000 }).should('contain', 'test-document.pdf')
        
        // Test file download
        cy.get('[data-testid="download-button"]').first().click()
        cy.readFile('cypress/downloads/test-document.pdf').should('exist')
      })

      it('should handle real-time features correctly', () => {
        // Test WebSocket connections
        cy.loginAsStudent()
        cy.visit('/dashboard/chat')
        
        // Verify WebSocket connection
        cy.window().then((win) => {
          cy.wrap(win).its('socket').should('exist')
          cy.wrap(win).its('socket.connected').should('be.true')
        })
        
        // Test real-time messaging
        cy.get('[data-testid="message-input"]').type('Test message for browser compatibility')
        cy.get('[data-testid="send-message-button"]').click()
        
        cy.get('[data-testid="message-item"]').should('contain', 'Test message for browser compatibility')
        cy.get('[data-testid="message-status"]').should('contain', 'Sent')
        
        // Test typing indicators
        cy.get('[data-testid="message-input"]').type('Typing test...')
        cy.get('[data-testid="typing-indicator"]').should('be.visible')
      })

      it('should handle media queries and responsive design', () => {
        const viewports = [
          { width: 320, height: 568, name: 'mobile-small' },
          { width: 375, height: 667, name: 'mobile-medium' },
          { width: 768, height: 1024, name: 'tablet' },
          { width: 1024, height: 768, name: 'desktop-small' },
          { width: 1440, height: 900, name: 'desktop-large' }
        ]
        
        cy.loginAsStudent()
        
        viewports.forEach(viewport => {
          cy.viewport(viewport.width, viewport.height)
          cy.wait(500)
          
          // Test navigation responsiveness
          if (viewport.width < 768) {
            cy.get('[data-testid="mobile-menu-button"]').should('be.visible')
            cy.get('[data-testid="desktop-navigation"]').should('not.be.visible')
          } else {
            cy.get('[data-testid="desktop-navigation"]').should('be.visible')
            cy.get('[data-testid="mobile-menu-button"]').should('not.be.visible')
          }
          
          // Test grid layouts
          cy.get('[data-testid="dashboard-grid"]').should('be.visible')
          
          // Test that content doesn't overflow
          cy.document().then((doc) => {
            expect(doc.documentElement.scrollWidth).to.be.at.most(viewport.width + 20) // Allow small margin
          })
        })
      })

      it('should handle form validation consistently', () => {
        cy.visit('/auth/signup')
        
        // Test HTML5 validation
        cy.get('[data-testid="email-input"]').type('invalid-email')
        cy.get('[data-testid="signup-button"]').click()
        
        cy.get('[data-testid="email-input"]').then(($input) => {
          expect($input[0].validity.valid).to.be.false
          expect($input[0].validationMessage).to.contain('email')
        })
        
        // Test custom validation
        cy.get('[data-testid="email-input"]').clear().type('valid@example.com')
        cy.get('[data-testid="password-input"]').type('weak')
        cy.get('[data-testid="signup-button"]').click()
        
        cy.get('[data-testid="password-error"]').should('contain', 'Password must be at least 8 characters')
        
        // Test successful validation
        cy.get('[data-testid="password-input"]').clear().type('StrongPassword123!')
        cy.get('[data-testid="confirm-password-input"]').type('StrongPassword123!')
        cy.get('[data-testid="first-name-input"]').type('John')
        cy.get('[data-testid="last-name-input"]').type('Doe')
        cy.get('[data-testid="role-select"]').select('student')
        
        cy.get('[data-testid="signup-button"]').click()
        cy.url().should('include', '/auth/welcome')
      })

      it('should handle CSS animations and transitions', () => {
        cy.loginAsStudent()
        
        // Test modal animations
        cy.get('[data-testid="create-project-button"]').click()
        cy.get('[data-testid="project-modal"]').should('be.visible')
        cy.get('[data-testid="project-modal"]').should('have.css', 'opacity', '1')
        
        // Test loading animations
        cy.get('[data-testid="submit-project-button"]').click()
        cy.get('[data-testid="loading-spinner"]').should('be.visible')
        
        // Test hover effects
        cy.get('[data-testid="navigation-item"]').first().trigger('mouseover')
        cy.get('[data-testid="navigation-item"]').first().should('have.css', 'background-color')
        
        // Test focus states
        cy.get('[data-testid="project-title-input"]').focus()
        cy.get('[data-testid="project-title-input"]').should('have.focus')
      })

      it('should handle local storage and session storage', () => {
        cy.loginAsStudent()
        
        // Test localStorage
        cy.window().then((win) => {
          win.localStorage.setItem('test-key', 'test-value')
          expect(win.localStorage.getItem('test-key')).to.equal('test-value')
        })
        
        // Test sessionStorage
        cy.window().then((win) => {
          win.sessionStorage.setItem('session-key', 'session-value')
          expect(win.sessionStorage.getItem('session-key')).to.equal('session-value')
        })
        
        // Test theme persistence
        cy.get('[data-testid="theme-toggle"]').click()
        cy.get('body').should('have.class', 'dark')
        
        cy.reload()
        cy.get('body').should('have.class', 'dark')
      })

      it('should handle error boundaries and fallbacks', () => {
        cy.loginAsStudent()
        
        // Simulate JavaScript error
        cy.window().then((win) => {
          win.onerror = cy.stub().as('errorHandler')
        })
        
        // Trigger error in component
        cy.get('[data-testid="error-trigger-button"]').click()
        cy.get('[data-testid="error-boundary"]').should('be.visible')
        cy.get('[data-testid="error-message"]').should('contain', 'Something went wrong')
        cy.get('[data-testid="retry-button"]').should('be.visible')
        
        // Test error recovery
        cy.get('[data-testid="retry-button"]').click()
        cy.get('[data-testid="dashboard-content"]').should('be.visible')
      })
    })
  })

  it('should maintain consistent performance across browsers', () => {
    const performanceMetrics = {}
    
    browsers.forEach(browser => {
      cy.task('setBrowserConfig', browser)
      cy.loginAsStudent()
      
      cy.window().then((win) => {
        const performance = win.performance
        const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        
        performanceMetrics[browser] = {
          loadTime: navigationTiming.loadEventEnd - navigationTiming.navigationStart,
          domContentLoaded: navigationTiming.domContentLoadedEventEnd - navigationTiming.navigationStart,
          firstPaint: performance.getEntriesByType('paint').find(entry => entry.name === 'first-paint')?.startTime || 0
        }
      })
    })
    
    cy.then(() => {
      // Compare performance across browsers
      const loadTimes = Object.values(performanceMetrics).map((metrics: any) => metrics.loadTime)
      const maxLoadTime = Math.max(...loadTimes)
      const minLoadTime = Math.min(...loadTimes)
      
      // Ensure performance variance is within acceptable range (50% difference max)
      expect(maxLoadTime / minLoadTime).to.be.lessThan(1.5)
      
      cy.task('log', `Performance metrics: ${JSON.stringify(performanceMetrics, null, 2)}`)
    })
  })
})