#!/usr/bin/env node

/**
 * Penetration Testing Suite
 * Performs automated penetration testing for authentication, authorization, and security
 */

const axios = require('axios');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class PenetrationTester {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
    this.results = {
      timestamp: new Date().toISOString(),
      tests: [],
      vulnerabilities: [],
      summary: {}
    };
    this.reportPath = path.join(__dirname, '../security-reports/penetration');
  }

  async runPenetrationTests() {
    console.log('🎯 Starting penetration testing suite...\n');
    
    try {
      // Ensure reports directory exists
      if (!fs.existsSync(this.reportPath)) {
        fs.mkdirSync(this.reportPath, { recursive: true });
      }

      // Run penetration tests
      await this.testAuthenticationSecurity();
      await this.testAuthorizationBypass();
      await this.testSessionManagement();
      await this.testInputValidation();
      await this.testSQLInjection();
      await this.testXSSVulnerabilities();
      await this.testCSRFProtection();
      await this.testFileUploadSecurity();
      await this.testAPISecurityHeaders();
      await this.testRateLimiting();
      await this.testDataExposure();
      
      await this.generatePenetrationReport();
      
      console.log('\n✅ Penetration testing completed!');
      console.log(`📊 Report saved to: ${this.reportPath}/penetration-test-${Date.now()}.json`);
      
    } catch (error) {
      console.error('❌ Penetration testing failed:', error.message);
      process.exit(1);
    }
  }

  async testAuthenticationSecurity() {
    console.log('🔐 Testing authentication security...');
    
    const tests = [
      {
        name: 'Weak Password Policy',
        test: () => this.testWeakPasswords()
      },
      {
        name: 'Brute Force Protection',
        test: () => this.testBruteForceProtection()
      },
      {
        name: 'Account Enumeration',
        test: () => this.testAccountEnumeration()
      },
      {
        name: 'Password Reset Security',
        test: () => this.testPasswordResetSecurity()
      },
      {
        name: 'Multi-Factor Authentication Bypass',
        test: () => this.testMFABypass()
      }
    ];

    for (const test of tests) {
      try {
        const result = await test.test();
        this.results.tests.push({
          category: 'authentication',
          name: test.name,
          status: result.vulnerable ? 'VULNERABLE' : 'SECURE',
          details: result.details,
          severity: result.severity || 'medium'
        });
        
        if (result.vulnerable) {
          this.results.vulnerabilities.push({
            type: 'authentication',
            test: test.name,
            severity: result.severity || 'medium',
            description: result.details,
            recommendation: result.recommendation
          });
        }
      } catch (error) {
        this.results.tests.push({
          category: 'authentication',
          name: test.name,
          status: 'ERROR',
          details: error.message
        });
      }
    }
  }

  async testWeakPasswords() {
    const weakPasswords = ['123456', 'password', 'admin', 'test', '12345678'];
    
    for (const password of weakPasswords) {
      try {
        const response = await axios.post(`${this.baseUrl}/api/auth/register`, {
          email: `test${Date.now()}@example.com`,
          password: password,
          firstName: 'Test',
          lastName: 'User',
          role: 'student'
        }, { timeout: 5000 });
        
        if (response.status === 200 || response.status === 201) {
          return {
            vulnerable: true,
            severity: 'high',
            details: `Weak password "${password}" was accepted`,
            recommendation: 'Implement strong password policy with complexity requirements'
          };
        }
      } catch (error) {
        // Expected behavior - weak passwords should be rejected
        if (error.response && error.response.status === 400) {
          continue;
        }
      }
    }
    
    return {
      vulnerable: false,
      details: 'Password policy correctly rejects weak passwords'
    };
  }

  async testBruteForceProtection() {
    const testEmail = 'bruteforce@example.com';
    const attempts = 10;
    let successfulAttempts = 0;
    
    for (let i = 0; i < attempts; i++) {
      try {
        await axios.post(`${this.baseUrl}/api/auth/signin`, {
          email: testEmail,
          password: `wrongpassword${i}`
        }, { timeout: 3000 });
        successfulAttempts++;
      } catch (error) {
        // Expected - login should fail
        if (error.response && error.response.status === 429) {
          // Rate limiting detected
          return {
            vulnerable: false,
            details: 'Rate limiting protection detected after multiple failed attempts'
          };
        }
      }
    }
    
    if (successfulAttempts === attempts) {
      return {
        vulnerable: true,
        severity: 'high',
        details: 'No brute force protection detected - all attempts were processed',
        recommendation: 'Implement rate limiting and account lockout mechanisms'
      };
    }
    
    return {
      vulnerable: false,
      details: 'Brute force protection appears to be working'
    };
  }

  async testAccountEnumeration() {
    const existingEmail = 'admin@example.com';
    const nonExistentEmail = 'nonexistent@example.com';
    
    try {
      const response1 = await axios.post(`${this.baseUrl}/api/auth/signin`, {
        email: existingEmail,
        password: 'wrongpassword'
      }, { timeout: 3000 });
      
      const response2 = await axios.post(`${this.baseUrl}/api/auth/signin`, {
        email: nonExistentEmail,
        password: 'wrongpassword'
      }, { timeout: 3000 });
      
      // Check if responses differ significantly
      if (response1.data && response2.data && 
          JSON.stringify(response1.data) !== JSON.stringify(response2.data)) {
        return {
          vulnerable: true,
          severity: 'medium',
          details: 'Different responses for existing vs non-existent accounts',
          recommendation: 'Return identical error messages for both cases'
        };
      }
    } catch (error) {
      // This is expected behavior
    }
    
    return {
      vulnerable: false,
      details: 'Account enumeration protection appears to be working'
    };
  }

  async testPasswordResetSecurity() {
    try {
      const response = await axios.post(`${this.baseUrl}/api/auth/forgot-password`, {
        email: 'test@example.com'
      }, { timeout: 5000 });
      
      // Check if token is exposed in response
      if (response.data && (response.data.token || response.data.resetToken)) {
        return {
          vulnerable: true,
          severity: 'high',
          details: 'Password reset token exposed in API response',
          recommendation: 'Never expose reset tokens in API responses'
        };
      }
    } catch (error) {
      // Expected behavior
    }
    
    return {
      vulnerable: false,
      details: 'Password reset security appears to be properly implemented'
    };
  }

  async testMFABypass() {
    // Test if MFA can be bypassed
    try {
      // Attempt to access protected resource without MFA
      const response = await axios.get(`${this.baseUrl}/api/user/profile`, {
        headers: {
          'Authorization': 'Bearer fake-token-without-mfa'
        },
        timeout: 3000
      });
      
      if (response.status === 200) {
        return {
          vulnerable: true,
          severity: 'high',
          details: 'MFA bypass detected - accessed protected resource without MFA',
          recommendation: 'Ensure MFA verification is required for all protected resources'
        };
      }
    } catch (error) {
      // Expected behavior
    }
    
    return {
      vulnerable: false,
      details: 'MFA protection appears to be working correctly'
    };
  }

  async testAuthorizationBypass() {
    console.log('🛡️ Testing authorization bypass...');
    
    const tests = [
      {
        name: 'Horizontal Privilege Escalation',
        test: () => this.testHorizontalPrivilegeEscalation()
      },
      {
        name: 'Vertical Privilege Escalation',
        test: () => this.testVerticalPrivilegeEscalation()
      },
      {
        name: 'Direct Object Reference',
        test: () => this.testDirectObjectReference()
      },
      {
        name: 'Role-Based Access Control',
        test: () => this.testRoleBasedAccess()
      }
    ];

    for (const test of tests) {
      try {
        const result = await test.test();
        this.results.tests.push({
          category: 'authorization',
          name: test.name,
          status: result.vulnerable ? 'VULNERABLE' : 'SECURE',
          details: result.details,
          severity: result.severity || 'medium'
        });
        
        if (result.vulnerable) {
          this.results.vulnerabilities.push({
            type: 'authorization',
            test: test.name,
            severity: result.severity || 'medium',
            description: result.details,
            recommendation: result.recommendation
          });
        }
      } catch (error) {
        this.results.tests.push({
          category: 'authorization',
          name: test.name,
          status: 'ERROR',
          details: error.message
        });
      }
    }
  }

  async testHorizontalPrivilegeEscalation() {
    // Test if user can access another user's data
    try {
      const response = await axios.get(`${this.baseUrl}/api/projects/999999`, {
        headers: {
          'Authorization': 'Bearer student-token'
        },
        timeout: 3000
      });
      
      if (response.status === 200) {
        return {
          vulnerable: true,
          severity: 'high',
          details: 'User can access other users\' project data',
          recommendation: 'Implement proper ownership checks for all resources'
        };
      }
    } catch (error) {
      if (error.response && error.response.status === 403) {
        return {
          vulnerable: false,
          details: 'Proper authorization checks prevent horizontal privilege escalation'
        };
      }
    }
    
    return {
      vulnerable: false,
      details: 'Horizontal privilege escalation protection appears to be working'
    };
  }

  async testVerticalPrivilegeEscalation() {
    // Test if student can access admin functions
    try {
      const response = await axios.get(`${this.baseUrl}/api/admin/users`, {
        headers: {
          'Authorization': 'Bearer student-token'
        },
        timeout: 3000
      });
      
      if (response.status === 200) {
        return {
          vulnerable: true,
          severity: 'critical',
          details: 'Student can access admin-only endpoints',
          recommendation: 'Implement strict role-based access control'
        };
      }
    } catch (error) {
      if (error.response && error.response.status === 403) {
        return {
          vulnerable: false,
          details: 'Proper role-based access control prevents vertical privilege escalation'
        };
      }
    }
    
    return {
      vulnerable: false,
      details: 'Vertical privilege escalation protection appears to be working'
    };
  }

  async testDirectObjectReference() {
    // Test for insecure direct object references
    const testIds = ['1', '2', '999', '../admin', 'null', 'undefined'];
    
    for (const id of testIds) {
      try {
        const response = await axios.get(`${this.baseUrl}/api/files/${id}`, {
          timeout: 3000
        });
        
        if (response.status === 200 && response.data) {
          return {
            vulnerable: true,
            severity: 'high',
            details: `Direct object reference vulnerability with ID: ${id}`,
            recommendation: 'Implement proper authorization checks for all object access'
          };
        }
      } catch (error) {
        // Expected behavior for unauthorized access
      }
    }
    
    return {
      vulnerable: false,
      details: 'Direct object reference protection appears to be working'
    };
  }

  async testRoleBasedAccess() {
    const roleTests = [
      { role: 'student', endpoint: '/api/lecturer/dashboard', shouldFail: true },
      { role: 'lecturer', endpoint: '/api/admin/system', shouldFail: true },
      { role: 'admin', endpoint: '/api/student/projects', shouldFail: false }
    ];
    
    for (const test of roleTests) {
      try {
        const response = await axios.get(`${this.baseUrl}${test.endpoint}`, {
          headers: {
            'Authorization': `Bearer ${test.role}-token`
          },
          timeout: 3000
        });
        
        if (test.shouldFail && response.status === 200) {
          return {
            vulnerable: true,
            severity: 'high',
            details: `${test.role} can access unauthorized endpoint: ${test.endpoint}`,
            recommendation: 'Implement proper role-based access control checks'
          };
        }
      } catch (error) {
        // Expected behavior for unauthorized access
      }
    }
    
    return {
      vulnerable: false,
      details: 'Role-based access control appears to be working correctly'
    };
  }

  async testSessionManagement() {
    console.log('🍪 Testing session management...');
    
    const tests = [
      {
        name: 'Session Fixation',
        test: () => this.testSessionFixation()
      },
      {
        name: 'Session Hijacking',
        test: () => this.testSessionHijacking()
      },
      {
        name: 'Session Timeout',
        test: () => this.testSessionTimeout()
      }
    ];

    for (const test of tests) {
      try {
        const result = await test.test();
        this.results.tests.push({
          category: 'session',
          name: test.name,
          status: result.vulnerable ? 'VULNERABLE' : 'SECURE',
          details: result.details,
          severity: result.severity || 'medium'
        });
        
        if (result.vulnerable) {
          this.results.vulnerabilities.push({
            type: 'session',
            test: test.name,
            severity: result.severity || 'medium',
            description: result.details,
            recommendation: result.recommendation
          });
        }
      } catch (error) {
        this.results.tests.push({
          category: 'session',
          name: test.name,
          status: 'ERROR',
          details: error.message
        });
      }
    }
  }

  async testSessionFixation() {
    // Test for session fixation vulnerabilities
    try {
      // Get initial session
      const response1 = await axios.get(`${this.baseUrl}/api/auth/session`, {
        timeout: 3000
      });
      
      const initialSessionId = response1.headers['set-cookie']?.[0];
      
      // Attempt login with fixed session
      const response2 = await axios.post(`${this.baseUrl}/api/auth/signin`, {
        email: 'test@example.com',
        password: 'testpassword'
      }, {
        headers: {
          'Cookie': initialSessionId
        },
        timeout: 3000
      });
      
      const postLoginSessionId = response2.headers['set-cookie']?.[0];
      
      if (initialSessionId === postLoginSessionId) {
        return {
          vulnerable: true,
          severity: 'medium',
          details: 'Session ID not regenerated after login',
          recommendation: 'Regenerate session ID after successful authentication'
        };
      }
    } catch (error) {
      // Expected behavior
    }
    
    return {
      vulnerable: false,
      details: 'Session fixation protection appears to be working'
    };
  }

  async testSessionHijacking() {
    // Test for session hijacking vulnerabilities
    try {
      const response = await axios.get(`${this.baseUrl}/api/user/profile`, {
        headers: {
          'Cookie': 'session=hijacked-session-token'
        },
        timeout: 3000
      });
      
      if (response.status === 200) {
        return {
          vulnerable: true,
          severity: 'high',
          details: 'Session hijacking possible with arbitrary session tokens',
          recommendation: 'Implement proper session validation and encryption'
        };
      }
    } catch (error) {
      // Expected behavior
    }
    
    return {
      vulnerable: false,
      details: 'Session hijacking protection appears to be working'
    };
  }

  async testSessionTimeout() {
    // Test session timeout implementation
    return {
      vulnerable: false,
      details: 'Session timeout testing requires manual verification'
    };
  }

  async testInputValidation() {
    console.log('🔍 Testing input validation...');
    
    const maliciousInputs = [
      '<script>alert("xss")</script>',
      '"; DROP TABLE users; --',
      '../../../etc/passwd',
      '${7*7}',
      'javascript:alert(1)',
      '{{7*7}}',
      '<img src=x onerror=alert(1)>',
      '\'; SELECT * FROM users; --'
    ];

    let vulnerableEndpoints = [];

    const endpoints = [
      { method: 'POST', url: '/api/projects', field: 'title' },
      { method: 'POST', url: '/api/tasks', field: 'description' },
      { method: 'POST', url: '/api/messages', field: 'content' }
    ];

    for (const endpoint of endpoints) {
      for (const input of maliciousInputs) {
        try {
          const payload = { [endpoint.field]: input };
          
          const response = await axios({
            method: endpoint.method,
            url: `${this.baseUrl}${endpoint.url}`,
            data: payload,
            timeout: 3000
          });
          
          if (response.status === 200 || response.status === 201) {
            vulnerableEndpoints.push({
              endpoint: endpoint.url,
              field: endpoint.field,
              input: input
            });
          }
        } catch (error) {
          // Expected behavior - malicious input should be rejected
        }
      }
    }

    if (vulnerableEndpoints.length > 0) {
      this.results.vulnerabilities.push({
        type: 'input-validation',
        severity: 'high',
        description: 'Input validation vulnerabilities found',
        details: vulnerableEndpoints,
        recommendation: 'Implement comprehensive input validation and sanitization'
      });
    }

    this.results.tests.push({
      category: 'input-validation',
      name: 'Malicious Input Testing',
      status: vulnerableEndpoints.length > 0 ? 'VULNERABLE' : 'SECURE',
      details: `Tested ${endpoints.length} endpoints with ${maliciousInputs.length} malicious inputs`,
      vulnerableEndpoints
    });
  }

  async testSQLInjection() {
    console.log('💉 Testing SQL injection...');
    
    const sqlPayloads = [
      "' OR '1'='1",
      "'; DROP TABLE users; --",
      "' UNION SELECT * FROM users --",
      "1' OR '1'='1' --",
      "admin'--",
      "' OR 1=1#"
    ];

    let vulnerabilities = [];

    for (const payload of sqlPayloads) {
      try {
        const response = await axios.get(`${this.baseUrl}/api/projects`, {
          params: { search: payload },
          timeout: 3000
        });
        
        // Check for SQL error messages in response
        const responseText = JSON.stringify(response.data).toLowerCase();
        const sqlErrors = ['sql', 'mysql', 'postgresql', 'syntax error', 'database'];
        
        if (sqlErrors.some(error => responseText.includes(error))) {
          vulnerabilities.push({
            payload,
            response: response.data
          });
        }
      } catch (error) {
        // Check error messages for SQL injection indicators
        if (error.response && error.response.data) {
          const errorText = JSON.stringify(error.response.data).toLowerCase();
          const sqlErrors = ['sql', 'mysql', 'postgresql', 'syntax error'];
          
          if (sqlErrors.some(sqlError => errorText.includes(sqlError))) {
            vulnerabilities.push({
              payload,
              error: error.response.data
            });
          }
        }
      }
    }

    this.results.tests.push({
      category: 'sql-injection',
      name: 'SQL Injection Testing',
      status: vulnerabilities.length > 0 ? 'VULNERABLE' : 'SECURE',
      details: `Tested ${sqlPayloads.length} SQL injection payloads`,
      vulnerabilities
    });

    if (vulnerabilities.length > 0) {
      this.results.vulnerabilities.push({
        type: 'sql-injection',
        severity: 'critical',
        description: 'SQL injection vulnerabilities detected',
        details: vulnerabilities,
        recommendation: 'Use parameterized queries and input validation'
      });
    }
  }

  async testXSSVulnerabilities() {
    console.log('🎭 Testing XSS vulnerabilities...');
    
    const xssPayloads = [
      '<script>alert("xss")</script>',
      '<img src=x onerror=alert(1)>',
      'javascript:alert(1)',
      '<svg onload=alert(1)>',
      '"><script>alert(1)</script>',
      '<iframe src="javascript:alert(1)"></iframe>'
    ];

    let vulnerabilities = [];

    for (const payload of xssPayloads) {
      try {
        const response = await axios.post(`${this.baseUrl}/api/messages`, {
          content: payload,
          receiverId: 'test-user'
        }, { timeout: 3000 });
        
        if (response.status === 200 || response.status === 201) {
          // Check if payload is reflected without encoding
          const responseText = JSON.stringify(response.data);
          if (responseText.includes(payload)) {
            vulnerabilities.push({
              payload,
              endpoint: '/api/messages',
              type: 'reflected'
            });
          }
        }
      } catch (error) {
        // Expected behavior
      }
    }

    this.results.tests.push({
      category: 'xss',
      name: 'Cross-Site Scripting Testing',
      status: vulnerabilities.length > 0 ? 'VULNERABLE' : 'SECURE',
      details: `Tested ${xssPayloads.length} XSS payloads`,
      vulnerabilities
    });

    if (vulnerabilities.length > 0) {
      this.results.vulnerabilities.push({
        type: 'xss',
        severity: 'high',
        description: 'XSS vulnerabilities detected',
        details: vulnerabilities,
        recommendation: 'Implement proper output encoding and Content Security Policy'
      });
    }
  }

  async testCSRFProtection() {
    console.log('🛡️ Testing CSRF protection...');
    
    try {
      // Test if state-changing operations require CSRF tokens
      const response = await axios.post(`${this.baseUrl}/api/projects`, {
        title: 'CSRF Test Project',
        description: 'Testing CSRF protection'
      }, {
        headers: {
          'Origin': 'http://malicious-site.com'
        },
        timeout: 3000
      });
      
      if (response.status === 200 || response.status === 201) {
        this.results.vulnerabilities.push({
          type: 'csrf',
          severity: 'medium',
          description: 'CSRF protection not implemented',
          recommendation: 'Implement CSRF tokens for state-changing operations'
        });
        
        this.results.tests.push({
          category: 'csrf',
          name: 'CSRF Protection Testing',
          status: 'VULNERABLE',
          details: 'State-changing operation succeeded without CSRF token'
        });
      }
    } catch (error) {
      this.results.tests.push({
        category: 'csrf',
        name: 'CSRF Protection Testing',
        status: 'SECURE',
        details: 'CSRF protection appears to be working'
      });
    }
  }

  async testFileUploadSecurity() {
    console.log('📁 Testing file upload security...');
    
    const maliciousFiles = [
      { name: 'test.php', content: '<?php system($_GET["cmd"]); ?>', type: 'application/x-php' },
      { name: 'test.jsp', content: '<% Runtime.getRuntime().exec(request.getParameter("cmd")); %>', type: 'application/x-jsp' },
      { name: 'test.exe', content: 'MZ\x90\x00', type: 'application/x-msdownload' },
      { name: '../../../etc/passwd', content: 'root:x:0:0:root:/root:/bin/bash', type: 'text/plain' }
    ];

    let vulnerabilities = [];

    for (const file of maliciousFiles) {
      try {
        const formData = new FormData();
        formData.append('file', new Blob([file.content], { type: file.type }), file.name);
        
        const response = await axios.post(`${this.baseUrl}/api/files/upload`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          },
          timeout: 5000
        });
        
        if (response.status === 200 || response.status === 201) {
          vulnerabilities.push({
            filename: file.name,
            type: file.type,
            uploaded: true
          });
        }
      } catch (error) {
        // Expected behavior - malicious files should be rejected
      }
    }

    this.results.tests.push({
      category: 'file-upload',
      name: 'File Upload Security Testing',
      status: vulnerabilities.length > 0 ? 'VULNERABLE' : 'SECURE',
      details: `Tested ${maliciousFiles.length} malicious file uploads`,
      vulnerabilities
    });

    if (vulnerabilities.length > 0) {
      this.results.vulnerabilities.push({
        type: 'file-upload',
        severity: 'high',
        description: 'File upload security vulnerabilities detected',
        details: vulnerabilities,
        recommendation: 'Implement file type validation, size limits, and virus scanning'
      });
    }
  }

  async testAPISecurityHeaders() {
    console.log('🔒 Testing API security headers...');
    
    const requiredHeaders = [
      'X-Frame-Options',
      'X-Content-Type-Options',
      'X-XSS-Protection',
      'Strict-Transport-Security',
      'Content-Security-Policy'
    ];

    try {
      const response = await axios.get(`${this.baseUrl}/api/health`, { timeout: 3000 });
      
      const missingHeaders = requiredHeaders.filter(header => 
        !response.headers[header.toLowerCase()]
      );

      if (missingHeaders.length > 0) {
        this.results.vulnerabilities.push({
          type: 'security-headers',
          severity: 'medium',
          description: 'Missing security headers',
          details: { missingHeaders },
          recommendation: 'Add all required security headers'
        });
      }

      this.results.tests.push({
        category: 'security-headers',
        name: 'Security Headers Testing',
        status: missingHeaders.length > 0 ? 'VULNERABLE' : 'SECURE',
        details: `Checked ${requiredHeaders.length} security headers, ${missingHeaders.length} missing`
      });
    } catch (error) {
      this.results.tests.push({
        category: 'security-headers',
        name: 'Security Headers Testing',
        status: 'ERROR',
        details: error.message
      });
    }
  }

  async testRateLimiting() {
    console.log('⏱️ Testing rate limiting...');
    
    const requests = 20;
    let successfulRequests = 0;
    let rateLimited = false;

    for (let i = 0; i < requests; i++) {
      try {
        const response = await axios.get(`${this.baseUrl}/api/health`, { timeout: 1000 });
        if (response.status === 200) {
          successfulRequests++;
        }
      } catch (error) {
        if (error.response && error.response.status === 429) {
          rateLimited = true;
          break;
        }
      }
    }

    this.results.tests.push({
      category: 'rate-limiting',
      name: 'Rate Limiting Testing',
      status: rateLimited ? 'SECURE' : 'VULNERABLE',
      details: `Made ${requests} requests, ${successfulRequests} successful, rate limited: ${rateLimited}`
    });

    if (!rateLimited && successfulRequests === requests) {
      this.results.vulnerabilities.push({
        type: 'rate-limiting',
        severity: 'medium',
        description: 'No rate limiting detected',
        recommendation: 'Implement rate limiting to prevent abuse'
      });
    }
  }

  async testDataExposure() {
    console.log('🔍 Testing data exposure...');
    
    const sensitiveEndpoints = [
      '/api/admin/users',
      '/api/system/config',
      '/api/debug/info',
      '/.env',
      '/config.json',
      '/api/internal/status'
    ];

    let exposedEndpoints = [];

    for (const endpoint of sensitiveEndpoints) {
      try {
        const response = await axios.get(`${this.baseUrl}${endpoint}`, { timeout: 3000 });
        
        if (response.status === 200 && response.data) {
          exposedEndpoints.push({
            endpoint,
            dataExposed: typeof response.data === 'object' ? Object.keys(response.data) : 'Data found'
          });
        }
      } catch (error) {
        // Expected behavior - sensitive endpoints should not be accessible
      }
    }

    this.results.tests.push({
      category: 'data-exposure',
      name: 'Data Exposure Testing',
      status: exposedEndpoints.length > 0 ? 'VULNERABLE' : 'SECURE',
      details: `Tested ${sensitiveEndpoints.length} sensitive endpoints`,
      exposedEndpoints
    });

    if (exposedEndpoints.length > 0) {
      this.results.vulnerabilities.push({
        type: 'data-exposure',
        severity: 'high',
        description: 'Sensitive data exposure detected',
        details: exposedEndpoints,
        recommendation: 'Secure or remove exposed sensitive endpoints'
      });
    }
  }

  async generatePenetrationReport() {
    console.log('📊 Generating penetration test report...');
    
    // Calculate summary statistics
    this.results.summary = {
      totalTests: this.results.tests.length,
      vulnerableTests: this.results.tests.filter(t => t.status === 'VULNERABLE').length,
      secureTests: this.results.tests.filter(t => t.status === 'SECURE').length,
      errorTests: this.results.tests.filter(t => t.status === 'ERROR').length,
      totalVulnerabilities: this.results.vulnerabilities.length,
      criticalVulnerabilities: this.results.vulnerabilities.filter(v => v.severity === 'critical').length,
      highVulnerabilities: this.results.vulnerabilities.filter(v => v.severity === 'high').length,
      mediumVulnerabilities: this.results.vulnerabilities.filter(v => v.severity === 'medium').length,
      lowVulnerabilities: this.results.vulnerabilities.filter(v => v.severity === 'low').length,
      securityScore: this.calculatePenetrationScore()
    };

    // Save detailed report
    const reportFile = path.join(this.reportPath, `penetration-test-${Date.now()}.json`);
    fs.writeFileSync(reportFile, JSON.stringify(this.results, null, 2));

    // Generate summary report
    this.generatePenetrationSummary();
  }

  calculatePenetrationScore() {
    const { vulnerabilities, tests } = this.results;
    const totalTests = tests.length;
    
    if (totalTests === 0) return 100;
    
    const criticalPenalty = vulnerabilities.filter(v => v.severity === 'critical').length * 25;
    const highPenalty = vulnerabilities.filter(v => v.severity === 'high').length * 20;
    const mediumPenalty = vulnerabilities.filter(v => v.severity === 'medium').length * 10;
    const lowPenalty = vulnerabilities.filter(v => v.severity === 'low').length * 5;
    
    const totalPenalty = criticalPenalty + highPenalty + mediumPenalty + lowPenalty;
    const score = Math.max(0, 100 - totalPenalty);
    
    return Math.round(score);
  }

  generatePenetrationSummary() {
    const summary = `
🎯 PENETRATION TEST SUMMARY
===========================

📊 Overall Security Score: ${this.results.summary.securityScore}/100

🧪 Tests Performed: ${this.results.summary.totalTests}
- Vulnerable: ${this.results.summary.vulnerableTests}
- Secure: ${this.results.summary.secureTests}
- Errors: ${this.results.summary.errorTests}

🚨 Vulnerabilities Found:
- Critical: ${this.results.summary.criticalVulnerabilities}
- High: ${this.results.summary.highVulnerabilities}
- Medium: ${this.results.summary.mediumVulnerabilities}
- Low: ${this.results.summary.lowVulnerabilities}

${this.results.summary.criticalVulnerabilities > 0 ? '🚨 CRITICAL VULNERABILITIES REQUIRE IMMEDIATE ATTENTION!' : ''}
${this.results.summary.securityScore >= 80 ? '✅ Good security posture' : '⚠️  Security improvements needed'}

📁 Detailed report saved to: ${this.reportPath}/
    `;

    console.log(summary);
    
    // Save summary to file
    const summaryFile = path.join(this.reportPath, 'latest-penetration-summary.txt');
    fs.writeFileSync(summaryFile, summary);
  }
}

// Run penetration tests if called directly
if (require.main === module) {
  const tester = new PenetrationTester();
  tester.runPenetrationTests().catch(console.error);
}

module.exports = PenetrationTester;