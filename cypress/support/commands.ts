/// <reference types="cypress" />

// Custom commands for FYP Planner testing

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Custom command to login as a student
       * @example cy.loginAsStudent()
       */
      loginAsStudent(): Chainable<void>
      
      /**
       * Custom command to login as a lecturer
       * @example cy.loginAsLecturer()
       */
      loginAsLecturer(): Chainable<void>
      
      /**
       * Custom command to login with custom credentials
       * @example cy.loginWith('user@example.com', 'password')
       */
      loginWith(email: string, password: string): Chainable<void>
      
      /**
       * Custom command to create a test project
       * @example cy.createProject('Test Project', 'Description')
       */
      createProject(title: string, description: string): Chainable<void>
      
      /**
       * Custom command to upload a file
       * @example cy.uploadFile('input[type="file"]', 'test-file.pdf')
       */
      uploadFile(selector: string, fileName: string): Chainable<void>
      
      /**
       * Custom command to wait for loading to complete
       * @example cy.waitForLoading()
       */
      waitForLoading(): Chainable<void>
      
      /**
       * Custom command to check accessibility
       * @example cy.checkA11y()
       */
      checkA11y(): Chainable<void>
      
      /**
       * Custom command to test responsive design
       * @example cy.testResponsive()
       */
      testResponsive(): Chainable<void>
    }
  }
}

// Login as student
Cypress.Commands.add('loginAsStudent', () => {
  const email = Cypress.env('TEST_USER_EMAIL')
  const password = Cypress.env('TEST_USER_PASSWORD')
  
  cy.visit('/auth/signin')
  cy.get('[data-testid="email-input"]').type(email)
  cy.get('[data-testid="password-input"]').type(password)
  cy.get('[data-testid="signin-button"]').click()
  
  // Wait for redirect to dashboard
  cy.url().should('include', '/dashboard')
  cy.get('[data-testid="student-dashboard"]').should('be.visible')
})

// Login as lecturer
Cypress.Commands.add('loginAsLecturer', () => {
  const email = Cypress.env('TEST_LECTURER_EMAIL')
  const password = Cypress.env('TEST_LECTURER_PASSWORD')
  
  cy.visit('/auth/signin')
  cy.get('[data-testid="email-input"]').type(email)
  cy.get('[data-testid="password-input"]').type(password)
  cy.get('[data-testid="signin-button"]').click()
  
  // Wait for redirect to dashboard
  cy.url().should('include', '/dashboard')
  cy.get('[data-testid="lecturer-dashboard"]').should('be.visible')
})

// Login with custom credentials
Cypress.Commands.add('loginWith', (email: string, password: string) => {
  cy.visit('/auth/signin')
  cy.get('[data-testid="email-input"]').type(email)
  cy.get('[data-testid="password-input"]').type(password)
  cy.get('[data-testid="signin-button"]').click()
})

// Create a test project
Cypress.Commands.add('createProject', (title: string, description: string) => {
  cy.get('[data-testid="create-project-button"]').click()
  cy.get('[data-testid="project-title-input"]').type(title)
  cy.get('[data-testid="project-description-input"]').type(description)
  cy.get('[data-testid="submit-project-button"]').click()
  
  // Wait for project to be created
  cy.get('[data-testid="project-card"]').should('contain', title)
})

// Upload file
Cypress.Commands.add('uploadFile', (selector: string, fileName: string) => {
  cy.fixture(fileName, 'base64').then(fileContent => {
    cy.get(selector).selectFile({
      contents: Cypress.Buffer.from(fileContent, 'base64'),
      fileName: fileName,
      mimeType: 'application/pdf'
    }, { force: true })
  })
})

// Wait for loading to complete
Cypress.Commands.add('waitForLoading', () => {
  // Wait for any loading spinners to disappear
  cy.get('[data-testid="loading-spinner"]', { timeout: 10000 }).should('not.exist')
  
  // Wait for skeleton loaders to disappear
  cy.get('[data-testid="skeleton-loader"]', { timeout: 10000 }).should('not.exist')
  
  // Wait for main content to be visible
  cy.get('main', { timeout: 10000 }).should('be.visible')
})

// Check accessibility
Cypress.Commands.add('checkA11y', () => {
  // Check for basic accessibility issues
  cy.get('img').each(($img) => {
    cy.wrap($img).should('have.attr', 'alt')
  })
  
  // Check for proper heading hierarchy
  cy.get('h1').should('have.length.at.most', 1)
  
  // Check for form labels
  cy.get('input').each(($input) => {
    const id = $input.attr('id')
    if (id) {
      cy.get(`label[for="${id}"]`).should('exist')
    }
  })
  
  // Check for focus management
  cy.get('button, a, input, select, textarea').each(($el) => {
    cy.wrap($el).should('be.focusable')
  })
})

// Test responsive design
Cypress.Commands.add('testResponsive', () => {
  const viewports = [
    { width: 375, height: 667, name: 'mobile' },
    { width: 768, height: 1024, name: 'tablet' },
    { width: 1280, height: 720, name: 'desktop' },
    { width: 1920, height: 1080, name: 'large-desktop' }
  ]
  
  viewports.forEach(viewport => {
    cy.viewport(viewport.width, viewport.height)
    cy.wait(500) // Allow time for responsive changes
    
    // Check that navigation is accessible
    cy.get('[data-testid="navigation"]').should('be.visible')
    
    // Check that main content is visible
    cy.get('main').should('be.visible')
    
    // Check that no horizontal scrolling is needed
    cy.document().then((doc) => {
      expect(doc.documentElement.scrollWidth).to.be.at.most(viewport.width)
    })
  })
})