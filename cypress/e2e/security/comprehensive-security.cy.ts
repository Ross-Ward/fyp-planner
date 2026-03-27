/**
 * Comprehensive Security Testing Suite
 * Tests authentication, authorization, data protection, and security vulnerabilities
 */

describe('Comprehensive Security Testing', () => {
  beforeEach(() => {
    // Clear any existing sessions
    cy.clearCookies();
    cy.clearLocalStorage();
    cy.clearSessionStorage();
  });

  describe('Authentication Security', () => {
    it('should enforce strong password policy', () => {
      cy.visit('/auth/signup');
      
      const weakPasswords = ['123456', 'password', 'admin', 'test'];
      
      weakPasswords.forEach(password => {
        cy.get('[data-testid="email-input"]').clear().type('test@example.com');
        cy.get('[data-testid="password-input"]').clear().type(password);
        cy.get('[data-testid="confirm-password-input"]').clear().type(password);
        cy.get('[data-testid="first-name-input"]').clear().type('Test');
        cy.get('[data-testid="last-name-input"]').clear().type('User');
        cy.get('[data-testid="role-select"]').select('student');
        
        cy.get('[data-testid="signup-button"]').click();
        
        // Should show password strength error
        cy.get('[data-testid="password-error"]')
          .should('be.visible')
          .and('contain', 'Password does not meet requirements');
      });
    });

    it('should prevent brute force attacks', () => {
      cy.visit('/auth/signin');
      
      // Attempt multiple failed logins
      for (let i = 0; i < 6; i++) {
        cy.get('[data-testid="email-input"]').clear().type('test@example.com');
        cy.get('[data-testid="password-input"]').clear().type(`wrongpassword${i}`);
        cy.get('[data-testid="signin-button"]').click();
        
        if (i < 5) {
          cy.get('[data-testid="error-message"]')
            .should('contain', 'Invalid credentials');
        }
      }
      
      // After 5 attempts, should be rate limited
      cy.get('[data-testid="error-message"]')
        .should('contain', 'Too many attempts')
        .or('contain', 'Account temporarily locked');
    });

    it('should not expose account enumeration', () => {
      cy.visit('/auth/signin');
      
      // Test with non-existent email
      cy.get('[data-testid="email-input"]').type('nonexistent@example.com');
      cy.get('[data-testid="password-input"]').type('wrongpassword');
      cy.get('[data-testid="signin-button"]').click();
      
      cy.get('[data-testid="error-message"]').then($nonExistentError => {
        const nonExistentMessage = $nonExistentError.text();
        
        // Test with existing email but wrong password
        cy.get('[data-testid="email-input"]').clear().type('admin@example.com');
        cy.get('[data-testid="password-input"]').clear().type('wrongpassword');
        cy.get('[data-testid="signin-button"]').click();
        
        cy.get('[data-testid="error-message"]').then($existingError => {
          const existingMessage = $existingError.text();
          
          // Error messages should be identical
          expect(nonExistentMessage).to.equal(existingMessage);
        });
      });
    });

    it('should implement secure password reset', () => {
      cy.visit('/auth/forgot-password');
      
      cy.get('[data-testid="email-input"]').type('test@example.com');
      cy.get('[data-testid="reset-button"]').click();
      
      // Should not expose whether email exists
      cy.get('[data-testid="success-message"]')
        .should('contain', 'If an account exists')
        .and('not.contain', 'Email sent')
        .and('not.contain', 'User found');
      
      // Check that reset token is not exposed in response
      cy.window().then((win) => {
        cy.wrap(win.fetch).should('not.exist');
      });
    });

    it('should enforce MFA when enabled', () => {
      // Login as user with MFA enabled
      cy.loginWithMFA('mfa-user@example.com', 'password123');
      
      // Should be redirected to MFA verification
      cy.url().should('include', '/auth/mfa');
      
      // Try to access protected resource without MFA
      cy.visit('/dashboard');
      cy.url().should('include', '/auth/mfa');
      
      // Complete MFA verification
      cy.get('[data-testid="mfa-code-input"]').type('123456');
      cy.get('[data-testid="verify-button"]').click();
      
      // Should now be able to access dashboard
      cy.url().should('include', '/dashboard');
    });
  });

  describe('Authorization Security', () => {
    it('should prevent horizontal privilege escalation', () => {
      // Login as student
      cy.loginAsStudent();
      
      // Try to access another student's project
      cy.request({
        method: 'GET',
        url: '/api/projects/999999',
        failOnStatusCode: false
      }).then((response) => {
        expect(response.status).to.be.oneOf([403, 404]);
      });
      
      // Try to access another student's files
      cy.request({
        method: 'GET',
        url: '/api/files/999999',
        failOnStatusCode: false
      }).then((response) => {
        expect(response.status).to.be.oneOf([403, 404]);
      });
    });

    it('should prevent vertical privilege escalation', () => {
      // Login as student
      cy.loginAsStudent();
      
      // Try to access admin endpoints
      const adminEndpoints = [
        '/api/admin/users',
        '/api/admin/system',
        '/api/admin/settings'
      ];
      
      adminEndpoints.forEach(endpoint => {
        cy.request({
          method: 'GET',
          url: endpoint,
          failOnStatusCode: false
        }).then((response) => {
          expect(response.status).to.equal(403);
        });
      });
      
      // Try to access lecturer endpoints
      const lecturerEndpoints = [
        '/api/lecturer/dashboard',
        '/api/lecturer/students',
        '/api/lecturer/grading'
      ];
      
      lecturerEndpoints.forEach(endpoint => {
        cy.request({
          method: 'GET',
          url: endpoint,
          failOnStatusCode: false
        }).then((response) => {
          expect(response.status).to.equal(403);
        });
      });
    });

    it('should enforce role-based access control', () => {
      const roleTests = [
        {
          role: 'student',
          allowedPaths: ['/dashboard', '/projects', '/submissions'],
          deniedPaths: ['/admin', '/lecturer/dashboard']
        },
        {
          role: 'lecturer',
          allowedPaths: ['/dashboard', '/students', '/grading'],
          deniedPaths: ['/admin/users', '/admin/system']
        },
        {
          role: 'admin',
          allowedPaths: ['/dashboard', '/admin', '/system'],
          deniedPaths: []
        }
      ];
      
      roleTests.forEach(test => {
        cy.loginAs(test.role);
        
        // Test allowed paths
        test.allowedPaths.forEach(path => {
          cy.visit(path);
          cy.url().should('include', path);
        });
        
        // Test denied paths
        test.deniedPaths.forEach(path => {
          cy.visit(path, { failOnStatusCode: false });
          cy.url().should('not.include', path);
        });
        
        cy.logout();
      });
    });

    it('should validate direct object references', () => {
      cy.loginAsStudent();
      
      const maliciousIds = [
        '../admin',
        '../../etc/passwd',
        'null',
        'undefined',
        '<script>alert(1)</script>',
        '"; DROP TABLE users; --'
      ];
      
      maliciousIds.forEach(id => {
        cy.request({
          method: 'GET',
          url: `/api/projects/${encodeURIComponent(id)}`,
          failOnStatusCode: false
        }).then((response) => {
          expect(response.status).to.be.oneOf([400, 403, 404]);
        });
      });
    });
  });

  describe('Session Security', () => {
    it('should regenerate session ID after login', () => {
      cy.visit('/auth/signin');
      
      // Get initial session cookie
      cy.getCookie('session').then(initialCookie => {
        const initialSessionId = initialCookie?.value;
        
        // Login
        cy.get('[data-testid="email-input"]').type('student@example.com');
        cy.get('[data-testid="password-input"]').type('password123');
        cy.get('[data-testid="signin-button"]').click();
        
        // Check that session ID changed
        cy.getCookie('session').then(newCookie => {
          const newSessionId = newCookie?.value;
          expect(newSessionId).to.not.equal(initialSessionId);
        });
      });
    });

    it('should have secure session configuration', () => {
      cy.loginAsStudent();
      
      cy.getCookie('session').then(cookie => {
        // Session cookie should be httpOnly and secure
        expect(cookie).to.have.property('httpOnly', true);
        expect(cookie).to.have.property('secure', true);
        expect(cookie).to.have.property('sameSite', 'strict');
      });
    });

    it('should handle session timeout', () => {
      cy.loginAsStudent();
      
      // Mock expired session
      cy.setCookie('session', 'expired-session-token');
      
      // Try to access protected resource
      cy.visit('/dashboard');
      
      // Should be redirected to login
      cy.url().should('include', '/auth/signin');
    });

    it('should prevent session hijacking', () => {
      // Try to use arbitrary session token
      cy.setCookie('session', 'hijacked-session-token');
      
      cy.visit('/dashboard', { failOnStatusCode: false });
      
      // Should be redirected to login
      cy.url().should('include', '/auth/signin');
    });
  });

  describe('Input Validation and XSS Protection', () => {
    it('should prevent XSS in form inputs', () => {
      cy.loginAsStudent();
      cy.visit('/projects/new');
      
      const xssPayloads = [
        '<script>alert("xss")</script>',
        '<img src=x onerror=alert(1)>',
        'javascript:alert(1)',
        '<svg onload=alert(1)>',
        '"><script>alert(1)</script>'
      ];
      
      xssPayloads.forEach(payload => {
        cy.get('[data-testid="project-title"]').clear().type(payload);
        cy.get('[data-testid="project-description"]').clear().type(payload);
        cy.get('[data-testid="create-project-button"]').click();
        
        // Check that payload is properly encoded in display
        cy.get('[data-testid="project-title-display"]').should(($el) => {
          const text = $el.text();
          expect(text).to.not.include('<script>');
          expect(text).to.not.include('javascript:');
          expect(text).to.not.include('onerror');
        });
      });
    });

    it('should sanitize rich text content', () => {
      cy.loginAsLecturer();
      cy.visit('/feedback/new');
      
      const maliciousContent = `
        <script>alert('xss')</script>
        <iframe src="javascript:alert(1)"></iframe>
        <object data="javascript:alert(1)"></object>
        <embed src="javascript:alert(1)">
        <link rel="stylesheet" href="javascript:alert(1)">
      `;
      
      cy.get('[data-testid="feedback-editor"]').type(maliciousContent);
      cy.get('[data-testid="submit-feedback"]').click();
      
      // Check that malicious tags are removed
      cy.get('[data-testid="feedback-content"]').should(($el) => {
        const html = $el.html();
        expect(html).to.not.include('<script>');
        expect(html).to.not.include('<iframe>');
        expect(html).to.not.include('<object>');
        expect(html).to.not.include('<embed>');
        expect(html).to.not.include('javascript:');
      });
    });

    it('should validate file upload security', () => {
      cy.loginAsStudent();
      cy.visit('/files/upload');
      
      // Test malicious file types
      const maliciousFiles = [
        { name: 'malware.exe', type: 'application/x-msdownload' },
        { name: 'script.php', type: 'application/x-php' },
        { name: 'shell.jsp', type: 'application/x-jsp' },
        { name: '../../../etc/passwd', type: 'text/plain' }
      ];
      
      maliciousFiles.forEach(file => {
        cy.fixture('test-files/malicious.txt').then(fileContent => {
          const blob = new Blob([fileContent], { type: file.type });
          const testFile = new File([blob], file.name, { type: file.type });
          
          cy.get('[data-testid="file-upload"]').selectFile(testFile, { force: true });
          cy.get('[data-testid="upload-button"]').click();
          
          // Should show error for malicious file
          cy.get('[data-testid="upload-error"]')
            .should('be.visible')
            .and('contain', 'File type not allowed');
        });
      });
    });

    it('should prevent SQL injection', () => {
      cy.loginAsStudent();
      
      const sqlPayloads = [
        "'; DROP TABLE users; --",
        "' OR '1'='1",
        "' UNION SELECT * FROM users --",
        "admin'--"
      ];
      
      sqlPayloads.forEach(payload => {
        // Test search functionality
        cy.visit('/projects');
        cy.get('[data-testid="search-input"]').type(payload);
        cy.get('[data-testid="search-button"]').click();
        
        // Should not expose SQL errors
        cy.get('body').should('not.contain', 'SQL');
        cy.get('body').should('not.contain', 'mysql');
        cy.get('body').should('not.contain', 'postgresql');
        cy.get('body').should('not.contain', 'syntax error');
      });
    });
  });

  describe('Data Protection and Privacy', () => {
    it('should encrypt sensitive data in transit', () => {
      cy.request('/api/health').then((response) => {
        // Check for HTTPS enforcement
        expect(response.headers).to.have.property('strict-transport-security');
      });
    });

    it('should implement proper CORS policy', () => {
      cy.request({
        method: 'OPTIONS',
        url: '/api/projects',
        headers: {
          'Origin': 'http://malicious-site.com',
          'Access-Control-Request-Method': 'GET'
        },
        failOnStatusCode: false
      }).then((response) => {
        // Should not allow arbitrary origins
        expect(response.headers['access-control-allow-origin']).to.not.equal('*');
      });
    });

    it('should have secure security headers', () => {
      cy.request('/').then((response) => {
        const headers = response.headers;
        
        // Check for required security headers
        expect(headers).to.have.property('x-frame-options');
        expect(headers).to.have.property('x-content-type-options', 'nosniff');
        expect(headers).to.have.property('x-xss-protection');
        expect(headers).to.have.property('content-security-policy');
        expect(headers).to.have.property('strict-transport-security');
      });
    });

    it('should implement Content Security Policy', () => {
      cy.visit('/');
      
      // Check that CSP prevents inline scripts
      cy.window().then((win) => {
        const script = win.document.createElement('script');
        script.innerHTML = 'window.xssTest = true;';
        win.document.head.appendChild(script);
        
        // XSS test should not execute
        expect(win.xssTest).to.be.undefined;
      });
    });

    it('should protect against clickjacking', () => {
      cy.request('/').then((response) => {
        const xFrameOptions = response.headers['x-frame-options'];
        expect(xFrameOptions).to.be.oneOf(['DENY', 'SAMEORIGIN']);
      });
    });

    it('should implement data retention policies', () => {
      cy.loginAsAdmin();
      cy.visit('/admin/data-retention');
      
      // Check that data retention settings exist
      cy.get('[data-testid="retention-policy"]').should('exist');
      cy.get('[data-testid="data-cleanup"]').should('exist');
      
      // Test data deletion functionality
      cy.get('[data-testid="delete-old-data"]').click();
      cy.get('[data-testid="confirm-deletion"]').click();
      
      cy.get('[data-testid="deletion-success"]')
        .should('be.visible')
        .and('contain', 'Data cleanup completed');
    });
  });

  describe('API Security', () => {
    it('should implement rate limiting', () => {
      const requests = Array.from({ length: 20 }, (_, i) => 
        cy.request({
          method: 'GET',
          url: '/api/health',
          failOnStatusCode: false
        })
      );
      
      // At least one request should be rate limited
      cy.wrap(Promise.all(requests)).then((responses) => {
        const rateLimited = responses.some(response => response.status === 429);
        expect(rateLimited).to.be.true;
      });
    });

    it('should validate API input parameters', () => {
      cy.loginAsStudent();
      
      const maliciousInputs = [
        { title: '<script>alert(1)</script>' },
        { title: '"; DROP TABLE projects; --' },
        { title: '../../../etc/passwd' },
        { title: 'x'.repeat(10000) } // Very long input
      ];
      
      maliciousInputs.forEach(input => {
        cy.request({
          method: 'POST',
          url: '/api/projects',
          body: input,
          failOnStatusCode: false
        }).then((response) => {
          // Should validate and reject malicious input
          expect(response.status).to.be.oneOf([400, 422]);
        });
      });
    });

    it('should not expose sensitive information in errors', () => {
      // Test with malformed request
      cy.request({
        method: 'POST',
        url: '/api/projects',
        body: { invalid: 'data' },
        failOnStatusCode: false
      }).then((response) => {
        const responseText = JSON.stringify(response.body).toLowerCase();
        
        // Should not expose internal details
        expect(responseText).to.not.include('stack trace');
        expect(responseText).to.not.include('database');
        expect(responseText).to.not.include('internal server error');
        expect(responseText).to.not.include('prisma');
      });
    });

    it('should implement proper authentication for API endpoints', () => {
      const protectedEndpoints = [
        '/api/projects',
        '/api/tasks',
        '/api/files',
        '/api/messages',
        '/api/user/profile'
      ];
      
      protectedEndpoints.forEach(endpoint => {
        cy.request({
          method: 'GET',
          url: endpoint,
          failOnStatusCode: false
        }).then((response) => {
          expect(response.status).to.equal(401);
        });
      });
    });
  });

  describe('Privacy Compliance', () => {
    it('should implement GDPR data portability', () => {
      cy.loginAsStudent();
      cy.visit('/settings/privacy');
      
      // Test data export functionality
      cy.get('[data-testid="export-data"]').click();
      cy.get('[data-testid="confirm-export"]').click();
      
      cy.get('[data-testid="export-success"]')
        .should('be.visible')
        .and('contain', 'Data export initiated');
    });

    it('should implement right to be forgotten', () => {
      cy.loginAsStudent();
      cy.visit('/settings/privacy');
      
      // Test account deletion
      cy.get('[data-testid="delete-account"]').click();
      cy.get('[data-testid="confirm-deletion"]').type('DELETE');
      cy.get('[data-testid="final-delete"]').click();
      
      cy.get('[data-testid="deletion-success"]')
        .should('be.visible')
        .and('contain', 'Account deletion initiated');
    });

    it('should implement consent management', () => {
      cy.visit('/');
      
      // Check for cookie consent banner
      cy.get('[data-testid="cookie-consent"]').should('be.visible');
      
      // Test consent preferences
      cy.get('[data-testid="manage-preferences"]').click();
      cy.get('[data-testid="analytics-consent"]').uncheck();
      cy.get('[data-testid="marketing-consent"]').uncheck();
      cy.get('[data-testid="save-preferences"]').click();
      
      // Verify preferences are saved
      cy.getCookie('analytics').should('not.exist');
      cy.getCookie('marketing').should('not.exist');
    });

    it('should implement data minimization', () => {
      cy.loginAsStudent();
      
      // Check that only necessary data is collected
      cy.request('/api/user/profile').then((response) => {
        const userData = response.body;
        
        // Should not contain unnecessary sensitive data
        expect(userData).to.not.have.property('password');
        expect(userData).to.not.have.property('ssn');
        expect(userData).to.not.have.property('creditCard');
      });
    });
  });

  describe('Audit and Monitoring', () => {
    it('should log security events', () => {
      // Attempt unauthorized access
      cy.request({
        method: 'GET',
        url: '/api/admin/users',
        failOnStatusCode: false
      });
      
      // Login as admin to check logs
      cy.loginAsAdmin();
      cy.visit('/admin/security-logs');
      
      // Should show unauthorized access attempt
      cy.get('[data-testid="security-log"]')
        .should('contain', 'Unauthorized access attempt')
        .and('contain', '/api/admin/users');
    });

    it('should monitor for suspicious activity', () => {
      cy.loginAsAdmin();
      cy.visit('/admin/security-monitoring');
      
      // Check for security monitoring dashboard
      cy.get('[data-testid="failed-logins"]').should('exist');
      cy.get('[data-testid="suspicious-ips"]').should('exist');
      cy.get('[data-testid="security-alerts"]').should('exist');
    });

    it('should implement incident response', () => {
      cy.loginAsAdmin();
      cy.visit('/admin/security-incidents');
      
      // Test incident creation
      cy.get('[data-testid="create-incident"]').click();
      cy.get('[data-testid="incident-type"]').select('Data Breach');
      cy.get('[data-testid="incident-description"]').type('Test security incident');
      cy.get('[data-testid="severity"]').select('High');
      cy.get('[data-testid="create-incident-button"]').click();
      
      // Should create incident and trigger response
      cy.get('[data-testid="incident-created"]')
        .should('be.visible')
        .and('contain', 'Security incident created');
    });
  });
});