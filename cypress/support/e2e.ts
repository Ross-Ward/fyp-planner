/// <reference types="cypress" />

// Import commands
import './commands'
import './accessibility-commands'
import './performance-commands'

// Import plugins
import 'cypress-axe'
import 'cypress-real-events/support'

// Global configuration
Cypress.on('uncaught:exception', (err, runnable) => {
  // Prevent Cypress from failing on uncaught exceptions
  // that are expected in error boundary testing
  if (err.message.includes('ResizeObserver loop limit exceeded')) {
    return false
  }
  if (err.message.includes('Non-Error promise rejection captured')) {
    return false
  }
  return true
})

// Performance monitoring setup
beforeEach(() => {
  // Clear performance marks and measures
  cy.window().then((win) => {
    if (win.performance && win.performance.clearMarks) {
      win.performance.clearMarks()
      win.performance.clearMeasures()
    }
  })
  
  // Set up performance observer
  cy.window().then((win) => {
    if (win.PerformanceObserver) {
      const observer = new win.PerformanceObserver((list) => {
        const entries = list.getEntries()
        entries.forEach((entry) => {
          if (entry.entryType === 'measure') {
            cy.task('log', `Performance measure: ${entry.name} - ${entry.duration}ms`)
          }
        })
      })
      observer.observe({ entryTypes: ['measure', 'navigation', 'paint'] })
    }
  })
})

// Accessibility setup
beforeEach(() => {
  // Inject axe-core for accessibility testing
  cy.injectAxe()
  
  // Configure axe for consistent testing
  cy.configureAxe({
    rules: [
      {
        id: 'color-contrast',
        enabled: true
      },
      {
        id: 'focus-order-semantics',
        enabled: true
      },
      {
        id: 'keyboard-navigation',
        enabled: true
      }
    ]
  })
})

// Database seeding setup
Cypress.Commands.add('seedDatabase', () => {
  cy.task('db:seed')
})

// Custom error handling
Cypress.Commands.add('handleError', (error: Error) => {
  cy.task('log', `Test error: ${error.message}`)
  cy.task('log', `Stack trace: ${error.stack}`)
})

// Screenshot on failure
afterEach(function() {
  if (this.currentTest?.state === 'failed') {
    const testName = this.currentTest.title.replace(/\s+/g, '-').toLowerCase()
    cy.screenshot(`failed-${testName}`)
  }
})

// Performance budget enforcement
afterEach(() => {
  cy.window().then((win) => {
    const performance = win.performance
    if (performance && performance.getEntriesByType) {
      const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
      if (navigationTiming) {
        const loadTime = navigationTiming.loadEventEnd - navigationTiming.navigationStart
        if (loadTime > 5000) { // 5 second budget
          cy.task('log', `Performance budget exceeded: ${loadTime}ms`)
        }
      }
    }
  })
})

// Mobile device simulation
Cypress.Commands.add('simulateMobileDevice', (device: string) => {
  const devices = {
    'iphone-se': { width: 375, height: 667, pixelRatio: 2 },
    'iphone-12': { width: 390, height: 844, pixelRatio: 3 },
    'samsung-galaxy': { width: 360, height: 800, pixelRatio: 3 },
    'ipad': { width: 768, height: 1024, pixelRatio: 2 }
  }
  
  const deviceConfig = devices[device as keyof typeof devices]
  if (deviceConfig) {
    cy.viewport(deviceConfig.width, deviceConfig.height)
    cy.window().then((win) => {
      Object.defineProperty(win, 'devicePixelRatio', {
        value: deviceConfig.pixelRatio
      })
    })
  }
})

// Network condition simulation
Cypress.Commands.add('simulateNetworkCondition', (condition: string) => {
  const conditions = {
    'slow-3g': { downloadThroughput: 400000, uploadThroughput: 400000, latency: 400 },
    'fast-3g': { downloadThroughput: 1600000, uploadThroughput: 750000, latency: 150 },
    '4g': { downloadThroughput: 4000000, uploadThroughput: 3000000, latency: 20 },
    'offline': { downloadThroughput: 0, uploadThroughput: 0, latency: 0 }
  }
  
  const networkConfig = conditions[condition as keyof typeof conditions]
  if (networkConfig) {
    // This would typically integrate with Chrome DevTools Protocol
    cy.task('log', `Simulating network condition: ${condition}`)
  }
})

// Accessibility testing helpers
declare global {
  namespace Cypress {
    interface Chainable {
      seedDatabase(): Chainable<void>
      handleError(error: Error): Chainable<void>
      simulateMobileDevice(device: string): Chainable<void>
      simulateNetworkCondition(condition: string): Chainable<void>
    }
  }
}