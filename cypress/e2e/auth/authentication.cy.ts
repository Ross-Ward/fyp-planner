describe('Authentication Flow', () => {
  beforeEach(() => {
    cy.visit('/')
  })

  describe('Landing Page', () => {
    it('should display landing page with sign in and sign up options', () => {
      cy.get('[data-testid="landing-page"]').should('be.visible')
      cy.get('[data-testid="signin-link"]').should('be.visible')
      cy.get('[data-testid="signup-link"]').should('be.visible')
      cy.get('h1').should('contain', 'FYP Planner')
    })

    it('should navigate to sign in page', () => {
      cy.get('[data-testid="signin-link"]').click()
      cy.url().should('include', '/auth/signin')
      cy.get('[data-testid="signin-form"]').should('be.visible')
    })

    it('should navigate to sign up page', () => {
      cy.get('[data-testid="signup-link"]').click()
      cy.url().should('include', '/auth/signup')
      cy.get('[data-testid="signup-form"]').should('be.visible')
    })
  })

  describe('Sign In', () => {
    beforeEach(() => {
      cy.visit('/auth/signin')
    })

    it('should display sign in form', () => {
      cy.get('[data-testid="signin-form"]').should('be.visible')
      cy.get('[data-testid="email-input"]').should('be.visible')
      cy.get('[data-testid="password-input"]').should('be.visible')
      cy.get('[data-testid="signin-button"]').should('be.visible')
    })

    it('should show validation errors for empty fields', () => {
      cy.get('[data-testid="signin-button"]').click()
      cy.get('[data-testid="email-error"]').should('contain', 'Email is required')
      cy.get('[data-testid="password-error"]').should('contain', 'Password is required')
    })

    it('should show validation error for invalid email', () => {
      cy.get('[data-testid="email-input"]').type('invalid-email')
      cy.get('[data-testid="password-input"]').type('password123')
      cy.get('[data-testid="signin-button"]').click()
      cy.get('[data-testid="email-error"]').should('contain', 'Invalid email format')
    })

    it('should successfully sign in with valid credentials', () => {
      cy.intercept('POST', '/api/auth/signin', {
        statusCode: 200,
        body: { success: true, user: { id: '1', email: 'test@example.com', role: 'STUDENT' } }
      }).as('signin')

      cy.get('[data-testid="email-input"]').type('test@example.com')
      cy.get('[data-testid="password-input"]').type('password123')
      cy.get('[data-testid="signin-button"]').click()

      cy.wait('@signin')
      cy.url().should('include', '/dashboard')
    })

    it('should show error for invalid credentials', () => {
      cy.intercept('POST', '/api/auth/signin', {
        statusCode: 401,
        body: { error: 'Invalid credentials' }
      }).as('signinError')

      cy.get('[data-testid="email-input"]').type('wrong@example.com')
      cy.get('[data-testid="password-input"]').type('wrongpassword')
      cy.get('[data-testid="signin-button"]').click()

      cy.wait('@signinError')
      cy.get('[data-testid="error-message"]').should('contain', 'Invalid credentials')
    })

    it('should navigate to forgot password page', () => {
      cy.get('[data-testid="forgot-password-link"]').click()
      cy.url().should('include', '/auth/forgot-password')
    })

    it('should navigate to sign up page', () => {
      cy.get('[data-testid="signup-link"]').click()
      cy.url().should('include', '/auth/signup')
    })
  })

  describe('Sign Up', () => {
    beforeEach(() => {
      cy.visit('/auth/signup')
    })

    it('should display sign up form', () => {
      cy.get('[data-testid="signup-form"]').should('be.visible')
      cy.get('[data-testid="email-input"]').should('be.visible')
      cy.get('[data-testid="password-input"]').should('be.visible')
      cy.get('[data-testid="confirm-password-input"]').should('be.visible')
      cy.get('[data-testid="first-name-input"]').should('be.visible')
      cy.get('[data-testid="last-name-input"]').should('be.visible')
      cy.get('[data-testid="role-select"]').should('be.visible')
      cy.get('[data-testid="signup-button"]').should('be.visible')
    })

    it('should show validation errors for empty fields', () => {
      cy.get('[data-testid="signup-button"]').click()
      cy.get('[data-testid="email-error"]').should('be.visible')
      cy.get('[data-testid="password-error"]').should('be.visible')
      cy.get('[data-testid="first-name-error"]').should('be.visible')
      cy.get('[data-testid="last-name-error"]').should('be.visible')
    })

    it('should show error for password mismatch', () => {
      cy.get('[data-testid="password-input"]').type('password123')
      cy.get('[data-testid="confirm-password-input"]').type('differentpassword')
      cy.get('[data-testid="signup-button"]').click()
      cy.get('[data-testid="confirm-password-error"]').should('contain', 'Passwords do not match')
    })

    it('should successfully sign up as student', () => {
      cy.intercept('POST', '/api/auth/register', {
        statusCode: 201,
        body: { success: true, user: { id: '1', email: 'newstudent@example.com', role: 'STUDENT' } }
      }).as('signup')

      cy.get('[data-testid="email-input"]').type('newstudent@example.com')
      cy.get('[data-testid="password-input"]').type('password123')
      cy.get('[data-testid="confirm-password-input"]').type('password123')
      cy.get('[data-testid="first-name-input"]').type('John')
      cy.get('[data-testid="last-name-input"]').type('Doe')
      cy.get('[data-testid="role-select"]').select('STUDENT')
      cy.get('[data-testid="student-number-input"]').type('S12345')
      cy.get('[data-testid="program-input"]').type('Computer Science')
      cy.get('[data-testid="year-select"]').select('4')
      cy.get('[data-testid="department-input"]').type('Engineering')
      cy.get('[data-testid="signup-button"]').click()

      cy.wait('@signup')
      cy.url().should('include', '/auth/welcome')
      cy.get('[data-testid="success-message"]').should('contain', 'Account created successfully')
    })

    it('should successfully sign up as lecturer', () => {
      cy.intercept('POST', '/api/auth/register', {
        statusCode: 201,
        body: { success: true, user: { id: '2', email: 'newlecturer@example.com', role: 'LECTURER' } }
      }).as('signup')

      cy.get('[data-testid="email-input"]').type('newlecturer@example.com')
      cy.get('[data-testid="password-input"]').type('password123')
      cy.get('[data-testid="confirm-password-input"]').type('password123')
      cy.get('[data-testid="first-name-input"]').type('Jane')
      cy.get('[data-testid="last-name-input"]').type('Smith')
      cy.get('[data-testid="role-select"]').select('LECTURER')
      cy.get('[data-testid="employee-number-input"]').type('L12345')
      cy.get('[data-testid="department-input"]').type('Engineering')
      cy.get('[data-testid="title-input"]').type('Professor')
      cy.get('[data-testid="signup-button"]').click()

      cy.wait('@signup')
      cy.url().should('include', '/auth/welcome')
    })

    it('should show error for existing email', () => {
      cy.intercept('POST', '/api/auth/register', {
        statusCode: 400,
        body: { error: 'User already exists' }
      }).as('signupError')

      cy.get('[data-testid="email-input"]').type('existing@example.com')
      cy.get('[data-testid="password-input"]').type('password123')
      cy.get('[data-testid="confirm-password-input"]').type('password123')
      cy.get('[data-testid="first-name-input"]').type('John')
      cy.get('[data-testid="last-name-input"]').type('Doe')
      cy.get('[data-testid="role-select"]').select('STUDENT')
      cy.get('[data-testid="signup-button"]').click()

      cy.wait('@signupError')
      cy.get('[data-testid="error-message"]').should('contain', 'User already exists')
    })
  })

  describe('Password Reset', () => {
    beforeEach(() => {
      cy.visit('/auth/forgot-password')
    })

    it('should display forgot password form', () => {
      cy.get('[data-testid="forgot-password-form"]').should('be.visible')
      cy.get('[data-testid="email-input"]').should('be.visible')
      cy.get('[data-testid="reset-button"]').should('be.visible')
    })

    it('should send password reset email', () => {
      cy.intercept('POST', '/api/auth/forgot-password', {
        statusCode: 200,
        body: { success: true, message: 'Password reset email sent' }
      }).as('forgotPassword')

      cy.get('[data-testid="email-input"]').type('test@example.com')
      cy.get('[data-testid="reset-button"]').click()

      cy.wait('@forgotPassword')
      cy.get('[data-testid="success-message"]').should('contain', 'Password reset email sent')
    })
  })

  describe('Logout', () => {
    it('should successfully logout', () => {
      cy.loginAsStudent()
      
      cy.get('[data-testid="user-menu"]').click()
      cy.get('[data-testid="logout-button"]').click()
      
      cy.url().should('include', '/')
      cy.get('[data-testid="landing-page"]').should('be.visible')
    })
  })
})