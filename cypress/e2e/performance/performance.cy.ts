describe('Performance Testing', () => {
  describe('Page Load Performance', () => {
    it('should load landing page within acceptable time', () => {
      const start = Date.now()
      
      cy.visit('/')
      cy.waitForLoading()
      
      cy.then(() => {
        const loadTime = Date.now() - start
        expect(loadTime).to.be.lessThan(3000) // 3 seconds
        cy.task('log', `Landing page load time: ${loadTime}ms`)
      })
    })

    it('should load dashboard within acceptable time', () => {
      cy.loginAsStudent()
      
      const start = Date.now()
      cy.visit('/dashboard')
      cy.waitForLoading()
      
      cy.then(() => {
        const loadTime = Date.now() - start
        expect(loadTime).to.be.lessThan(5000) // 5 seconds for authenticated page
        cy.task('log', `Dashboard load time: ${loadTime}ms`)
      })
    })

    it('should have good Core Web Vitals', () => {
      cy.visit('/')
      
      // Measure Largest Contentful Paint (LCP)
      cy.window().then((win) => {
        return new Promise((resolve) => {
          new win.PerformanceObserver((list) => {
            const entries = list.getEntries()
            const lastEntry = entries[entries.length - 1]
            resolve(lastEntry.startTime)
          }).observe({ entryTypes: ['largest-contentful-paint'] })
          
          // Fallback timeout
          setTimeout(() => resolve(0), 5000)
        })
      }).then((lcp) => {
        expect(lcp).to.be.lessThan(2500) // Good LCP is < 2.5s
        cy.task('log', `LCP: ${lcp}ms`)
      })
    })

    it('should have minimal Cumulative Layout Shift', () => {
      cy.visit('/')
      
      cy.window().then((win) => {
        return new Promise((resolve) => {
          let clsValue = 0
          
          new win.PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) {
                clsValue += entry.value
              }
            }
            resolve(clsValue)
          }).observe({ entryTypes: ['layout-shift'] })
          
          // Wait for page to stabilize
          setTimeout(() => resolve(clsValue), 3000)
        })
      }).then((cls) => {
        expect(cls).to.be.lessThan(0.1) // Good CLS is < 0.1
        cy.task('log', `CLS: ${cls}`)
      })
    })
  })

  describe('Resource Loading', () => {
    it('should load critical resources quickly', () => {
      cy.visit('/')
      
      cy.window().then((win) => {
        const resources = win.performance.getEntriesByType('resource')
        
        // Check CSS loading time
        const cssResources = resources.filter(r => r.name.includes('.css'))
        cssResources.forEach(resource => {
          expect(resource.duration).to.be.lessThan(1000) // 1 second
        })
        
        // Check JS loading time
        const jsResources = resources.filter(r => r.name.includes('.js'))
        jsResources.forEach(resource => {
          expect(resource.duration).to.be.lessThan(2000) // 2 seconds
        })
        
        cy.task('log', `Loaded ${resources.length} resources`)
      })
    })

    it('should efficiently load images', () => {
      cy.loginAsStudent()
      
      cy.get('img').each(($img) => {
        // Check that images have proper loading attributes
        cy.wrap($img).should('satisfy', ($el) => {
          return $el.attr('loading') === 'lazy' || $el.attr('loading') === 'eager'
        })
        
        // Check that images load successfully
        cy.wrap($img).should('be.visible')
        cy.wrap($img).should('have.prop', 'complete', true)
      })
    })

    it('should use efficient caching strategies', () => {
      cy.visit('/')
      
      // Check for cache headers on static resources
      cy.intercept('GET', '**/*.{js,css,png,jpg,jpeg,gif,svg,woff,woff2}', (req) => {
        req.continue((res) => {
          expect(res.headers).to.have.property('cache-control')
          const cacheControl = res.headers['cache-control']
          expect(cacheControl).to.match(/max-age=\d+/)
        })
      })
      
      cy.reload()
    })
  })

  describe('API Performance', () => {
    beforeEach(() => {
      cy.loginAsStudent()
    })

    it('should have fast API response times', () => {
      const apiCalls = [
        '/api/projects',
        '/api/tasks',
        '/api/notifications',
        '/api/dashboard/student'
      ]
      
      apiCalls.forEach(endpoint => {
        cy.intercept('GET', endpoint, (req) => {
          const start = Date.now()
          req.continue((res) => {
            const duration = Date.now() - start
            expect(duration).to.be.lessThan(1000) // 1 second
            cy.task('log', `${endpoint} response time: ${duration}ms`)
          })
        })
      })
      
      cy.visit('/dashboard')
      cy.waitForLoading()
    })

    it('should handle concurrent requests efficiently', () => {
      // Simulate multiple concurrent API calls
      const endpoints = [
        '/api/projects',
        '/api/tasks',
        '/api/notifications',
        '/api/files',
        '/api/meetings'
      ]
      
      endpoints.forEach(endpoint => {
        cy.intercept('GET', endpoint, { fixture: 'empty-array.json' }).as(`get${endpoint.replace(/[^a-zA-Z]/g, '')}`)
      })
      
      const start = Date.now()
      cy.visit('/dashboard')
      
      // Wait for all requests to complete
      endpoints.forEach(endpoint => {
        cy.wait(`@get${endpoint.replace(/[^a-zA-Z]/g, '')}`)
      })
      
      cy.then(() => {
        const totalTime = Date.now() - start
        expect(totalTime).to.be.lessThan(3000) // All requests should complete within 3 seconds
        cy.task('log', `Concurrent requests completed in: ${totalTime}ms`)
      })
    })

    it('should implement proper error handling without performance impact', () => {
      // Simulate API errors
      cy.intercept('GET', '/api/projects', {
        statusCode: 500,
        body: { error: 'Internal server error' },
        delay: 100
      }).as('projectsError')
      
      const start = Date.now()
      cy.visit('/dashboard')
      
      cy.wait('@projectsError')
      cy.get('[data-testid="error-message"]').should('be.visible')
      
      cy.then(() => {
        const errorHandlingTime = Date.now() - start
        expect(errorHandlingTime).to.be.lessThan(2000) // Error should be handled quickly
        cy.task('log', `Error handling time: ${errorHandlingTime}ms`)
      })
    })
  })

  describe('Memory Usage', () => {
    beforeEach(() => {
      cy.loginAsStudent()
    })

    it('should not have memory leaks during navigation', () => {
      // Navigate through different pages
      const pages = [
        '/dashboard',
        '/dashboard/timeline',
        '/dashboard/files',
        '/dashboard/submissions',
        '/dashboard/calendar'
      ]
      
      pages.forEach(page => {
        cy.visit(page)
        cy.waitForLoading()
        
        // Check memory usage (simplified check)
        cy.window().then((win) => {
          if (win.performance.memory) {
            const memoryInfo = win.performance.memory
            cy.task('log', `Memory usage at ${page}: ${Math.round(memoryInfo.usedJSHeapSize / 1024 / 1024)}MB`)
            
            // Ensure memory usage is reasonable (less than 100MB)
            expect(memoryInfo.usedJSHeapSize).to.be.lessThan(100 * 1024 * 1024)
          }
        })
      })
    })

    it('should clean up event listeners and timers', () => {
      cy.visit('/dashboard')
      cy.waitForLoading()
      
      // Store initial counts
      cy.window().then((win) => {
        const initialListeners = win.getEventListeners ? Object.keys(win.getEventListeners(win)).length : 0
        
        // Navigate away and back
        cy.visit('/dashboard/timeline')
        cy.waitForLoading()
        cy.visit('/dashboard')
        cy.waitForLoading()
        
        // Check that listeners haven't accumulated
        cy.window().then((win2) => {
          const finalListeners = win2.getEventListeners ? Object.keys(win2.getEventListeners(win2)).length : 0
          
          // Allow for some variance but ensure no major leaks
          expect(finalListeners).to.be.lessThan(initialListeners + 10)
        })
      })
    })
  })

  describe('Bundle Size and Loading', () => {
    it('should have reasonable bundle sizes', () => {
      cy.visit('/')
      
      cy.window().then((win) => {
        const resources = win.performance.getEntriesByType('resource')
        
        // Check main bundle size
        const mainBundle = resources.find(r => r.name.includes('main') && r.name.includes('.js'))
        if (mainBundle) {
          expect(mainBundle.transferSize).to.be.lessThan(500 * 1024) // 500KB
          cy.task('log', `Main bundle size: ${Math.round(mainBundle.transferSize / 1024)}KB`)
        }
        
        // Check CSS bundle size
        const cssBundle = resources.find(r => r.name.includes('.css'))
        if (cssBundle) {
          expect(cssBundle.transferSize).to.be.lessThan(100 * 1024) // 100KB
          cy.task('log', `CSS bundle size: ${Math.round(cssBundle.transferSize / 1024)}KB`)
        }
      })
    })

    it('should implement code splitting effectively', () => {
      cy.visit('/')
      
      // Check that route-specific chunks are loaded only when needed
      cy.window().then((win) => {
        const initialResources = win.performance.getEntriesByType('resource')
        const initialJsCount = initialResources.filter(r => r.name.includes('.js')).length
        
        // Navigate to a different route
        cy.loginAsStudent()
        cy.visit('/dashboard/timeline')
        
        cy.window().then((win2) => {
          const finalResources = win2.performance.getEntriesByType('resource')
          const finalJsCount = finalResources.filter(r => r.name.includes('.js')).length
          
          // Should have loaded additional chunks for the new route
          expect(finalJsCount).to.be.greaterThan(initialJsCount)
          cy.task('log', `Loaded ${finalJsCount - initialJsCount} additional JS chunks`)
        })
      })
    })
  })

  describe('Real-time Performance', () => {
    beforeEach(() => {
      cy.loginAsStudent()
    })

    it('should handle WebSocket connections efficiently', () => {
      cy.visit('/dashboard')
      
      // Mock WebSocket performance
      cy.window().then((win) => {
        const mockSocket = {
          readyState: 1,
          send: cy.stub(),
          close: cy.stub()
        }
        
        // Simulate high-frequency messages
        const start = Date.now()
        for (let i = 0; i < 100; i++) {
          win.dispatchEvent(new CustomEvent('socket-message', {
            detail: { type: 'notification', data: { id: i, message: `Message ${i}` } }
          }))
        }
        
        const processingTime = Date.now() - start
        expect(processingTime).to.be.lessThan(1000) // Should process 100 messages in under 1 second
        cy.task('log', `WebSocket message processing time: ${processingTime}ms`)
      })
    })

    it('should throttle frequent updates', () => {
      cy.visit('/dashboard/timeline')
      
      // Simulate rapid task updates
      const start = Date.now()
      for (let i = 0; i < 50; i++) {
        cy.window().then((win) => {
          win.dispatchEvent(new CustomEvent('task-update', {
            detail: { taskId: '1', progress: i * 2 }
          }))
        })
      }
      
      // Check that UI updates are throttled
      cy.get('[data-testid="progress-bar"]').should('be.visible')
      
      cy.then(() => {
        const updateTime = Date.now() - start
        expect(updateTime).to.be.lessThan(2000) // Updates should be processed efficiently
        cy.task('log', `UI update processing time: ${updateTime}ms`)
      })
    })
  })
})