describe('Authorization Security Tests', () => {
  describe('Role-Based Access Control', () => {
    it('should prevent students from accessing lecturer routes', () => {
      cy.loginAsStudent()
      
      const lecturerRoutes = [
        '/dashboard/lecturer',
        '/dashboard/students',
        '/dashboard/grading',
        '/api/lecturer/dashboard',
        '/api/lecturer/students',
        '/api/lecturer/grading'
      ]
      
      lecturerRoutes.forEach(route => {
        if (route.startsWith('/api/')) {
          cy.request({
            url: route,
            failOnStatusCode: false
          }).then(response => {
            expect(response.status).to.be.oneOf([401, 403])
          })
        } else {
          cy.visit(route, { failOnStatusCode: false })
          cy.url().should('not.include', route)
          cy.get('[data-testid="access-denied"]').should('be.visible')
        }
      })
    })

    it('should prevent lecturers from accessing admin routes', () => {
      cy.loginAsLecturer()
      
      const adminRoutes = [
        '/dashboard/admin',
        '/dashboard/admin/users',
        '/dashboard/admin/system',
        '/api/admin/users',
        '/api/admin/system'
      ]
      
      adminRoutes.forEach(route => {
        if (route.startsWith('/api/')) {
          cy.request({
            url: route,
            failOnStatusCode: false
          }).then(response => {
            expect(response.status).to.be.oneOf([401, 403])
          })
        } else {
          cy.visit(route, { failOnStatusCode: false })
          cy.url().should('not.include', route)
          cy.get('[data-testid="access-denied"]').should('be.visible')
        }
      })
    })

    it('should enforce resource ownership for students', () => {
      cy.loginAsStudent()
      
      // Try to access another student's project
      cy.request({
        url: '/api/projects/other-student-project-id',
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.be.oneOf([403, 404])
      })
      
      // Try to modify another student's task
      cy.request({
        method: 'PUT',
        url: '/api/tasks/other-student-task-id',
        body: { title: 'Modified title' },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.be.oneOf([403, 404])
      })
    })

    it('should enforce supervision relationships for lecturers', () => {
      cy.loginAsLecturer()
      
      // Try to access a student not under supervision
      cy.request({
        url: '/api/lecturer/students/non-supervised-student-id',
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.be.oneOf([403, 404])
      })
      
      // Try to grade a submission from non-supervised student
      cy.request({
        method: 'POST',
        url: '/api/lecturer/grading/non-supervised-submission-id',
        body: { grade: 85, feedback: 'Good work' },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.be.oneOf([403, 404])
      })
    })
  })

  describe('API Authorization', () => {
    it('should require authentication for protected endpoints', () => {
      const protectedEndpoints = [
        { method: 'GET', url: '/api/projects' },
        { method: 'POST', url: '/api/projects' },
        { method: 'GET', url: '/api/tasks' },
        { method: 'POST', url: '/api/tasks' },
        { method: 'GET', url: '/api/dashboard/student' },
        { method: 'GET', url: '/api/dashboard/lecturer' }
      ]
      
      protectedEndpoints.forEach(endpoint => {
        cy.request({
          method: endpoint.method,
          url: endpoint.url,
          failOnStatusCode: false
        }).then(response => {
          expect(response.status).to.equal(401)
          expect(response.body).to.have.property('error')
        })
      })
    })

    it('should validate JWT tokens properly', () => {
      // Test with invalid token
      cy.request({
        url: '/api/projects',
        headers: {
          'Authorization': 'Bearer invalid-token'
        },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.equal(401)
        expect(response.body.error).to.contain('Invalid token')
      })
      
      // Test with expired token
      const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyLCJleHAiOjE1MTYyMzkwMjJ9.invalid'
      
      cy.request({
        url: '/api/projects',
        headers: {
          'Authorization': `Bearer ${expiredToken}`
        },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.equal(401)
        expect(response.body.error).to.contain('Token expired')
      })
    })

    it('should prevent privilege escalation', () => {
      cy.loginAsStudent()
      
      // Try to modify user role
      cy.request({
        method: 'PUT',
        url: '/api/users/profile',
        body: { role: 'ADMIN' },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.be.oneOf([400, 403])
        expect(response.body.error).to.contain('Cannot modify role')
      })
      
      // Try to access admin functions
      cy.request({
        method: 'POST',
        url: '/api/admin/users',
        body: { email: 'newuser@example.com', role: 'LECTURER' },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.equal(403)
      })
    })
  })

  describe('Data Access Controls', () => {
    it('should implement proper data filtering for students', () => {
      cy.loginAsStudent()
      
      // Student should only see their own projects
      cy.request('/api/projects').then(response => {
        expect(response.status).to.equal(200)
        response.body.forEach(project => {
          expect(project.studentId).to.equal('1') // Current student ID
        })
      })
      
      // Student should only see their own tasks
      cy.request('/api/tasks').then(response => {
        expect(response.status).to.equal(200)
        response.body.forEach(task => {
          expect(task.assignedTo).to.equal('1') // Current student ID
        })
      })
    })

    it('should implement proper data filtering for lecturers', () => {
      cy.loginAsLecturer()
      
      // Lecturer should only see supervised students
      cy.request('/api/lecturer/students').then(response => {
        expect(response.status).to.equal(200)
        response.body.forEach(student => {
          expect(student.lecturerId).to.equal('2') // Current lecturer ID
        })
      })
      
      // Lecturer should only see projects they supervise
      cy.request('/api/projects').then(response => {
        expect(response.status).to.equal(200)
        response.body.forEach(project => {
          expect(project.lecturerId).to.equal('2') // Current lecturer ID
        })
      })
    })

    it('should prevent data leakage through API responses', () => {
      cy.loginAsStudent()
      
      cy.request('/api/users/profile').then(response => {
        expect(response.status).to.equal(200)
        
        // Should not include sensitive data
        expect(response.body).to.not.have.property('password')
        expect(response.body).to.not.have.property('passwordHash')
        expect(response.body).to.not.have.property('resetToken')
        expect(response.body).to.not.have.property('twoFactorSecret')
      })
    })
  })

  describe('File Access Controls', () => {
    beforeEach(() => {
      cy.loginAsStudent()
    })

    it('should prevent access to other users files', () => {
      // Try to access another user's file
      cy.request({
        url: '/api/files/other-user-file-id',
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.be.oneOf([403, 404])
      })
    })

    it('should validate file permissions on upload', () => {
      // Try to upload file to another user's project
      cy.request({
        method: 'POST',
        url: '/api/files/upload',
        body: {
          projectId: 'other-user-project-id',
          file: 'base64-encoded-file-content'
        },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.be.oneOf([403, 404])
      })
    })

    it('should enforce file sharing permissions', () => {
      // Try to share file with unauthorized user
      cy.request({
        method: 'POST',
        url: '/api/files/file-id/share',
        body: {
          userId: 'unauthorized-user-id',
          permission: 'read'
        },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.equal(403)
      })
    })
  })

  describe('Communication Security', () => {
    beforeEach(() => {
      cy.loginAsStudent()
    })

    it('should prevent unauthorized message access', () => {
      // Try to access conversation with unauthorized user
      cy.request({
        url: '/api/messages/unauthorized-conversation-id',
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.be.oneOf([403, 404])
      })
    })

    it('should validate message recipients', () => {
      // Try to send message to unauthorized recipient
      cy.request({
        method: 'POST',
        url: '/api/messages',
        body: {
          recipientId: 'unauthorized-user-id',
          content: 'Test message'
        },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.equal(403)
        expect(response.body.error).to.contain('Cannot send message to this user')
      })
    })

    it('should enforce meeting participation rules', () => {
      // Try to join unauthorized meeting
      cy.request({
        method: 'POST',
        url: '/api/meetings/unauthorized-meeting-id/join',
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.equal(403)
      })
    })
  })

  describe('Submission Security', () => {
    beforeEach(() => {
      cy.loginAsStudent()
    })

    it('should prevent submission tampering', () => {
      // Try to modify submission after deadline
      cy.request({
        method: 'PUT',
        url: '/api/submissions/past-deadline-submission-id',
        body: {
          title: 'Modified after deadline'
        },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.equal(403)
        expect(response.body.error).to.contain('Cannot modify after deadline')
      })
    })

    it('should validate submission ownership', () => {
      // Try to modify another student's submission
      cy.request({
        method: 'PUT',
        url: '/api/submissions/other-student-submission-id',
        body: {
          title: 'Unauthorized modification'
        },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.be.oneOf([403, 404])
      })
    })

    it('should prevent grade manipulation', () => {
      // Try to modify own grade
      cy.request({
        method: 'PUT',
        url: '/api/submissions/own-submission-id',
        body: {
          grade: 100
        },
        failOnStatusCode: false
      }).then(response => {
        expect(response.status).to.equal(403)
        expect(response.body.error).to.contain('Cannot modify grade')
      })
    })
  })

  describe('Administrative Controls', () => {
    it('should require admin role for system operations', () => {
      cy.loginAsLecturer()
      
      const adminOperations = [
        { method: 'GET', url: '/api/admin/users' },
        { method: 'POST', url: '/api/admin/users' },
        { method: 'DELETE', url: '/api/admin/users/user-id' },
        { method: 'GET', url: '/api/admin/system/logs' },
        { method: 'POST', url: '/api/admin/system/backup' }
      ]
      
      adminOperations.forEach(operation => {
        cy.request({
          method: operation.method,
          url: operation.url,
          failOnStatusCode: false
        }).then(response => {
          expect(response.status).to.equal(403)
        })
      })
    })

    it('should audit administrative actions', () => {
      // Mock admin login
      cy.intercept('GET', '/api/auth/session', {
        body: {
          user: {
            id: '3',
            email: 'admin@example.com',
            role: 'ADMIN'
          }
        }
      })
      
      cy.loginWith('admin@example.com', 'adminpassword')
      
      // Perform admin action
      cy.request({
        method: 'POST',
        url: '/api/admin/users',
        body: {
          email: 'newuser@example.com',
          role: 'LECTURER'
        }
      }).then(response => {
        expect(response.status).to.equal(201)
        
        // Verify audit log entry
        cy.request('/api/admin/audit-logs').then(auditResponse => {
          expect(auditResponse.body).to.have.length.greaterThan(0)
          const latestLog = auditResponse.body[0]
          expect(latestLog.action).to.equal('CREATE_USER')
          expect(latestLog.userId).to.equal('3')
          expect(latestLog.details).to.include('newuser@example.com')
        })
      })
    })
  })

  describe('Cross-Origin Resource Sharing (CORS)', () => {
    it('should implement proper CORS policies', () => {
      // Test CORS preflight request
      cy.request({
        method: 'OPTIONS',
        url: '/api/projects',
        headers: {
          'Origin': 'https://malicious-site.com',
          'Access-Control-Request-Method': 'GET'
        },
        failOnStatusCode: false
      }).then(response => {
        // Should not allow requests from unauthorized origins
        expect(response.headers).to.not.have.property('access-control-allow-origin', 'https://malicious-site.com')
      })
    })

    it('should allow requests from authorized origins', () => {
      cy.request({
        method: 'OPTIONS',
        url: '/api/projects',
        headers: {
          'Origin': 'http://localhost:3000',
          'Access-Control-Request-Method': 'GET'
        }
      }).then(response => {
        expect(response.headers).to.have.property('access-control-allow-origin')
      })
    })
  })
})