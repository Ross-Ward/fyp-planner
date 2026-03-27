/// <reference types="cypress" />

describe('Comprehensive Accessibility Testing', () => {
  beforeEach(() => {
    cy.task('db:seed')
    cy.visit('/')
    cy.injectAxe()
  })

  describe('WCAG 2.1 AA Compliance', () => {
    it('should meet standards on landing page', () => {
      cy.checkA11y(null, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21aa']
        }
      })
    })

    it('should meet standards on authentication pages', () => {
      cy.visit('/auth/signin')
      cy.checkA11y(null, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21aa']
        }
      })
      
      cy.visit('/auth/signup')
      cy.checkA11y(null, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21aa']
        }
      })
      
      cy.visit('/auth/forgot-password')
      cy.checkA11y(null, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21aa']
        }
      })
    })

    it('should meet standards on student dashboard and workflows', () => {
      cy.loginAsStudent()
      cy.checkA11y(null, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21aa']
        }
      })
      
      // Test project timeline accessibility
      cy.visit('/dashboard/timeline')
      cy.checkA11y()
      
      // Test file management accessibility
      cy.visit('/dashboard/files')
      cy.checkA11y()
      
      // Test chat interface accessibility
      cy.visit('/dashboard/chat')
      cy.checkA11y()
      
      // Test calendar accessibility
      cy.visit('/dashboard/calendar')
      cy.checkA11y()
    })

    it('should meet standards on lecturer dashboard and workflows', () => {
      cy.loginAsLecturer()
      cy.checkA11y(null, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21aa']
        }
      })
      
      // Test student management accessibility
      cy.visit('/dashboard/students')
      cy.checkA11y()
      
      // Test grading interface accessibility
      cy.visit('/dashboard/submissions')
      cy.checkA11y()
      
      // Test analytics accessibility
      cy.visit('/dashboard/analytics')
      cy.checkA11y()
    })
  })

  describe('Keyboard Navigation', () => {
    it('should provide complete keyboard navigation on landing page', () => {
      // Test tab order
      cy.get('body').realPress('Tab')
      cy.focused().should('contain', 'Skip to main content')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'nav-home')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'nav-features')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'nav-about')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'signin-link')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'signup-link')
    })

    it('should provide complete keyboard navigation in forms', () => {
      cy.visit('/auth/signin')
      
      // Test form navigation
      cy.get('body').realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'email-input')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'password-input')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'show-password-button')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'signin-button')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'forgot-password-link')
      
      // Test form submission with keyboard
      cy.get('[data-testid="email-input"]').type('test@example.com')
      cy.get('[data-testid="password-input"]').type('password123')
      cy.get('[data-testid="signin-button"]').realPress('Enter')
    })

    it('should provide keyboard navigation in complex interfaces', () => {
      cy.loginAsStudent()
      
      // Test dashboard navigation
      cy.get('body').realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'skip-to-main')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'main-nav-dashboard')
      
      // Test modal keyboard navigation
      cy.get('[data-testid="create-project-button"]').click()
      cy.get('[data-testid="project-modal"]').should('be.visible')
      
      // Focus should be trapped in modal
      cy.get('[data-testid="project-title-input"]').should('have.focus')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'project-description-input')
      
      cy.focused().realPress('Tab')
      cy.focused().should('have.attr', 'data-testid', 'project-category-select')
      
      // Test escape key to close modal
      cy.get('body').realPress('Escape')
      cy.get('[data-testid="project-modal"]').should('not.exist')
      cy.get('[data-testid="create-project-button"]').should('have.focus')
    })

    it('should handle keyboard navigation in data tables', () => {
      cy.loginAsLecturer()
      cy.visit('/dashboard/students')
      
      // Test table navigation
      cy.get('[data-testid="students-table"]').should('be.visible')
      cy.get('[data-testid="table-row"]').first().focus()
      
      // Arrow key navigation
      cy.focused().realPress('ArrowDown')
      cy.get('[data-testid="table-row"]').eq(1).should('have.focus')
      
      cy.focused().realPress('ArrowUp')
      cy.get('[data-testid="table-row"]').first().should('have.focus')
      
      // Enter to activate row
      cy.focused().realPress('Enter')
      cy.url().should('include', '/students/')
    })

    it('should provide keyboard shortcuts', () => {
      cy.loginAsStudent()
      
      // Test global keyboard shortcuts
      cy.get('body').realPress(['Control', 'k']) // Search shortcut
      cy.get('[data-testid="search-modal"]').should('be.visible')
      cy.get('body').realPress('Escape')
      
      cy.get('body').realPress(['Control', 'n']) // New project shortcut
      cy.get('[data-testid="project-modal"]').should('be.visible')
      cy.get('body').realPress('Escape')
      
      cy.get('body').realPress(['Control', '/']) // Help shortcut
      cy.get('[data-testid="help-modal"]').should('be.visible')
      cy.get('body').realPress('Escape')
    })
  })

  describe('Screen Reader Support', () => {
    it('should have proper semantic structure', () => {
      cy.loginAsStudent()
      
      // Check landmark roles
      cy.get('[role="banner"]').should('exist')
      cy.get('[role="navigation"]').should('exist')
      cy.get('[role="main"]').should('exist')
      cy.get('[role="contentinfo"]').should('exist')
      
      // Check heading hierarchy
      cy.get('h1').should('have.length', 1)
      cy.get('h1').should('contain', 'Dashboard')
      
      cy.get('h2').should('exist')
      cy.get('h3').should('exist')
      
      // Verify no heading levels are skipped
      cy.get('h1, h2, h3, h4, h5, h6').then(($headings) => {
        const levels = Array.from($headings).map(h => parseInt(h.tagName.charAt(1)))
        for (let i = 1; i < levels.length; i++) {
          expect(levels[i] - levels[i-1]).to.be.at.most(1)
        }
      })
    })

    it('should have proper ARIA labels and descriptions', () => {
      cy.loginAsStudent()
      
      // Check form controls have labels
      cy.get('input, select, textarea').each(($el) => {
        const id = $el.attr('id')
        const ariaLabel = $el.attr('aria-label')
        const ariaLabelledby = $el.attr('aria-labelledby')
        
        if (id) {
          cy.get(`label[for="${id}"]`).should('exist')
        } else {
          expect(ariaLabel || ariaLabelledby).to.exist
        }
      })
      
      // Check buttons have accessible names
      cy.get('button').each(($button) => {
        const text = $button.text().trim()
        const ariaLabel = $button.attr('aria-label')
        const ariaLabelledby = $button.attr('aria-labelledby')
        
        expect(text || ariaLabel || ariaLabelledby).to.exist
      })
      
      // Check images have alt text
      cy.get('img').each(($img) => {
        cy.wrap($img).should('have.attr', 'alt')
      })
      
      // Check links have accessible names
      cy.get('a').each(($link) => {
        const text = $link.text().trim()
        const ariaLabel = $link.attr('aria-label')
        const title = $link.attr('title')
        
        expect(text || ariaLabel || title).to.exist
      })
    })

    it('should announce dynamic content changes', () => {
      cy.loginAsStudent()
      
      // Test live regions for notifications
      cy.get('[data-testid="notification-region"]').should('have.attr', 'aria-live', 'polite')
      
      // Test status updates
      cy.get('[data-testid="create-project-button"]').click()
      cy.get('[data-testid="project-title-input"]').type('Test Project')
      cy.get('[data-testid="project-description-input"]').type('Test Description')
      cy.get('[data-testid="submit-project-button"]').click()
      
      // Check success message is announced
      cy.get('[data-testid="success-message"]').should('have.attr', 'role', 'status')
      cy.get('[data-testid="success-message"]').should('contain', 'Project created successfully')
      
      // Test error announcements
      cy.get('[data-testid="create-project-button"]').click()
      cy.get('[data-testid="submit-project-button"]').click()
      
      cy.get('[data-testid="error-message"]').should('have.attr', 'role', 'alert')
      cy.get('[data-testid="error-message"]').should('contain', 'Title is required')
    })

    it('should provide context for complex widgets', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/timeline')
      
      // Test task list accessibility
      cy.get('[data-testid="task-list"]').should('have.attr', 'role', 'list')
      cy.get('[data-testid="task-item"]').should('have.attr', 'role', 'listitem')
      
      // Test progress indicators
      cy.get('[data-testid="progress-bar"]').should('have.attr', 'role', 'progressbar')
      cy.get('[data-testid="progress-bar"]').should('have.attr', 'aria-valuenow')
      cy.get('[data-testid="progress-bar"]').should('have.attr', 'aria-valuemin', '0')
      cy.get('[data-testid="progress-bar"]').should('have.attr', 'aria-valuemax', '100')
      
      // Test calendar widget
      cy.visit('/dashboard/calendar')
      cy.get('[data-testid="calendar-grid"]').should('have.attr', 'role', 'grid')
      cy.get('[data-testid="calendar-cell"]').should('have.attr', 'role', 'gridcell')
    })
  })

  describe('Visual Accessibility', () => {
    it('should have sufficient color contrast', () => {
      cy.loginAsStudent()
      
      // Test color contrast compliance
      cy.checkA11y(null, {
        rules: {
          'color-contrast': { enabled: true }
        }
      })
      
      // Test specific color combinations
      cy.get('[data-testid="primary-button"]').should('have.css', 'background-color')
      cy.get('[data-testid="primary-button"]').should('have.css', 'color')
      
      // Verify contrast ratio programmatically
      cy.get('[data-testid="primary-button"]').then(($button) => {
        const bgColor = $button.css('background-color')
        const textColor = $button.css('color')
        
        // Convert colors and calculate contrast ratio
        // This would typically use a color contrast library
        cy.task('log', `Button colors - Background: ${bgColor}, Text: ${textColor}`)
      })
    })

    it('should support high contrast mode', () => {
      cy.loginAsStudent()
      
      // Enable high contrast mode
      cy.get('[data-testid="accessibility-menu"]').click()
      cy.get('[data-testid="high-contrast-toggle"]').click()
      
      // Verify high contrast styles are applied
      cy.get('body').should('have.class', 'high-contrast')
      
      // Check that all interactive elements are visible
      cy.get('button, a, input, select').each(($el) => {
        cy.wrap($el).should('be.visible')
        cy.wrap($el).should('have.css', 'border-width').and('not.equal', '0px')
      })
      
      // Test that content is still readable
      cy.get('[data-testid="dashboard-content"]').should('be.visible')
      cy.checkA11y()
    })

    it('should handle focus indicators properly', () => {
      cy.loginAsStudent()
      
      // Test focus visibility
      cy.get('[data-testid="create-project-button"]').focus()
      cy.get('[data-testid="create-project-button"]').should('have.css', 'outline-width').and('not.equal', '0px')
      
      // Test focus order
      const focusableElements = [
        '[data-testid="main-nav-dashboard"]',
        '[data-testid="main-nav-timeline"]',
        '[data-testid="main-nav-files"]',
        '[data-testid="main-nav-chat"]',
        '[data-testid="main-nav-calendar"]'
      ]
      
      focusableElements.forEach((selector, index) => {
        if (index === 0) {
          cy.get(selector).focus()
        } else {
          cy.focused().realPress('Tab')
        }
        cy.get(selector).should('have.focus')
      })
    })

    it('should support reduced motion preferences', () => {
      cy.loginAsStudent()
      
      // Enable reduced motion
      cy.get('[data-testid="accessibility-menu"]').click()
      cy.get('[data-testid="reduced-motion-toggle"]').click()
      
      // Verify reduced motion class is applied
      cy.get('body').should('have.class', 'reduced-motion')
      
      // Test that animations are disabled or reduced
      cy.get('[data-testid="create-project-button"]').click()
      cy.get('[data-testid="project-modal"]').should('be.visible')
      
      // Modal should appear without animation
      cy.get('[data-testid="project-modal"]').should('have.css', 'transition-duration', '0s')
      
      // Test that functionality still works
      cy.get('[data-testid="project-title-input"]').type('Test Project')
      cy.get('[data-testid="project-description-input"]').type('Test Description')
      cy.get('[data-testid="submit-project-button"]').click()
      
      cy.get('[data-testid="success-message"]').should('be.visible')
    })

    it('should support zoom up to 200%', () => {
      cy.loginAsStudent()
      
      // Test 150% zoom
      cy.get('html').invoke('attr', 'style', 'zoom: 1.5')
      cy.wait(500)
      
      // Verify content is still accessible
      cy.get('[data-testid="dashboard-content"]').should('be.visible')
      cy.get('[data-testid="navigation"]').should('be.visible')
      
      // Test 200% zoom
      cy.get('html').invoke('attr', 'style', 'zoom: 2')
      cy.wait(500)
      
      // Verify content is still accessible and functional
      cy.get('[data-testid="dashboard-content"]').should('be.visible')
      cy.get('[data-testid="create-project-button"]').should('be.visible').click()
      cy.get('[data-testid="project-modal"]').should('be.visible')
      
      // Reset zoom
      cy.get('html').invoke('attr', 'style', 'zoom: 1')
    })
  })

  describe('Mobile Accessibility', () => {
    it('should maintain accessibility on mobile devices', () => {
      cy.viewport(375, 667) // iPhone SE
      cy.loginAsStudent()
      
      // Test touch target sizes
      cy.get('button, a, input, select').each(($el) => {
        cy.wrap($el).then(($element) => {
          const rect = $element[0].getBoundingClientRect()
          expect(rect.width).to.be.at.least(44) // iOS minimum
          expect(rect.height).to.be.at.least(44)
        })
      })
      
      // Test mobile navigation accessibility
      cy.get('[data-testid="mobile-menu-button"]').should('have.attr', 'aria-label')
      cy.get('[data-testid="mobile-menu-button"]').should('have.attr', 'aria-expanded', 'false')
      
      cy.get('[data-testid="mobile-menu-button"]').click()
      cy.get('[data-testid="mobile-menu-button"]').should('have.attr', 'aria-expanded', 'true')
      cy.get('[data-testid="mobile-navigation"]').should('have.attr', 'aria-hidden', 'false')
      
      // Test mobile form accessibility
      cy.visit('/dashboard/timeline')
      cy.get('[data-testid="add-task-button"]').click()
      
      cy.get('[data-testid="mobile-task-form"]').should('be.visible')
      cy.checkA11y('[data-testid="mobile-task-form"]')
    })

    it('should support voice control on mobile', () => {
      cy.viewport(375, 667)
      cy.loginAsStudent()
      
      // Test that all interactive elements have accessible names for voice control
      cy.get('button, a, input, select').each(($el) => {
        const text = $el.text().trim()
        const ariaLabel = $el.attr('aria-label')
        const title = $el.attr('title')
        const placeholder = $el.attr('placeholder')
        
        expect(text || ariaLabel || title || placeholder).to.exist
      })
      
      // Test voice navigation landmarks
      cy.get('[role="main"]').should('exist')
      cy.get('[role="navigation"]').should('exist')
      cy.get('[role="banner"]').should('exist')
    })
  })

  describe('Assistive Technology Compatibility', () => {
    it('should work with screen readers', () => {
      cy.loginAsStudent()
      
      // Test screen reader announcements
      cy.get('[data-testid="screen-reader-content"]').should('exist')
      cy.get('[data-testid="screen-reader-content"]').should('have.class', 'sr-only')
      
      // Test skip links
      cy.get('[data-testid="skip-to-main"]').should('exist')
      cy.get('[data-testid="skip-to-main"]').click()
      cy.get('[data-testid="main-content"]').should('have.focus')
      
      // Test table headers for screen readers
      cy.visit('/dashboard/analytics')
      cy.get('table').should('exist')
      cy.get('th').should('have.attr', 'scope')
      cy.get('table').should('have.attr', 'role', 'table')
    })

    it('should work with voice recognition software', () => {
      cy.loginAsStudent()
      
      // Test that commands would work with voice recognition
      cy.get('[data-testid="create-project-button"]').should('contain', 'Create Project')
      cy.get('[data-testid="save-button"]').should('contain', 'Save')
      cy.get('[data-testid="cancel-button"]').should('contain', 'Cancel')
      
      // Test unique button names
      cy.get('button').then(($buttons) => {
        const buttonTexts = Array.from($buttons).map(btn => 
          btn.textContent?.trim() || btn.getAttribute('aria-label') || ''
        )
        const uniqueTexts = [...new Set(buttonTexts)]
        expect(uniqueTexts.length).to.equal(buttonTexts.length)
      })
    })

    it('should work with switch navigation', () => {
      cy.loginAsStudent()
      
      // Test that all interactive elements can be reached via tab navigation
      let focusableCount = 0
      cy.get('button, a, input, select, textarea, [tabindex="0"]').then(($elements) => {
        focusableCount = $elements.length
      })
      
      // Navigate through all focusable elements
      cy.get('body').realPress('Tab')
      for (let i = 1; i < focusableCount; i++) {
        cy.focused().realPress('Tab')
      }
      
      // Should cycle back to first element
      cy.focused().realPress('Tab')
      cy.get('button, a, input, select, textarea, [tabindex="0"]').first().should('have.focus')
    })
  })

  describe('Accessibility Error Handling', () => {
    it('should announce errors to screen readers', () => {
      cy.visit('/auth/signin')
      
      // Test form validation errors
      cy.get('[data-testid="signin-button"]').click()
      
      cy.get('[data-testid="email-error"]').should('have.attr', 'role', 'alert')
      cy.get('[data-testid="email-error"]').should('be.visible')
      cy.get('[data-testid="email-input"]').should('have.attr', 'aria-invalid', 'true')
      cy.get('[data-testid="email-input"]').should('have.attr', 'aria-describedby')
      
      // Test network error announcements
      cy.intercept('POST', '/api/auth/signin', { forceNetworkError: true })
      
      cy.get('[data-testid="email-input"]').type('test@example.com')
      cy.get('[data-testid="password-input"]').type('password123')
      cy.get('[data-testid="signin-button"]').click()
      
      cy.get('[data-testid="network-error"]').should('have.attr', 'role', 'alert')
      cy.get('[data-testid="network-error"]').should('contain', 'Network error')
    })

    it('should maintain accessibility during loading states', () => {
      cy.loginAsStudent()
      
      // Test loading state accessibility
      cy.get('[data-testid="create-project-button"]').click()
      cy.get('[data-testid="project-title-input"]').type('Test Project')
      cy.get('[data-testid="project-description-input"]').type('Test Description')
      
      // Intercept to create loading state
      cy.intercept('POST', '/api/projects', (req) => {
        req.reply((res) => {
          res.delay(2000)
          res.send({ statusCode: 200, body: { id: 1, title: 'Test Project' } })
        })
      })
      
      cy.get('[data-testid="submit-project-button"]').click()
      
      // Check loading state accessibility
      cy.get('[data-testid="loading-spinner"]').should('have.attr', 'role', 'status')
      cy.get('[data-testid="loading-spinner"]').should('have.attr', 'aria-label', 'Creating project')
      cy.get('[data-testid="submit-project-button"]').should('be.disabled')
      cy.get('[data-testid="submit-project-button"]').should('have.attr', 'aria-disabled', 'true')
    })
  })
})