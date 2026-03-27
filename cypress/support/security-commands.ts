/// <reference types="cypress" />

// Security-specific custom commands

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Test for XSS vulnerabilities
       * @example cy.testXSS('input[name="title"]', '<script>alert("xss")</script>')
       */
      testXSS(selector: string, payload: string): Chainable<void>
      
      /**
       * Test for SQL injection vulnerabilities
       * @example cy.testSQLInjection('input[name="search"]', "'; DROP TABLE users; --")
       */
      testSQLInjection(selector: string, payload: string): Chainable<void>
      
      /**
       * Check for security headers
       * @example cy.checkSecurityHeaders()
       */
      checkSecurityHeaders(): Chainable<void>
      
      /**
       * Test CSRF protection
       * @example cy.testCSRF('/api/projects', 'POST', { title: 'Test' })
       */
      testCSRF(url: string, method: string, body?: any): Chainable<void>
      
      /**
       * Test rate limiting
       * @example cy.testRateLimit('/api/projects', 100)
       */
      testRateLimit(url: string, requestCount: number): Chainable<void>
      
      /**
       * Check for sensitive data exposure
       * @example cy.checkDataExposure()
       */
      checkDataExposure(): Chainable<void>
    }
  }
}

// Test for XSS vulnerabilities
Cypress.Commands.add('testXSS', (selector: string, payload: string) => {
  // Set up alert spy
  cy.window().then((win) => {
    cy.stub(win, 'alert').as('windowAlert')
  })
  
  // Input malicious payload
  cy.get(selector).clear().type(payload)
  
  // Submit form or trigger action
  cy.get('form').submit()
  
  // Verify XSS was prevented
  cy.get('@windowAlert').should('not.have.been.called')
  
  // Check that payload is escaped in DOM
  cy.get('body').should('not.contain', '<script>')
  cy.get('body').should('not.contain', 'javascript:')
})

// Test for SQL injection vulnerabilities
Cypress.Commands.add('testSQLInjection', (selector: string, payload: string) => {
  cy.intercept('**', (req) => {
    // Check that SQL injection patterns are not in the request
    const bodyStr = JSON.stringify(req.body)
    const urlStr = req.url
    
    expect(bodyStr).to.not.include('DROP TABLE')
    expect(bodyStr).to.not.include('UNION SELECT')
    expect(bodyStr).to.not.include("OR '1'='1'")
    expect(urlStr).to.not.include('DROP%20TABLE')
    expect(urlStr).to.not.include('UNION%20SELECT')
    
    req.continue()
  }).as('apiRequest')
  
  cy.get(selector).clear().type(payload)
  cy.get('form').submit()
  
  cy.wait('@apiRequest')
})

// Check for security headers
Cypress.Commands.add('checkSecurityHeaders', () => {
  cy.request('/').then((response) => {
    // Check for essential security headers
    expect(response.headers).to.have.property('x-frame-options')
    expect(response.headers).to.have.property('x-content-type-options', 'nosniff')
    expect(response.headers).to.have.property('x-xss-protection')
    expect(response.headers).to.have.property('strict-transport-security')
    expect(response.headers).to.have.property('content-security-policy')
    expect(response.headers).to.have.property('referrer-policy')
    
    // Check CSP is restrictive
    const csp = response.headers['content-security-policy']
    expect(csp).to.include("default-src 'self'")
    expect(csp).to.not.include("'unsafe-inline'")
    expect(csp).to.not.include("'unsafe-eval'")
    
    // Check HSTS is properly configured
    const hsts = response.headers['strict-transport-security']
    expect(hsts).to.include('max-age=')
    expect(hsts).to.include('includeSubDomains')
  })
})

// Test CSRF protection
Cypress.Commands.add('testCSRF', (url: string, method: string, body?: any) => {
  // First, make request without CSRF token
  cy.request({
    method,
    url,
    body,
    failOnStatusCode: false,
    headers: {
      'Content-Type': 'application/json'
    }
  }).then((response) => {
    // Should be rejected due to missing CSRF token
    expect(response.status).to.be.oneOf([403, 400])
    expect(response.body.error).to.contain('CSRF')
  })
  
  // Then test with invalid CSRF token
  cy.request({
    method,
    url,
    body,
    failOnStatusCode: false,
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': 'invalid-token'
    }
  }).then((response) => {
    // Should be rejected due to invalid CSRF token
    expect(response.status).to.be.oneOf([403, 400])
    expect(response.body.error).to.contain('CSRF')
  })
})

// Test rate limiting
Cypress.Commands.add('testRateLimit', (url: string, requestCount: number) => {
  const requests = []
  
  for (let i = 0; i < requestCount; i++) {
    requests.push(
      cy.request({
        url,
        failOnStatusCode: false
      })
    )
  }
  
  cy.wrap(Promise.all(requests)).then((responses) => {
    // Should have some rate-limited responses
    const rateLimitedCount = responses.filter(r => r.status === 429).length
    expect(rateLimitedCount).to.be.greaterThan(0)
    
    // Check rate limit headers
    const rateLimitedResponse = responses.find(r => r.status === 429)
    if (rateLimitedResponse) {
      expect(rateLimitedResponse.headers).to.have.property('x-ratelimit-limit')
      expect(rateLimitedResponse.headers).to.have.property('x-ratelimit-remaining')
      expect(rateLimitedResponse.headers).to.have.property('x-ratelimit-reset')
    }
  })
})

// Check for sensitive data exposure
Cypress.Commands.add('checkDataExposure', () => {
  // Check localStorage for sensitive data
  cy.window().then((win) => {
    const localStorage = win.localStorage
    const sessionStorage = win.sessionStorage
    
    Object.keys(localStorage).forEach(key => {
      const value = localStorage.getItem(key)
      
      // Should not contain sensitive patterns
      expect(value).to.not.match(/password/i)
      expect(value).to.not.match(/secret/i)
      expect(value).to.not.match(/private.*key/i)
      expect(value).to.not.match(/api.*key/i)
      expect(value).to.not.match(/\d{4}-\d{4}-\d{4}-\d{4}/) // Credit card pattern
      expect(value).to.not.match(/\d{3}-\d{2}-\d{4}/) // SSN pattern
    })
    
    Object.keys(sessionStorage).forEach(key => {
      const value = sessionStorage.getItem(key)
      
      expect(value).to.not.match(/password/i)
      expect(value).to.not.match(/secret/i)
      expect(value).to.not.match(/private.*key/i)
    })
  })
  
  // Check cookies for secure flags
  cy.getCookies().then(cookies => {
    cookies.forEach(cookie => {
      if (cookie.name.includes('session') || cookie.name.includes('auth')) {
        expect(cookie.secure).to.be.true
        expect(cookie.httpOnly).to.be.true
        expect(cookie.sameSite).to.be.oneOf(['strict', 'lax'])
      }
    })
  })
  
  // Check for exposed API endpoints
  cy.request({
    url: '/api',
    failOnStatusCode: false
  }).then(response => {
    // Should not expose API documentation or debug info
    expect(response.body).to.not.include('swagger')
    expect(response.body).to.not.include('debug')
    expect(response.body).to.not.include('stack trace')
  })
})