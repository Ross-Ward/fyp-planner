/// <reference types="cypress" />

// Performance testing commands

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Measure page load performance
       */
      measurePageLoad(): Chainable<any>
      
      /**
       * Measure API response time
       */
      measureApiResponse(url: string): Chainable<number>
      
      /**
       * Measure component render time
       */
      measureRenderTime(selector: string): Chainable<number>
      
      /**
       * Check Core Web Vitals
       */
      checkCoreWebVitals(): Chainable<any>
      
      /**
       * Monitor memory usage
       */
      monitorMemoryUsage(): Chainable<any>
      
      /**
       * Test bundle size
       */
      testBundleSize(): Chainable<any>
      
      /**
       * Simulate slow network
       */
      simulateSlowNetwork(): Chainable<void>
      
      /**
       * Test performance under load
       */
      testPerformanceUnderLoad(operations: number): Chainable<void>
    }
  }
}

// Measure page load performance
Cypress.Commands.add('measurePageLoad', () => {
  cy.window().then((win) => {
    const performance = win.performance
    const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
    
    if (navigationTiming) {
      const metrics = {
        loadTime: navigationTiming.loadEventEnd - navigationTiming.navigationStart,
        domContentLoaded: navigationTiming.domContentLoadedEventEnd - navigationTiming.navigationStart,
        firstByte: navigationTiming.responseStart - navigationTiming.navigationStart,
        domInteractive: navigationTiming.domInteractive - navigationTiming.navigationStart,
        domComplete: navigationTiming.domComplete - navigationTiming.navigationStart
      }
      
      // Get paint timings
      const paintEntries = performance.getEntriesByType('paint')
      const fcp = paintEntries.find(entry => entry.name === 'first-contentful-paint')
      const fp = paintEntries.find(entry => entry.name === 'first-paint')
      
      if (fcp) metrics['firstContentfulPaint'] = fcp.startTime
      if (fp) metrics['firstPaint'] = fp.startTime
      
      cy.task('measurePerformance', {
        type: 'page-load',
        url: win.location.href,
        metrics,
        timestamp: new Date().toISOString()
      })
      
      return cy.wrap(metrics)
    }
    
    return cy.wrap({})
  })
})

// Measure API response time
Cypress.Commands.add('measureApiResponse', (url: string) => {
  let startTime: number
  
  cy.intercept('**/api/**', (req) => {
    if (req.url.includes(url)) {
      startTime = Date.now()
    }
  }).as('apiCall')
  
  cy.intercept('**/api/**', (req) => {
    if (req.url.includes(url)) {
      req.reply((res) => {
        const endTime = Date.now()
        const responseTime = endTime - startTime
        
        cy.task('measurePerformance', {
          type: 'api-response',
          url: req.url,
          method: req.method,
          responseTime,
          statusCode: res.statusCode,
          timestamp: new Date().toISOString()
        })
        
        res.send()
      })
    }
  })
  
  return cy.wrap(null).then(() => startTime ? Date.now() - startTime : 0)
})

// Measure component render time
Cypress.Commands.add('measureRenderTime', (selector: string) => {
  const startTime = performance.now()
  
  cy.get(selector).should('be.visible').then(() => {
    const endTime = performance.now()
    const renderTime = endTime - startTime
    
    cy.task('measurePerformance', {
      type: 'component-render',
      selector,
      renderTime,
      timestamp: new Date().toISOString()
    })
    
    return cy.wrap(renderTime)
  })
})

// Check Core Web Vitals
Cypress.Commands.add('checkCoreWebVitals', () => {
  cy.window().then((win) => {
    const vitals = {
      fcp: 0,
      lcp: 0,
      fid: 0,
      cls: 0,
      ttfb: 0
    }
    
    // First Contentful Paint
    const paintEntries = win.performance.getEntriesByType('paint')
    const fcp = paintEntries.find(entry => entry.name === 'first-contentful-paint')
    if (fcp) vitals.fcp = fcp.startTime
    
    // Time to First Byte
    const navigationTiming = win.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
    if (navigationTiming) {
      vitals.ttfb = navigationTiming.responseStart - navigationTiming.navigationStart
    }
    
    // Largest Contentful Paint
    if (win.PerformanceObserver) {
      const lcpObserver = new win.PerformanceObserver((list) => {
        const entries = list.getEntries()
        const lastEntry = entries[entries.length - 1]
        if (lastEntry) {
          vitals.lcp = lastEntry.startTime
        }
      })
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] })
      
      // Cumulative Layout Shift
      const clsObserver = new win.PerformanceObserver((list) => {
        let clsValue = 0
        for (const entry of list.getEntries()) {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value
          }
        }
        vitals.cls = clsValue
      })
      clsObserver.observe({ entryTypes: ['layout-shift'] })
      
      // First Input Delay
      const fidObserver = new win.PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          vitals.fid = (entry as any).processingStart - entry.startTime
        }
      })
      fidObserver.observe({ entryTypes: ['first-input'] })
    }
    
    // Wait for measurements to complete
    cy.wait(3000).then(() => {
      cy.task('measurePerformance', {
        type: 'core-web-vitals',
        vitals,
        timestamp: new Date().toISOString()
      })
      
      // Validate against thresholds
      const thresholds = Cypress.env('PERFORMANCE_BUDGET')
      if (thresholds) {
        if (vitals.fcp > 0) expect(vitals.fcp).to.be.lessThan(thresholds.FCP)
        if (vitals.lcp > 0) expect(vitals.lcp).to.be.lessThan(thresholds.LCP)
        if (vitals.cls > 0) expect(vitals.cls).to.be.lessThan(thresholds.CLS)
        if (vitals.fid > 0) expect(vitals.fid).to.be.lessThan(thresholds.FID)
      }
      
      return cy.wrap(vitals)
    })
  })
})

// Monitor memory usage
Cypress.Commands.add('monitorMemoryUsage', () => {
  cy.window().then((win) => {
    const memory = (win.performance as any).memory
    
    if (memory) {
      const memoryInfo = {
        usedJSHeapSize: memory.usedJSHeapSize,
        totalJSHeapSize: memory.totalJSHeapSize,
        jsHeapSizeLimit: memory.jsHeapSizeLimit,
        timestamp: new Date().toISOString()
      }
      
      cy.task('measurePerformance', {
        type: 'memory-usage',
        memory: memoryInfo
      })
      
      // Check for memory leaks (heap size growing too large)
      const heapUsagePercent = (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100
      expect(heapUsagePercent).to.be.lessThan(80) // 80% threshold
      
      return cy.wrap(memoryInfo)
    }
    
    return cy.wrap({})
  })
})

// Test bundle size
Cypress.Commands.add('testBundleSize', () => {
  cy.window().then((win) => {
    const performance = win.performance
    const resourceEntries = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    
    const bundles = {
      javascript: {
        files: resourceEntries.filter(entry => entry.name.includes('.js')),
        totalSize: 0,
        gzippedSize: 0
      },
      css: {
        files: resourceEntries.filter(entry => entry.name.includes('.css')),
        totalSize: 0,
        gzippedSize: 0
      },
      images: {
        files: resourceEntries.filter(entry => 
          entry.name.includes('.jpg') || 
          entry.name.includes('.png') || 
          entry.name.includes('.svg') || 
          entry.name.includes('.webp')
        ),
        totalSize: 0
      }
    }
    
    // Calculate sizes
    bundles.javascript.totalSize = bundles.javascript.files.reduce(
      (total, file) => total + (file.transferSize || 0), 0
    )
    bundles.css.totalSize = bundles.css.files.reduce(
      (total, file) => total + (file.transferSize || 0), 0
    )
    bundles.images.totalSize = bundles.images.files.reduce(
      (total, file) => total + (file.transferSize || 0), 0
    )
    
    cy.task('measurePerformance', {
      type: 'bundle-analysis',
      bundles,
      timestamp: new Date().toISOString()
    })
    
    // Validate bundle sizes
    expect(bundles.javascript.totalSize).to.be.lessThan(1024 * 1024) // 1MB JS limit
    expect(bundles.css.totalSize).to.be.lessThan(200 * 1024) // 200KB CSS limit
    expect(bundles.images.totalSize).to.be.lessThan(2 * 1024 * 1024) // 2MB images limit
    
    return cy.wrap(bundles)
  })
})

// Simulate slow network
Cypress.Commands.add('simulateSlowNetwork', () => {
  // This would typically integrate with Chrome DevTools Protocol
  // For now, we'll add delays to network requests
  cy.intercept('**/*', (req) => {
    req.reply((res) => {
      res.delay(Math.random() * 1000 + 500) // 500-1500ms delay
      res.send()
    })
  })
  
  cy.task('log', 'Simulating slow network conditions')
})

// Test performance under load
Cypress.Commands.add('testPerformanceUnderLoad', (operations: number) => {
  const startTime = performance.now()
  let completedOperations = 0
  
  // Simulate multiple concurrent operations
  for (let i = 0; i < operations; i++) {
    cy.window().then((win) => {
      // Simulate CPU-intensive operation
      const start = Date.now()
      while (Date.now() - start < 10) {
        // Busy wait for 10ms
      }
      completedOperations++
    })
  }
  
  cy.then(() => {
    const endTime = performance.now()
    const totalTime = endTime - startTime
    const operationsPerSecond = (completedOperations / totalTime) * 1000
    
    cy.task('measurePerformance', {
      type: 'load-test',
      operations: completedOperations,
      totalTime,
      operationsPerSecond,
      timestamp: new Date().toISOString()
    })
    
    // Ensure performance doesn't degrade significantly under load
    expect(operationsPerSecond).to.be.greaterThan(50) // Minimum 50 ops/sec
  })
})

// Performance monitoring utilities
Cypress.Commands.add('startPerformanceMonitoring', () => {
  cy.window().then((win) => {
    // Mark the start of monitoring
    if (win.performance && win.performance.mark) {
      win.performance.mark('monitoring-start')
    }
    
    // Set up continuous monitoring
    const monitoringInterval = setInterval(() => {
      const memory = (win.performance as any).memory
      if (memory) {
        cy.task('measurePerformance', {
          type: 'continuous-monitoring',
          memory: {
            usedJSHeapSize: memory.usedJSHeapSize,
            totalJSHeapSize: memory.totalJSHeapSize
          },
          timestamp: new Date().toISOString()
        })
      }
    }, 5000) // Monitor every 5 seconds
    
    // Store interval ID for cleanup
    win.performanceMonitoringInterval = monitoringInterval
  })
})

Cypress.Commands.add('stopPerformanceMonitoring', () => {
  cy.window().then((win) => {
    if (win.performanceMonitoringInterval) {
      clearInterval(win.performanceMonitoringInterval)
      delete win.performanceMonitoringInterval
    }
    
    if (win.performance && win.performance.mark) {
      win.performance.mark('monitoring-end')
      win.performance.measure('monitoring-duration', 'monitoring-start', 'monitoring-end')
    }
  })
})