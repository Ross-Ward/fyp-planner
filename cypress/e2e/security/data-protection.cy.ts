describe('Data Protection and Privacy Tests', () => {
  describe('Data Encryption', () => {
    it('should encrypt sensitive data in transit', () => {
      cy.loginAsStudent()
      
      // Intercept API requests to check for HTTPS
      cy.intercept('GET', '/api/projects', (req) => {
        expect(req.url).to.include('https://')
        req.reply({ fixture: 'projects.json' })
      }).as('getProjects')
      
      cy.visit('/dashboard')
      cy.wait('@getProjects')
    })

    it('should not expose sensitive data in client-side storage', () => {
      cy.loginAsStudent()
      
      // Check localStorage for sensitive data
      cy.window().then((win) => {
        const localStorage = win.localStorage
        const sessionStorage = win.sessionStorage
        
        // Check that passwords are not stored
        Object.keys(localStorage).forEach(key => {
          const value = localStorage.getItem(key)
          expect(value).to.not.include('password')
          expect(value).to.not.include('token') // Raw tokens should not be stored
        })
        
        Object.keys(sessionStorage).forEach(key => {
          const value = sessionStorage.getItem(key)
          expect(value).to.not.include('password')
        })
      })
    })

    it('should hash passwords before transmission', () => {
      cy.visit('/auth/signin')
      
      cy.intercept('POST', '/api/auth/signin', (req) => {
        // Password should be hashed or encrypted
        expect(req.body.password).to.not.equal('password123')
        expect(req.body.password.length).to.be.greaterThan(20)
        
        req.reply({
          statusCode: 200,
          body: { success: true, user: { id: '1', email: 'test@example.com' } }
        })
      }).as('signin')
      
      cy.get('[data-testid="email-input"]').type('test@example.com')
      cy.get('[data-testid="password-input"]').type('password123')
      cy.get('[data-testid="signin-button"]').click()
      
      cy.wait('@signin')
    })
  })

  describe('Personal Data Protection', () => {
    beforeEach(() => {
      cy.loginAsStudent()
    })

    it('should allow users to view their personal data', () => {
      cy.visit('/dashboard/settings/privacy')
      
      cy.get('[data-testid="data-export-button"]').click()
      cy.get('[data-testid="export-modal"]').should('be.visible')
      
      // Request data export
      cy.get('[data-testid="confirm-export-button"]').click()
      
      cy.intercept('POST', '/api/users/export-data', {
        statusCode: 200,
        body: { 
          success: true, 
          message: 'Data export will be sent to your email',
          exportId: 'export-123'
        }
      }).as('exportData')
      
      cy.wait('@exportData')
      cy.get('[data-testid="export-success-message"]').should('be.visible')
    })

    it('should allow users to delete their account', () => {
      cy.visit('/dashboard/settings/privacy')
      
      cy.get('[data-testid="delete-account-button"]').click()
      cy.get('[data-testid="delete-confirmation-modal"]').should('be.visible')
      
      // Confirm account deletion
      cy.get('[data-testid="confirm-delete-input"]').type('DELETE')
      cy.get('[data-testid="final-delete-button"]').click()
      
      cy.intercept('DELETE', '/api/users/account', {
        statusCode: 200,
        body: { success: true, message: 'Account deleted successfully' }
      }).as('deleteAccount')
      
      cy.wait('@deleteAccount')
      cy.url().should('include', '/')
    })

    it('should allow users to modify data sharing preferences', () => {
      cy.visit('/dashboard/settings/privacy')
      
      // Check current preferences
      cy.get('[data-testid="analytics-sharing-toggle"]').should('be.visible')
      cy.get('[data-testid="research-participation-toggle"]').should('be.visible')
      cy.get('[data-testid="marketing-communications-toggle"]').should('be.visible')
      
      // Modify preferences
      cy.get('[data-testid="analytics-sharing-toggle"]').click()
      cy.get('[data-testid="save-preferences-button"]').click()
      
      cy.intercept('PUT', '/api/users/privacy-preferences', {
        statusCode: 200,
        body: { success: true }
      }).as('updatePreferences')
      
      cy.wait('@updatePreferences')
      cy.get('[data-testid="preferences-saved-message"]').should('be.visible')
    })

    it('should implement data retention policies', () => {
      // Check that old data is automatically deleted
      cy.request('/api/users/data-retention-info').then(response => {
        expect(response.status).to.equal(200)
        expect(response.body).to.have.property('retentionPeriod')
        expect(response.body).to.have.property('lastCleanup')
        expect(response.body).to.have.property('nextCleanup')
      })
    })
  })

  describe('GDPR Compliance', () => {
    it('should display privacy policy and terms of service', () => {
      cy.visit('/')
      
      cy.get('[data-testid="privacy-policy-link"]').should('be.visible')
      cy.get('[data-testid="terms-of-service-link"]').should('be.visible')
      
      // Check privacy policy content
      cy.get('[data-testid="privacy-policy-link"]').click()
      cy.url().should('include', '/privacy-policy')
      cy.get('[data-testid="privacy-policy-content"]').should('be.visible')
      cy.get('[data-testid="privacy-policy-content"]').should('contain', 'data processing')
      cy.get('[data-testid="privacy-policy-content"]').should('contain', 'your rights')
    })

    it('should obtain consent for data processing', () => {
      cy.visit('/auth/signup')
      
      // Check for consent checkboxes
      cy.get('[data-testid="terms-consent-checkbox"]').should('be.visible')
      cy.get('[data-testid="privacy-consent-checkbox"]').should('be.visible')
      cy.get('[data-testid="marketing-consent-checkbox"]').should('be.visible')
      
      // Should not allow signup without required consents
      cy.get('[data-testid="email-input"]').type('test@example.com')
      cy.get('[data-testid="password-input"]').type('Password123!')
      cy.get('[data-testid="confirm-password-input"]').type('Password123!')
      cy.get('[data-testid="first-name-input"]').type('Test')
      cy.get('[data-testid="last-name-input"]').type('User')
      cy.get('[data-testid="role-select"]').select('STUDENT')
      
      cy.get('[data-testid="signup-button"]').click()
      cy.get('[data-testid="consent-error"]').should('contain', 'You must accept the terms and privacy policy')
      
      // Accept required consents
      cy.get('[data-testid="terms-consent-checkbox"]').check()
      cy.get('[data-testid="privacy-consent-checkbox"]').check()
      
      cy.get('[data-testid="signup-button"]').click()
      // Should proceed with signup
    })

    it('should provide data portability', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/settings/privacy')
      
      cy.get('[data-testid="data-portability-section"]').should('be.visible')
      cy.get('[data-testid="export-data-button"]').click()
      
      // Select data types to export
      cy.get('[data-testid="export-projects-checkbox"]').check()
      cy.get('[data-testid="export-files-checkbox"]').check()
      cy.get('[data-testid="export-messages-checkbox"]').check()
      
      cy.get('[data-testid="export-format-select"]').select('JSON')
      cy.get('[data-testid="start-export-button"]').click()
      
      cy.intercept('POST', '/api/users/data-export', {
        statusCode: 200,
        body: { 
          success: true, 
          exportId: 'export-456',
          estimatedTime: '5 minutes'
        }
      }).as('startExport')
      
      cy.wait('@startExport')
      cy.get('[data-testid="export-started-message"]').should('be.visible')
    })

    it('should handle data subject access requests', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/settings/privacy')
      
      cy.get('[data-testid="access-request-button"]').click()
      cy.get('[data-testid="access-request-form"]').should('be.visible')
      
      cy.get('[data-testid="request-type-select"]').select('Data Access')
      cy.get('[data-testid="request-description-textarea"]').type('I would like to know what personal data you have about me')
      cy.get('[data-testid="submit-request-button"]').click()
      
      cy.intercept('POST', '/api/users/access-request', {
        statusCode: 200,
        body: { 
          success: true, 
          requestId: 'req-789',
          responseTime: '30 days'
        }
      }).as('submitRequest')
      
      cy.wait('@submitRequest')
      cy.get('[data-testid="request-submitted-message"]').should('be.visible')
    })
  })

  describe('Data Anonymization', () => {
    beforeEach(() => {
      cy.loginAsStudent()
    })

    it('should anonymize data in analytics', () => {
      cy.request('/api/analytics/usage-stats').then(response => {
        expect(response.status).to.equal(200)
        
        // Check that personal identifiers are not included
        response.body.forEach(record => {
          expect(record).to.not.have.property('email')
          expect(record).to.not.have.property('firstName')
          expect(record).to.not.have.property('lastName')
          expect(record).to.not.have.property('studentNumber')
          
          // Should have anonymized identifiers
          expect(record).to.have.property('userId')
          expect(record.userId).to.match(/^anon_[a-f0-9]+$/)
        })
      })
    })

    it('should pseudonymize data for research purposes', () => {
      cy.request('/api/research/participation-data').then(response => {
        expect(response.status).to.equal(200)
        
        response.body.forEach(record => {
          // Should use pseudonyms instead of real identifiers
          expect(record.participantId).to.match(/^p_[a-f0-9]+$/)
          expect(record).to.not.have.property('realUserId')
          expect(record).to.not.have.property('email')
        })
      })
    })
  })

  describe('Audit Logging', () => {
    beforeEach(() => {
      cy.loginAsStudent()
    })

    it('should log data access events', () => {
      // Access sensitive data
      cy.visit('/dashboard/submissions')
      cy.get('[data-testid="submission-item"]').first().click()
      
      // Check audit log
      cy.request('/api/users/audit-log').then(response => {
        expect(response.status).to.equal(200)
        
        const accessLog = response.body.find(log => log.action === 'VIEW_SUBMISSION')
        expect(accessLog).to.exist
        expect(accessLog.timestamp).to.exist
        expect(accessLog.ipAddress).to.exist
        expect(accessLog.userAgent).to.exist
      })
    })

    it('should log data modification events', () => {
      // Modify profile data
      cy.visit('/dashboard/settings/profile')
      cy.get('[data-testid="first-name-input"]').clear().type('Updated Name')
      cy.get('[data-testid="save-profile-button"]').click()
      
      // Check audit log
      cy.request('/api/users/audit-log').then(response => {
        const modificationLog = response.body.find(log => log.action === 'UPDATE_PROFILE')
        expect(modificationLog).to.exist
        expect(modificationLog.changes).to.include('firstName')
        expect(modificationLog.oldValue).to.exist
        expect(modificationLog.newValue).to.exist
      })
    })

    it('should log data export events', () => {
      cy.visit('/dashboard/settings/privacy')
      cy.get('[data-testid="export-data-button"]').click()
      cy.get('[data-testid="confirm-export-button"]').click()
      
      // Check audit log
      cy.request('/api/users/audit-log').then(response => {
        const exportLog = response.body.find(log => log.action === 'DATA_EXPORT')
        expect(exportLog).to.exist
        expect(exportLog.exportType).to.exist
        expect(exportLog.dataTypes).to.be.an('array')
      })
    })
  })

  describe('Data Breach Prevention', () => {
    it('should detect and prevent data exfiltration attempts', () => {
      cy.loginAsStudent()
      
      // Attempt to access large amounts of data rapidly
      const rapidRequests = []
      for (let i = 0; i < 100; i++) {
        rapidRequests.push(
          cy.request({
            url: '/api/projects',
            failOnStatusCode: false
          })
        )
      }
      
      // Should be rate limited
      cy.wrap(Promise.all(rapidRequests)).then(responses => {
        const rateLimitedResponses = responses.filter(r => r.status === 429)
        expect(rateLimitedResponses.length).to.be.greaterThan(0)
      })
    })

    it('should monitor for unusual access patterns', () => {
      cy.loginAsStudent()
      
      // Access data from unusual location (simulated)
      cy.request({
        url: '/api/projects',
        headers: {
          'X-Forwarded-For': '192.168.1.100', // Unusual IP
          'User-Agent': 'Automated-Tool/1.0'   // Unusual user agent
        }
      }).then(response => {
        expect(response.status).to.equal(200)
        
        // Check that security alert was generated
        cy.request('/api/security/alerts').then(alertResponse => {
          const suspiciousAccessAlert = alertResponse.body.find(
            alert => alert.type === 'SUSPICIOUS_ACCESS'
          )
          expect(suspiciousAccessAlert).to.exist
        })
      })
    })

    it('should implement data loss prevention', () => {
      cy.loginAsStudent()
      
      // Try to upload file with sensitive data patterns
      const sensitiveContent = 'SSN: 123-45-6789, Credit Card: 4111-1111-1111-1111'
      
      cy.visit('/dashboard/files')
      cy.get('[data-testid="file-input"]').selectFile({
        contents: Cypress.Buffer.from(sensitiveContent),
        fileName: 'sensitive-data.txt',
        mimeType: 'text/plain'
      })
      
      // Should be blocked or flagged
      cy.get('[data-testid="dlp-warning"]').should('be.visible')
      cy.get('[data-testid="dlp-warning"]').should('contain', 'sensitive information detected')
    })
  })

  describe('Cookie and Tracking Protection', () => {
    it('should implement proper cookie policies', () => {
      cy.visit('/')
      
      // Check for cookie consent banner
      cy.get('[data-testid="cookie-consent-banner"]').should('be.visible')
      cy.get('[data-testid="cookie-settings-button"]').should('be.visible')
      
      // Check cookie settings
      cy.get('[data-testid="cookie-settings-button"]').click()
      cy.get('[data-testid="cookie-preferences-modal"]').should('be.visible')
      
      // Should allow granular cookie control
      cy.get('[data-testid="essential-cookies-toggle"]').should('be.disabled') // Always required
      cy.get('[data-testid="analytics-cookies-toggle"]').should('be.enabled')
      cy.get('[data-testid="marketing-cookies-toggle"]').should('be.enabled')
    })

    it('should respect Do Not Track headers', () => {
      // Set Do Not Track header
      cy.visit('/', {
        headers: {
          'DNT': '1'
        }
      })
      
      // Check that tracking is disabled
      cy.window().then((win) => {
        expect(win.gtag).to.be.undefined // Google Analytics should not be loaded
        expect(win.fbq).to.be.undefined  // Facebook Pixel should not be loaded
      })
    })

    it('should minimize data collection', () => {
      cy.visit('/')
      
      // Check that only essential cookies are set by default
      cy.getCookies().then(cookies => {
        const nonEssentialCookies = cookies.filter(cookie => 
          !cookie.name.includes('session') && 
          !cookie.name.includes('csrf') &&
          !cookie.name.includes('auth')
        )
        
        expect(nonEssentialCookies.length).to.equal(0)
      })
    })
  })
})