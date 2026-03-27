/// <reference types="cypress" />

describe('Mobile Responsiveness Testing', () => {
  const mobileDevices = [
    { name: 'iPhone SE', width: 375, height: 667, pixelRatio: 2 },
    { name: 'iPhone 12', width: 390, height: 844, pixelRatio: 3 },
    { name: 'iPhone 12 Pro Max', width: 428, height: 926, pixelRatio: 3 },
    { name: 'Samsung Galaxy S21', width: 360, height: 800, pixelRatio: 3 },
    { name: 'Samsung Galaxy Note 20', width: 412, height: 915, pixelRatio: 2.625 },
    { name: 'iPad Mini', width: 768, height: 1024, pixelRatio: 2 },
    { name: 'iPad Pro', width: 1024, height: 1366, pixelRatio: 2 }
  ]

  beforeEach(() => {
    cy.task('db:seed')
  })

  mobileDevices.forEach(device => {
    describe(`${device.name} (${device.width}x${device.height})`, () => {
      beforeEach(() => {
        cy.viewport(device.width, device.height)
        cy.task('setMobileViewport', device.name.toLowerCase().replace(/\s+/g, '-'))
      })

      it('should display mobile-optimized navigation', () => {
        cy.visit('/')
        
        // Test mobile navigation visibility
        if (device.width < 768) {
          cy.get('[data-testid="mobile-menu-button"]').should('be.visible')
          cy.get('[data-testid="desktop-navigation"]').should('not.be.visible')
          
          // Test mobile menu functionality
          cy.get('[data-testid="mobile-menu-button"]').click()
          cy.get('[data-testid="mobile-navigation"]').should('be.visible')
          cy.get('[data-testid="mobile-nav-item"]').should('have.length.greaterThan', 0)
          
          // Test menu close functionality
          cy.get('[data-testid="mobile-menu-close"]').click()
          cy.get('[data-testid="mobile-navigation"]').should('not.be.visible')
          
          // Test swipe gestures for menu
          cy.get('body').trigger('touchstart', { touches: [{ clientX: 0, clientY: 100 }] })
          cy.get('body').trigger('touchmove', { touches: [{ clientX: 100, clientY: 100 }] })
          cy.get('body').trigger('touchend')
          cy.get('[data-testid="mobile-navigation"]').should('be.visible')
        } else {
          cy.get('[data-testid="desktop-navigation"]').should('be.visible')
          cy.get('[data-testid="mobile-menu-button"]').should('not.be.visible')
        }
      })

      it('should handle touch interactions correctly', () => {
        cy.loginAsStudent()
        
        // Test touch scrolling
        cy.get('[data-testid="dashboard-content"]').should('be.visible')
        cy.get('[data-testid="dashboard-content"]').trigger('touchstart', { touches: [{ clientX: 200, clientY: 300 }] })
        cy.get('[data-testid="dashboard-content"]').trigger('touchmove', { touches: [{ clientX: 200, clientY: 100 }] })
        cy.get('[data-testid="dashboard-content"]').trigger('touchend')
        
        // Test tap interactions
        cy.get('[data-testid="project-card"]').first().trigger('touchstart')
        cy.get('[data-testid="project-card"]').first().trigger('touchend')
        cy.url().should('include', '/dashboard/timeline')
        
        // Test long press interactions
        cy.get('[data-testid="task-item"]').first().trigger('touchstart')
        cy.wait(1000) // Long press duration
        cy.get('[data-testid="task-item"]').first().trigger('touchend')
        cy.get('[data-testid="context-menu"]').should('be.visible')
        
        // Test pinch zoom (if supported)
        if (device.width < 768) {
          cy.get('[data-testid="zoomable-content"]').trigger('touchstart', {
            touches: [
              { clientX: 100, clientY: 100 },
              { clientX: 200, clientY: 200 }
            ]
          })
          cy.get('[data-testid="zoomable-content"]').trigger('touchmove', {
            touches: [
              { clientX: 80, clientY: 80 },
              { clientX: 220, clientY: 220 }
            ]
          })
          cy.get('[data-testid="zoomable-content"]').trigger('touchend')
        }
      })

      it('should optimize form inputs for mobile', () => {
        cy.visit('/auth/signup')
        
        // Test input field sizing
        cy.get('[data-testid="email-input"]').should('have.css', 'min-height', '44px') // iOS minimum touch target
        cy.get('[data-testid="password-input"]').should('have.css', 'min-height', '44px')
        
        // Test input types and keyboards
        cy.get('[data-testid="email-input"]').should('have.attr', 'type', 'email')
        cy.get('[data-testid="phone-input"]').should('have.attr', 'type', 'tel')
        cy.get('[data-testid="date-input"]').should('have.attr', 'type', 'date')
        
        // Test form validation on mobile
        cy.get('[data-testid="email-input"]').type('invalid-email')
        cy.get('[data-testid="signup-button"]').click()
        cy.get('[data-testid="validation-error"]').should('be.visible')
        
        // Test autocomplete attributes
        cy.get('[data-testid="email-input"]').should('have.attr', 'autocomplete', 'email')
        cy.get('[data-testid="password-input"]').should('have.attr', 'autocomplete', 'new-password')
        
        // Test form submission
        cy.get('[data-testid="email-input"]').clear().type('mobile@example.com')
        cy.get('[data-testid="password-input"]').type('MobilePassword123!')
        cy.get('[data-testid="confirm-password-input"]').type('MobilePassword123!')
        cy.get('[data-testid="first-name-input"]').type('Mobile')
        cy.get('[data-testid="last-name-input"]').type('User')
        cy.get('[data-testid="role-select"]').select('student')
        cy.get('[data-testid="signup-button"]').click()
        
        cy.url().should('include', '/auth/welcome')
      })

      it('should handle file uploads on mobile', () => {
        cy.loginAsStudent()
        cy.visit('/dashboard/files')
        
        // Test mobile file upload interface
        cy.get('[data-testid="upload-button"]').should('be.visible')
        cy.get('[data-testid="upload-button"]').click()
        
        if (device.width < 768) {
          // Test camera integration on mobile
          cy.get('[data-testid="camera-upload-button"]').should('be.visible')
          cy.get('[data-testid="gallery-upload-button"]').should('be.visible')
          
          // Test drag and drop alternative for mobile
          cy.get('[data-testid="file-drop-zone"]').should('be.visible')
          cy.get('[data-testid="file-drop-zone"]').should('contain', 'Tap to select files')
        }
        
        // Test file selection
        cy.fixture('mobile-test-file.pdf', 'base64').then(fileContent => {
          cy.get('[data-testid="file-input"]').selectFile({
            contents: Cypress.Buffer.from(fileContent, 'base64'),
            fileName: 'mobile-upload.pdf',
            mimeType: 'application/pdf'
          }, { force: true })
        })
        
        // Test upload progress on mobile
        cy.get('[data-testid="upload-progress"]').should('be.visible')
        cy.get('[data-testid="upload-progress-bar"]').should('be.visible')
        
        // Test file preview on mobile
        cy.get('[data-testid="file-preview"]', { timeout: 10000 }).should('be.visible')
        cy.get('[data-testid="file-name"]').should('contain', 'mobile-upload.pdf')
      })

      it('should optimize chat interface for mobile', () => {
        cy.loginAsStudent()
        cy.visit('/dashboard/chat')
        
        // Test mobile chat layout
        if (device.width < 768) {
          cy.get('[data-testid="chat-sidebar"]').should('not.be.visible')
          cy.get('[data-testid="conversations-button"]').should('be.visible')
          
          // Test conversation list on mobile
          cy.get('[data-testid="conversations-button"]').click()
          cy.get('[data-testid="mobile-conversations-list"]').should('be.visible')
          cy.get('[data-testid="conversation-item"]').first().click()
          cy.get('[data-testid="mobile-conversations-list"]').should('not.be.visible')
        }
        
        // Test message input on mobile
        cy.get('[data-testid="message-input"]').should('be.visible')
        cy.get('[data-testid="message-input"]').should('have.css', 'min-height', '44px')
        
        // Test mobile-specific chat features
        if (device.width < 768) {
          cy.get('[data-testid="voice-message-button"]').should('be.visible')
          cy.get('[data-testid="emoji-button"]').should('be.visible')
          cy.get('[data-testid="attachment-button"]').should('be.visible')
        }
        
        // Test message sending
        cy.get('[data-testid="message-input"]').type('Mobile chat test message')
        cy.get('[data-testid="send-button"]').click()
        cy.get('[data-testid="message-item"]').should('contain', 'Mobile chat test message')
        
        // Test message scrolling
        for (let i = 0; i < 10; i++) {
          cy.get('[data-testid="message-input"]').type(`Test message ${i}`)
          cy.get('[data-testid="send-button"]').click()
          cy.wait(100)
        }
        
        cy.get('[data-testid="messages-container"]').scrollTo('top')
        cy.get('[data-testid="load-more-messages"]').should('be.visible')
      })

      it('should handle video calls on mobile', () => {
        cy.loginAsStudent()
        cy.visit('/dashboard/chat')
        
        // Test video call initiation on mobile
        cy.get('[data-testid="video-call-button"]').click()
        
        if (device.width < 768) {
          // Test mobile video call interface
          cy.get('[data-testid="mobile-video-interface"]').should('be.visible')
          cy.get('[data-testid="local-video"]').should('be.visible')
          cy.get('[data-testid="remote-video"]').should('be.visible')
          
          // Test mobile call controls
          cy.get('[data-testid="mute-button"]').should('be.visible')
          cy.get('[data-testid="camera-toggle-button"]').should('be.visible')
          cy.get('[data-testid="end-call-button"]').should('be.visible')
          cy.get('[data-testid="speaker-button"]').should('be.visible')
          
          // Test orientation handling
          cy.viewport(device.height, device.width) // Landscape
          cy.get('[data-testid="video-interface"]').should('be.visible')
          cy.get('[data-testid="call-controls"]').should('be.visible')
          
          cy.viewport(device.width, device.height) // Portrait
        }
        
        // Test call termination
        cy.get('[data-testid="end-call-button"]').click()
        cy.get('[data-testid="video-interface"]').should('not.exist')
      })

      it('should optimize calendar for mobile', () => {
        cy.loginAsStudent()
        cy.visit('/dashboard/calendar')
        
        if (device.width < 768) {
          // Test mobile calendar view
          cy.get('[data-testid="mobile-calendar-view"]').should('be.visible')
          cy.get('[data-testid="calendar-view-toggle"]').should('be.visible')
          
          // Test different calendar views on mobile
          cy.get('[data-testid="calendar-view-toggle"]').click()
          cy.get('[data-testid="view-option-day"]').click()
          cy.get('[data-testid="day-view"]').should('be.visible')
          
          cy.get('[data-testid="calendar-view-toggle"]').click()
          cy.get('[data-testid="view-option-week"]').click()
          cy.get('[data-testid="week-view"]').should('be.visible')
          
          // Test swipe navigation
          cy.get('[data-testid="calendar-container"]').trigger('touchstart', { touches: [{ clientX: 300, clientY: 200 }] })
          cy.get('[data-testid="calendar-container"]').trigger('touchmove', { touches: [{ clientX: 100, clientY: 200 }] })
          cy.get('[data-testid="calendar-container"]').trigger('touchend')
          
          // Test event creation on mobile
          cy.get('[data-testid="add-event-button"]').click()
          cy.get('[data-testid="mobile-event-form"]').should('be.visible')
        }
        
        // Test event interaction
        cy.get('[data-testid="calendar-event"]').first().click()
        cy.get('[data-testid="event-details-modal"]').should('be.visible')
        
        if (device.width < 768) {
          cy.get('[data-testid="event-details-modal"]').should('have.css', 'width', '100%')
        }
      })

      it('should handle performance on mobile devices', () => {
        cy.loginAsStudent()
        
        // Test initial page load performance
        cy.window().then((win) => {
          const performance = win.performance
          const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
          
          const loadTime = navigationTiming.loadEventEnd - navigationTiming.navigationStart
          
          // Mobile devices should load within 6 seconds (slower than desktop)
          expect(loadTime).to.be.lessThan(6000)
          
          // Test First Contentful Paint
          const paintEntries = performance.getEntriesByType('paint')
          const fcp = paintEntries.find(entry => entry.name === 'first-contentful-paint')
          if (fcp) {
            expect(fcp.startTime).to.be.lessThan(3000) // 3 seconds for mobile
          }
        })
        
        // Test scroll performance
        cy.get('[data-testid="dashboard-content"]').scrollTo('bottom', { duration: 2000 })
        cy.get('[data-testid="dashboard-content"]').scrollTo('top', { duration: 2000 })
        
        // Test animation performance
        cy.get('[data-testid="create-project-button"]').click()
        cy.get('[data-testid="project-modal"]').should('be.visible')
        
        // Measure animation frame rate
        cy.window().then((win) => {
          let frameCount = 0
          const startTime = performance.now()
          
          function countFrames() {
            frameCount++
            if (performance.now() - startTime < 1000) {
              win.requestAnimationFrame(countFrames)
            } else {
              // Should maintain at least 30 FPS on mobile
              expect(frameCount).to.be.greaterThan(30)
            }
          }
          
          win.requestAnimationFrame(countFrames)
        })
      })

      it('should handle offline functionality', () => {
        cy.loginAsStudent()
        
        // Test service worker registration
        cy.window().then((win) => {
          expect(win.navigator.serviceWorker).to.exist
        })
        
        // Test offline indicator
        cy.window().then((win) => {
          // Simulate offline
          cy.wrap(win).invoke('dispatchEvent', new Event('offline'))
        })
        
        cy.get('[data-testid="offline-indicator"]').should('be.visible')
        cy.get('[data-testid="offline-message"]').should('contain', 'You are currently offline')
        
        // Test cached content access
        cy.visit('/dashboard/files')
        cy.get('[data-testid="cached-files"]').should('be.visible')
        
        // Test data synchronization when back online
        cy.window().then((win) => {
          cy.wrap(win).invoke('dispatchEvent', new Event('online'))
        })
        
        cy.get('[data-testid="sync-indicator"]').should('be.visible')
        cy.get('[data-testid="sync-status"]').should('contain', 'Syncing...')
        cy.get('[data-testid="sync-status"]', { timeout: 10000 }).should('contain', 'Synced')
      })

      it('should maintain accessibility on mobile', () => {
        cy.loginAsStudent()
        
        // Test touch target sizes
        cy.get('button, a, input, select').each(($el) => {
          cy.wrap($el).then(($element) => {
            const rect = $element[0].getBoundingClientRect()
            expect(rect.width).to.be.at.least(44) // iOS minimum
            expect(rect.height).to.be.at.least(44)
          })
        })
        
        // Test focus management for mobile
        cy.get('[data-testid="first-focusable"]').focus()
        cy.get('[data-testid="first-focusable"]').should('have.focus')
        
        // Test screen reader compatibility
        cy.get('[data-testid="main-content"]').should('have.attr', 'role', 'main')
        cy.get('[data-testid="navigation"]').should('have.attr', 'role', 'navigation')
        
        // Test ARIA labels for mobile-specific elements
        if (device.width < 768) {
          cy.get('[data-testid="mobile-menu-button"]').should('have.attr', 'aria-label')
          cy.get('[data-testid="mobile-navigation"]').should('have.attr', 'aria-hidden')
        }
        
        // Test color contrast
        cy.get('body').should('have.css', 'color').and('not.equal', 'rgba(0, 0, 0, 0)')
        cy.get('body').should('have.css', 'background-color').and('not.equal', 'rgba(0, 0, 0, 0)')
      })
    })
  })

  it('should handle device orientation changes', () => {
    const device = mobileDevices[1] // iPhone 12
    
    cy.viewport(device.width, device.height) // Portrait
    cy.loginAsStudent()
    
    // Test portrait layout
    cy.get('[data-testid="dashboard-grid"]').should('be.visible')
    cy.get('[data-testid="mobile-navigation"]').should('not.be.visible')
    
    // Change to landscape
    cy.viewport(device.height, device.width)
    cy.wait(500) // Allow time for orientation change
    
    // Test landscape layout
    cy.get('[data-testid="dashboard-grid"]').should('be.visible')
    cy.get('[data-testid="landscape-layout"]').should('be.visible')
    
    // Test video call in landscape
    cy.visit('/dashboard/chat')
    cy.get('[data-testid="video-call-button"]').click()
    cy.get('[data-testid="fullscreen-video"]').should('be.visible')
    
    // Change back to portrait
    cy.viewport(device.width, device.height)
    cy.wait(500)
    
    cy.get('[data-testid="portrait-video"]').should('be.visible')
  })
})