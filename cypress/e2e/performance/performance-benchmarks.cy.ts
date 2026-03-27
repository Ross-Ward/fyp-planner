/// <reference types="cypress" />

describe('Performance Testing and Benchmarking', () => {
  const performanceThresholds = {
    pageLoad: 3000, // 3 seconds
    firstContentfulPaint: 1500, // 1.5 seconds
    largestContentfulPaint: 2500, // 2.5 seconds
    cumulativeLayoutShift: 0.1,
    firstInputDelay: 100, // 100ms
    timeToInteractive: 3500, // 3.5 seconds
    apiResponse: 500, // 500ms
    fileUpload: 10000, // 10 seconds for large files
    searchResponse: 300, // 300ms
    renderTime: 200 // 200ms for component rendering
  }

  beforeEach(() => {
    cy.task('db:seed')
  })

  describe('Page Load Performance', () => {
    it('should load landing page within performance budget', () => {
      const startTime = performance.now()
      
      cy.visit('/')
      cy.get('[data-testid="hero-section"]').should('be.visible')
      
      cy.window().then((win) => {
        const performance = win.performance
        const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        
        // Test page load time
        const loadTime = navigationTiming.loadEventEnd - navigationTiming.navigationStart
        expect(loadTime).to.be.lessThan(performanceThresholds.pageLoad)
        
        // Test First Contentful Paint
        const paintEntries = performance.getEntriesByType('paint')
        const fcp = paintEntries.find(entry => entry.name === 'first-contentful-paint')
        if (fcp) {
          expect(fcp.startTime).to.be.lessThan(performanceThresholds.firstContentfulPaint)
        }
        
        // Test DOM Content Loaded
        const domContentLoaded = navigationTiming.domContentLoadedEventEnd - navigationTiming.navigationStart
        expect(domContentLoaded).to.be.lessThan(2000) // 2 seconds
        
        // Log performance metrics
        cy.task('measurePerformance', {
          page: 'landing',
          loadTime,
          domContentLoaded,
          fcp: fcp?.startTime || 0
        })
      })
    })

    it('should load authentication pages efficiently', () => {
      cy.visit('/auth/signin')
      cy.get('[data-testid="signin-form"]').should('be.visible')
      
      cy.window().then((win) => {
        const performance = win.performance
        const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        
        const loadTime = navigationTiming.loadEventEnd - navigationTiming.navigationStart
        expect(loadTime).to.be.lessThan(performanceThresholds.pageLoad)
        
        // Test Time to Interactive
        const tti = navigationTiming.domInteractive - navigationTiming.navigationStart
        expect(tti).to.be.lessThan(performanceThresholds.timeToInteractive)
      })
      
      // Test signup page
      cy.visit('/auth/signup')
      cy.get('[data-testid="signup-form"]').should('be.visible')
      
      cy.window().then((win) => {
        const performance = win.performance
        const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        
        const loadTime = navigationTiming.loadEventEnd - navigationTiming.navigationStart
        expect(loadTime).to.be.lessThan(performanceThresholds.pageLoad)
      })
    })

    it('should load dashboard efficiently after authentication', () => {
      cy.loginAsStudent()
      
      cy.window().then((win) => {
        const performance = win.performance
        const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        
        const loadTime = navigationTiming.loadEventEnd - navigationTiming.navigationStart
        expect(loadTime).to.be.lessThan(performanceThresholds.pageLoad)
        
        // Test Largest Contentful Paint
        const observer = new win.PerformanceObserver((list) => {
          const entries = list.getEntries()
          const lcp = entries[entries.length - 1]
          if (lcp) {
            expect(lcp.startTime).to.be.lessThan(performanceThresholds.largestContentfulPaint)
          }
        })
        observer.observe({ entryTypes: ['largest-contentful-paint'] })
      })
    })
  })

  describe('API Performance', () => {
    it('should handle authentication API calls efficiently', () => {
      cy.visit('/auth/signin')
      
      // Measure login API performance
      cy.intercept('POST', '/api/auth/signin', (req) => {
        const startTime = Date.now()
        req.reply((res) => {
          const endTime = Date.now()
          const responseTime = endTime - startTime
          expect(responseTime).to.be.lessThan(performanceThresholds.apiResponse)
          res.send({ statusCode: 200, body: { success: true } })
        })
      }).as('loginRequest')
      
      cy.get('[data-testid="email-input"]').type('test@example.com')
      cy.get('[data-testid="password-input"]').type('password123')
      cy.get('[data-testid="signin-button"]').click()
      
      cy.wait('@loginRequest')
    })

    it('should handle project management API calls efficiently', () => {
      cy.loginAsStudent()
      
      // Measure project creation API performance
      cy.intercept('POST', '/api/projects', (req) => {
        const startTime = Date.now()
        req.reply((res) => {
          const endTime = Date.now()
          const responseTime = endTime - startTime
          expect(responseTime).to.be.lessThan(performanceThresholds.apiResponse)
          res.send({ statusCode: 200, body: { id: 1, title: 'Test Project' } })
        })
      }).as('createProject')
      
      cy.get('[data-testid="create-project-button"]').click()
      cy.get('[data-testid="project-title-input"]').type('Performance Test Project')
      cy.get('[data-testid="project-description-input"]').type('Testing API performance')
      cy.get('[data-testid="submit-project-button"]').click()
      
      cy.wait('@createProject')
      
      // Measure project fetch API performance
      cy.intercept('GET', '/api/projects', (req) => {
        const startTime = Date.now()
        req.reply((res) => {
          const endTime = Date.now()
          const responseTime = endTime - startTime
          expect(responseTime).to.be.lessThan(performanceThresholds.apiResponse)
          res.send({ statusCode: 200, body: [] })
        })
      }).as('fetchProjects')
      
      cy.reload()
      cy.wait('@fetchProjects')
    })

    it('should handle search API calls efficiently', () => {
      cy.loginAsStudent()
      
      // Measure search API performance
      cy.intercept('GET', '/api/search*', (req) => {
        const startTime = Date.now()
        req.reply((res) => {
          const endTime = Date.now()
          const responseTime = endTime - startTime
          expect(responseTime).to.be.lessThan(performanceThresholds.searchResponse)
          res.send({ statusCode: 200, body: { results: [] } })
        })
      }).as('searchRequest')
      
      cy.get('[data-testid="search-input"]').type('test query')
      cy.wait('@searchRequest')
    })

    it('should handle bulk operations efficiently', () => {
      cy.loginAsLecturer()
      cy.visit('/dashboard/submissions')
      
      // Measure bulk grading API performance
      cy.intercept('POST', '/api/submissions/bulk-grade', (req) => {
        const startTime = Date.now()
        req.reply((res) => {
          const endTime = Date.now()
          const responseTime = endTime - startTime
          expect(responseTime).to.be.lessThan(1000) // Allow more time for bulk operations
          res.send({ statusCode: 200, body: { processed: 10 } })
        })
      }).as('bulkGrade')
      
      cy.get('[data-testid="select-all-submissions"]').check()
      cy.get('[data-testid="bulk-grade-button"]').click()
      cy.get('[data-testid="apply-grade-button"]').click()
      
      cy.wait('@bulkGrade')
    })
  })

  describe('File Upload Performance', () => {
    it('should handle small file uploads efficiently', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/files')
      
      const startTime = Date.now()
      
      cy.fixture('small-test-file.txt', 'base64').then(fileContent => {
        cy.get('[data-testid="upload-button"]').click()
        cy.get('[data-testid="file-input"]').selectFile({
          contents: Cypress.Buffer.from(fileContent, 'base64'),
          fileName: 'small-file.txt',
          mimeType: 'text/plain'
        }, { force: true })
        
        cy.get('[data-testid="upload-submit-button"]').click()
        
        cy.get('[data-testid="upload-success"]', { timeout: 5000 }).should('be.visible').then(() => {
          const endTime = Date.now()
          const uploadTime = endTime - startTime
          expect(uploadTime).to.be.lessThan(2000) // 2 seconds for small files
        })
      })
    })

    it('should handle large file uploads within acceptable time', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/files')
      
      const startTime = Date.now()
      
      // Create a larger file for testing
      const largeContent = 'x'.repeat(5 * 1024 * 1024) // 5MB file
      const largeFile = new File([largeContent], 'large-file.txt', { type: 'text/plain' })
      
      cy.get('[data-testid="upload-button"]').click()
      cy.get('[data-testid="file-input"]').selectFile(largeFile, { force: true })
      cy.get('[data-testid="upload-submit-button"]').click()
      
      // Monitor upload progress
      cy.get('[data-testid="upload-progress"]').should('be.visible')
      cy.get('[data-testid="upload-progress-bar"]').should('be.visible')
      
      cy.get('[data-testid="upload-success"]', { timeout: performanceThresholds.fileUpload }).should('be.visible').then(() => {
        const endTime = Date.now()
        const uploadTime = endTime - startTime
        expect(uploadTime).to.be.lessThan(performanceThresholds.fileUpload)
        
        cy.task('measurePerformance', {
          operation: 'large-file-upload',
          fileSize: '5MB',
          uploadTime
        })
      })
    })

    it('should handle multiple file uploads efficiently', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/files')
      
      const startTime = Date.now()
      
      // Upload multiple files
      const files = [
        { name: 'file1.txt', content: 'Content 1' },
        { name: 'file2.txt', content: 'Content 2' },
        { name: 'file3.txt', content: 'Content 3' }
      ]
      
      cy.get('[data-testid="upload-button"]').click()
      
      files.forEach((file, index) => {
        const fileObj = new File([file.content], file.name, { type: 'text/plain' })
        cy.get('[data-testid="file-input"]').selectFile(fileObj, { force: true, action: 'select' })
      })
      
      cy.get('[data-testid="upload-submit-button"]').click()
      
      cy.get('[data-testid="upload-success"]', { timeout: 10000 }).should('be.visible').then(() => {
        const endTime = Date.now()
        const uploadTime = endTime - startTime
        expect(uploadTime).to.be.lessThan(8000) // 8 seconds for multiple files
      })
    })
  })

  describe('Real-time Communication Performance', () => {
    it('should establish WebSocket connection quickly', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/chat')
      
      cy.window().then((win) => {
        const startTime = Date.now()
        
        // Monitor WebSocket connection
        const checkConnection = () => {
          if (win.socket && win.socket.connected) {
            const endTime = Date.now()
            const connectionTime = endTime - startTime
            expect(connectionTime).to.be.lessThan(2000) // 2 seconds to connect
            
            cy.task('measurePerformance', {
              operation: 'websocket-connection',
              connectionTime
            })
          } else {
            setTimeout(checkConnection, 100)
          }
        }
        
        checkConnection()
      })
    })

    it('should handle message sending efficiently', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/chat')
      
      // Wait for WebSocket connection
      cy.window().then((win) => {
        cy.wrap(win).its('socket.connected').should('be.true')
      })
      
      const startTime = Date.now()
      
      cy.get('[data-testid="message-input"]').type('Performance test message')
      cy.get('[data-testid="send-message-button"]').click()
      
      cy.get('[data-testid="message-item"]').should('contain', 'Performance test message').then(() => {
        const endTime = Date.now()
        const messageTime = endTime - startTime
        expect(messageTime).to.be.lessThan(1000) // 1 second for message delivery
      })
    })

    it('should handle video call initialization efficiently', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/chat')
      
      const startTime = Date.now()
      
      cy.get('[data-testid="video-call-button"]').click()
      
      cy.get('[data-testid="video-interface"]').should('be.visible').then(() => {
        const endTime = Date.now()
        const initTime = endTime - startTime
        expect(initTime).to.be.lessThan(3000) // 3 seconds to initialize video call
        
        cy.task('measurePerformance', {
          operation: 'video-call-init',
          initTime
        })
      })
    })
  })

  describe('Component Rendering Performance', () => {
    it('should render dashboard components quickly', () => {
      cy.loginAsStudent()
      
      const startTime = performance.now()
      
      cy.get('[data-testid="dashboard-content"]').should('be.visible').then(() => {
        const endTime = performance.now()
        const renderTime = endTime - startTime
        expect(renderTime).to.be.lessThan(performanceThresholds.renderTime)
      })
      
      // Test individual widget rendering
      cy.get('[data-testid="project-overview-widget"]').should('be.visible')
      cy.get('[data-testid="recent-activity-widget"]').should('be.visible')
      cy.get('[data-testid="upcoming-deadlines-widget"]').should('be.visible')
    })

    it('should handle large data sets efficiently', () => {
      cy.loginAsLecturer()
      cy.visit('/dashboard/students')
      
      // Simulate large student list
      cy.intercept('GET', '/api/lecturer/students', {
        statusCode: 200,
        body: Array.from({ length: 100 }, (_, i) => ({
          id: i + 1,
          name: `Student ${i + 1}`,
          email: `student${i + 1}@example.com`,
          progress: Math.random() * 100
        }))
      }).as('getStudents')
      
      const startTime = performance.now()
      
      cy.reload()
      cy.wait('@getStudents')
      
      cy.get('[data-testid="students-table"]').should('be.visible').then(() => {
        const endTime = performance.now()
        const renderTime = endTime - startTime
        expect(renderTime).to.be.lessThan(1000) // 1 second for large data sets
        
        // Test that all rows are rendered
        cy.get('[data-testid="student-row"]').should('have.length', 100)
      })
    })

    it('should handle virtual scrolling efficiently', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/files')
      
      // Simulate large file list
      cy.intercept('GET', '/api/files', {
        statusCode: 200,
        body: Array.from({ length: 1000 }, (_, i) => ({
          id: i + 1,
          name: `file-${i + 1}.pdf`,
          size: Math.random() * 10000000,
          uploadedAt: new Date().toISOString()
        }))
      }).as('getFiles')
      
      cy.reload()
      cy.wait('@getFiles')
      
      const startTime = performance.now()
      
      // Test scrolling performance
      cy.get('[data-testid="file-list"]').scrollTo('bottom', { duration: 2000 })
      
      cy.get('[data-testid="file-item"]').should('be.visible').then(() => {
        const endTime = performance.now()
        const scrollTime = endTime - startTime
        expect(scrollTime).to.be.lessThan(3000) // 3 seconds for scrolling
        
        // Verify virtual scrolling is working (not all items rendered)
        cy.get('[data-testid="file-item"]').should('have.length.lessThan', 1000)
      })
    })
  })

  describe('Memory Usage and Leaks', () => {
    it('should not have significant memory leaks during navigation', () => {
      cy.loginAsStudent()
      
      cy.window().then((win) => {
        const initialMemory = (win.performance as any).memory?.usedJSHeapSize || 0
        
        // Navigate through different pages
        const pages = [
          '/dashboard',
          '/dashboard/timeline',
          '/dashboard/files',
          '/dashboard/chat',
          '/dashboard/calendar'
        ]
        
        pages.forEach(page => {
          cy.visit(page)
          cy.wait(1000) // Allow time for page to load
        })
        
        // Force garbage collection if available
        if (win.gc) {
          win.gc()
        }
        
        cy.wait(2000) // Allow time for cleanup
        
        cy.window().then((finalWin) => {
          const finalMemory = (finalWin.performance as any).memory?.usedJSHeapSize || 0
          const memoryIncrease = finalMemory - initialMemory
          
          // Memory increase should be reasonable (less than 50MB)
          expect(memoryIncrease).to.be.lessThan(50 * 1024 * 1024)
          
          cy.task('measurePerformance', {
            operation: 'memory-usage',
            initialMemory,
            finalMemory,
            memoryIncrease
          })
        })
      })
    })

    it('should clean up event listeners properly', () => {
      cy.loginAsStudent()
      
      cy.window().then((win) => {
        const initialListeners = Object.keys(win).filter(key => key.startsWith('on')).length
        
        // Create and destroy components that add event listeners
        cy.get('[data-testid="create-project-button"]').click()
        cy.get('[data-testid="project-modal"]').should('be.visible')
        cy.get('body').type('{esc}')
        cy.get('[data-testid="project-modal"]').should('not.exist')
        
        // Repeat several times
        for (let i = 0; i < 5; i++) {
          cy.get('[data-testid="create-project-button"]').click()
          cy.get('body').type('{esc}')
          cy.wait(100)
        }
        
        cy.window().then((finalWin) => {
          const finalListeners = Object.keys(finalWin).filter(key => key.startsWith('on')).length
          const listenerIncrease = finalListeners - initialListeners
          
          // Should not accumulate event listeners
          expect(listenerIncrease).to.be.lessThan(10)
        })
      })
    })
  })

  describe('Bundle Size and Loading Performance', () => {
    it('should have reasonable bundle sizes', () => {
      cy.visit('/')
      
      cy.window().then((win) => {
        const performance = win.performance
        const resourceEntries = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
        
        // Check JavaScript bundle sizes
        const jsFiles = resourceEntries.filter(entry => entry.name.includes('.js'))
        const totalJSSize = jsFiles.reduce((total, file) => total + (file.transferSize || 0), 0)
        
        // Total JS should be less than 1MB
        expect(totalJSSize).to.be.lessThan(1024 * 1024)
        
        // Check CSS bundle sizes
        const cssFiles = resourceEntries.filter(entry => entry.name.includes('.css'))
        const totalCSSSize = cssFiles.reduce((total, file) => total + (file.transferSize || 0), 0)
        
        // Total CSS should be less than 200KB
        expect(totalCSSSize).to.be.lessThan(200 * 1024)
        
        cy.task('measurePerformance', {
          operation: 'bundle-sizes',
          totalJSSize,
          totalCSSSize,
          jsFileCount: jsFiles.length,
          cssFileCount: cssFiles.length
        })
      })
    })

    it('should implement code splitting effectively', () => {
      cy.visit('/')
      
      cy.window().then((win) => {
        const performance = win.performance
        const resourceEntries = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
        
        const initialJSFiles = resourceEntries.filter(entry => entry.name.includes('.js')).length
        
        // Navigate to a different section that should load additional chunks
        cy.get('[data-testid="signin-link"]').click()
        
        cy.wait(2000) // Allow time for chunks to load
        
        cy.window().then((newWin) => {
          const newPerformance = newWin.performance
          const newResourceEntries = newPerformance.getEntriesByType('resource') as PerformanceResourceTiming[]
          const newJSFiles = newResourceEntries.filter(entry => entry.name.includes('.js')).length
          
          // Should have loaded additional chunks
          expect(newJSFiles).to.be.greaterThan(initialJSFiles)
          
          // But not too many (indicating good code splitting)
          expect(newJSFiles - initialJSFiles).to.be.lessThan(5)
        })
      })
    })
  })

  describe('Database Query Performance', () => {
    it('should handle complex queries efficiently', () => {
      cy.loginAsLecturer()
      cy.visit('/dashboard/analytics')
      
      // Measure analytics query performance
      cy.intercept('GET', '/api/analytics/learning', (req) => {
        const startTime = Date.now()
        req.reply((res) => {
          const endTime = Date.now()
          const queryTime = endTime - startTime
          expect(queryTime).to.be.lessThan(1000) // 1 second for complex analytics
          res.send({ statusCode: 200, body: { metrics: {} } })
        })
      }).as('analyticsQuery')
      
      cy.get('[data-testid="analytics-dashboard"]').should('be.visible')
      cy.wait('@analyticsQuery')
    })

    it('should handle pagination efficiently', () => {
      cy.loginAsStudent()
      cy.visit('/dashboard/files')
      
      // Test pagination performance
      cy.intercept('GET', '/api/files?page=*', (req) => {
        const startTime = Date.now()
        req.reply((res) => {
          const endTime = Date.now()
          const queryTime = endTime - startTime
          expect(queryTime).to.be.lessThan(500) // 500ms for paginated queries
          res.send({ statusCode: 200, body: { files: [], total: 100 } })
        })
      }).as('paginatedQuery')
      
      cy.get('[data-testid="next-page-button"]').click()
      cy.wait('@paginatedQuery')
      
      cy.get('[data-testid="next-page-button"]').click()
      cy.wait('@paginatedQuery')
    })
  })

  describe('Performance Regression Testing', () => {
    it('should maintain performance benchmarks over time', () => {
      const benchmarks = {
        landingPageLoad: 0,
        dashboardLoad: 0,
        apiResponse: 0,
        fileUpload: 0
      }
      
      // Landing page benchmark
      const landingStart = performance.now()
      cy.visit('/')
      cy.get('[data-testid="hero-section"]').should('be.visible').then(() => {
        benchmarks.landingPageLoad = performance.now() - landingStart
      })
      
      // Dashboard benchmark
      const dashboardStart = performance.now()
      cy.loginAsStudent()
      cy.get('[data-testid="dashboard-content"]').should('be.visible').then(() => {
        benchmarks.dashboardLoad = performance.now() - dashboardStart
      })
      
      // API benchmark
      cy.intercept('GET', '/api/projects', (req) => {
        const apiStart = Date.now()
        req.reply((res) => {
          benchmarks.apiResponse = Date.now() - apiStart
          res.send({ statusCode: 200, body: [] })
        })
      }).as('apiTest')
      
      cy.reload()
      cy.wait('@apiTest')
      
      // Store benchmarks for comparison
      cy.task('measurePerformance', {
        operation: 'regression-test',
        benchmarks,
        timestamp: new Date().toISOString()
      })
      
      // Compare with previous benchmarks (would be stored in a file or database)
      cy.then(() => {
        // This would compare with historical data
        expect(benchmarks.landingPageLoad).to.be.lessThan(performanceThresholds.pageLoad)
        expect(benchmarks.dashboardLoad).to.be.lessThan(performanceThresholds.pageLoad)
        expect(benchmarks.apiResponse).to.be.lessThan(performanceThresholds.apiResponse)
      })
    })
  })
})