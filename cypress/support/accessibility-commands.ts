/// <reference types="cypress" />

// Enhanced accessibility testing commands

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Inject axe-core for accessibility testing
       */
      injectAxe(): Chainable<void>
      
      /**
       * Configure axe-core rules
       */
      configureAxe(config: any): Chainable<void>
      
      /**
       * Check accessibility with custom options
       */
      checkA11y(context?: string | Node, options?: any): Chainable<void>
      
      /**
       * Test keyboard navigation
       */
      testKeyboardNavigation(): Chainable<void>
      
      /**
       * Test focus management
       */
      testFocusManagement(): Chainable<void>
      
      /**
       * Test screen reader compatibility
       */
      testScreenReader(): Chainable<void>
      
      /**
       * Test color contrast
       */
      testColorContrast(): Chainable<void>
      
      /**
       * Enable high contrast mode
       */
      enableHighContrast(): Chainable<void>
      
      /**
       * Enable reduced motion
       */
      enableReducedMotion(): Chainable<void>
      
      /**
       * Test touch target sizes
       */
      testTouchTargets(): Chainable<void>
    }
  }
}

// Inject axe-core
Cypress.Commands.add('injectAxe', () => {
  cy.window({ log: false }).then((win) => {
    if (!win.axe) {
      cy.readFile('node_modules/axe-core/axe.min.js').then((source) => {
        win.eval(source)
      })
    }
  })
})

// Configure axe-core
Cypress.Commands.add('configureAxe', (config) => {
  cy.window({ log: false }).then((win) => {
    if (win.axe) {
      win.axe.configure(config)
    }
  })
})

// Enhanced accessibility check
Cypress.Commands.add('checkA11y', (context, options = {}) => {
  const defaultOptions = {
    runOnly: {
      type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21aa']
    },
    reporter: 'v2',
    ...options
  }

  cy.window({ log: false }).then((win) => {
    if (win.axe) {
      return win.axe.run(context || win.document, defaultOptions)
    }
    throw new Error('axe-core not loaded')
  }).then((results) => {
    if (results.violations.length > 0) {
      const violationMessages = results.violations.map(violation => {
        const nodes = violation.nodes.map(node => node.target.join(' '))
        return `${violation.id}: ${violation.description}\nAffected elements: ${nodes.join(', ')}\nHelp: ${violation.helpUrl}`
      }).join('\n\n')
      
      cy.task('log', `Accessibility violations found:\n${violationMessages}`)
      throw new Error(`${results.violations.length} accessibility violation(s) detected`)
    }
    
    cy.task('log', `Accessibility check passed: ${results.passes.length} rules passed`)
  })
})

// Test keyboard navigation
Cypress.Commands.add('testKeyboardNavigation', () => {
  // Test tab navigation
  cy.get('body').realPress('Tab')
  cy.focused().should('be.visible')
  
  // Test that all interactive elements are focusable
  cy.get('button, a, input, select, textarea, [tabindex="0"]').each(($el) => {
    cy.wrap($el).focus()
    cy.wrap($el).should('have.focus')
  })
  
  // Test escape key functionality
  cy.get('body').realPress('Escape')
  
  // Test arrow key navigation where applicable
  cy.get('[role="menu"], [role="listbox"], [role="grid"]').then(($containers) => {
    if ($containers.length > 0) {
      cy.wrap($containers.first()).focus()
      cy.focused().realPress('ArrowDown')
      cy.focused().realPress('ArrowUp')
    }
  })
})

// Test focus management
Cypress.Commands.add('testFocusManagement', () => {
  // Test modal focus trapping
  cy.get('[role="dialog"]').then(($modals) => {
    if ($modals.length > 0) {
      const modal = $modals.first()
      cy.wrap(modal).should('be.visible')
      
      // Focus should be within modal
      cy.focused().should('be.within', modal)
      
      // Tab should stay within modal
      for (let i = 0; i < 10; i++) {
        cy.focused().realPress('Tab')
        cy.focused().should('be.within', modal)
      }
    }
  })
  
  // Test focus restoration
  cy.get('button').first().focus()
  const initialFocus = cy.focused()
  
  // Open and close modal/dropdown
  cy.get('[data-testid*="modal"], [data-testid*="dropdown"]').then(($triggers) => {
    if ($triggers.length > 0) {
      cy.wrap($triggers.first()).click()
      cy.get('body').realPress('Escape')
      cy.focused().should('equal', initialFocus)
    }
  })
})

// Test screen reader compatibility
Cypress.Commands.add('testScreenReader', () => {
  // Check for proper semantic structure
  cy.get('main').should('exist')
  cy.get('[role="navigation"]').should('exist')
  cy.get('[role="banner"]').should('exist')
  
  // Check heading hierarchy
  cy.get('h1').should('have.length.at.most', 1)
  cy.get('h1, h2, h3, h4, h5, h6').then(($headings) => {
    const levels = Array.from($headings).map(h => parseInt(h.tagName.charAt(1)))
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i] - levels[i-1]).to.be.at.most(1)
    }
  })
  
  // Check for alt text on images
  cy.get('img').each(($img) => {
    cy.wrap($img).should('have.attr', 'alt')
  })
  
  // Check for form labels
  cy.get('input, select, textarea').each(($input) => {
    const id = $input.attr('id')
    const ariaLabel = $input.attr('aria-label')
    const ariaLabelledby = $input.attr('aria-labelledby')
    
    if (id) {
      cy.get(`label[for="${id}"]`).should('exist')
    } else {
      expect(ariaLabel || ariaLabelledby).to.exist
    }
  })
  
  // Check for live regions
  cy.get('[aria-live]').should('exist')
  
  // Check for proper button descriptions
  cy.get('button').each(($button) => {
    const text = $button.text().trim()
    const ariaLabel = $button.attr('aria-label')
    const ariaLabelledby = $button.attr('aria-labelledby')
    
    expect(text || ariaLabel || ariaLabelledby).to.exist
  })
})

// Test color contrast
Cypress.Commands.add('testColorContrast', () => {
  cy.checkA11y(null, {
    rules: {
      'color-contrast': { enabled: true }
    }
  })
  
  // Additional manual checks for dynamic content
  cy.get('button, a, input').each(($el) => {
    cy.wrap($el).then(($element) => {
      const bgColor = $element.css('background-color')
      const textColor = $element.css('color')
      
      // Ensure colors are not transparent
      expect(bgColor).to.not.equal('rgba(0, 0, 0, 0)')
      expect(textColor).to.not.equal('rgba(0, 0, 0, 0)')
    })
  })
})

// Enable high contrast mode
Cypress.Commands.add('enableHighContrast', () => {
  cy.get('body').then(($body) => {
    $body.addClass('high-contrast')
  })
  
  // Verify high contrast styles are applied
  cy.get('body').should('have.class', 'high-contrast')
  
  // Check that interactive elements have visible borders
  cy.get('button, a, input, select').each(($el) => {
    cy.wrap($el).should('have.css', 'border-width').and('not.equal', '0px')
  })
})

// Enable reduced motion
Cypress.Commands.add('enableReducedMotion', () => {
  cy.get('body').then(($body) => {
    $body.addClass('reduced-motion')
  })
  
  // Verify reduced motion class is applied
  cy.get('body').should('have.class', 'reduced-motion')
  
  // Check that animations are disabled
  cy.get('*').should('have.css', 'animation-duration', '0s')
  cy.get('*').should('have.css', 'transition-duration', '0s')
})

// Test touch target sizes
Cypress.Commands.add('testTouchTargets', () => {
  cy.get('button, a, input, select, [role="button"]').each(($el) => {
    cy.wrap($el).then(($element) => {
      const rect = $element[0].getBoundingClientRect()
      
      // iOS minimum touch target size is 44x44 points
      expect(rect.width).to.be.at.least(44)
      expect(rect.height).to.be.at.least(44)
    })
  })
  
  // Check spacing between touch targets
  cy.get('button, a, [role="button"]').then(($elements) => {
    for (let i = 0; i < $elements.length - 1; i++) {
      const rect1 = $elements[i].getBoundingClientRect()
      const rect2 = $elements[i + 1].getBoundingClientRect()
      
      // Calculate distance between elements
      const distance = Math.sqrt(
        Math.pow(rect2.left - rect1.right, 2) + 
        Math.pow(rect2.top - rect1.bottom, 2)
      )
      
      // Minimum 8px spacing recommended
      if (distance < 100) { // Only check nearby elements
        expect(distance).to.be.at.least(8)
      }
    }
  })
})