#!/usr/bin/env node

const cypress = require('cypress')
const fs = require('fs')
const path = require('path')

// Test configuration
const testConfig = {
  browsers: ['chrome', 'firefox', 'edge'],
  viewports: [
    { name: 'desktop', width: 1280, height: 720 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 375, height: 667 }
  ],
  testSuites: [
    'workflows/complete-student-workflow.cy.ts',
    'workflows/complete-lecturer-workflow.cy.ts',
    'cross-browser/browser-compatibility.cy.ts',
    'mobile/mobile-responsiveness.cy.ts',
    'accessibility/a11y.cy.ts',
    'performance/performance-benchmarks.cy.ts'
  ]
}

// Performance tracking
const performanceResults = {
  testRuns: [],
  summary: {
    totalTests: 0,
    passedTests: 0,
    failedTests: 0,
    averageRunTime: 0,
    performanceIssues: []
  }
}

// Utility functions
function logMessage(message, type = 'info') {
  const timestamp = new Date().toISOString()
  const prefix = type === 'error' ? '❌' : type === 'success' ? '✅' : 'ℹ️'
  console.log(`${prefix} [${timestamp}] ${message}`)
}

function generateReport(results) {
  const reportPath = path.join(__dirname, '../reports/e2e-test-report.json')
  const reportDir = path.dirname(reportPath)
  
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true })
  }
  
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2))
  logMessage(`Test report generated: ${reportPath}`, 'success')
}

function generatePerformanceReport() {
  const reportPath = path.join(__dirname, '../reports/performance-report.json')
  fs.writeFileSync(reportPath, JSON.stringify(performanceResults, null, 2))
  logMessage(`Performance report generated: ${reportPath}`, 'success')
}

// Main test runner
async function runE2ETests() {
  logMessage('Starting comprehensive E2E test suite...', 'info')
  
  const startTime = Date.now()
  let totalResults = {
    runs: [],
    totalDuration: 0,
    totalTests: 0,
    totalPassed: 0,
    totalFailed: 0,
    totalSkipped: 0
  }

  try {
    // Run tests for each browser
    for (const browser of testConfig.browsers) {
      logMessage(`Running tests in ${browser}...`, 'info')
      
      const browserResults = await cypress.run({
        browser: browser,
        spec: 'cypress/e2e/**/*.cy.ts',
        config: {
          video: true,
          screenshotOnRunFailure: true,
          reporter: 'mochawesome',
          reporterOptions: {
            reportDir: `cypress/reports/${browser}`,
            overwrite: false,
            html: true,
            json: true
          }
        },
        env: {
          BROWSER: browser
        }
      })
      
      totalResults.runs.push({
        browser,
        ...browserResults
      })
      
      totalResults.totalTests += browserResults.totalTests || 0
      totalResults.totalPassed += browserResults.totalPassed || 0
      totalResults.totalFailed += browserResults.totalFailed || 0
      totalResults.totalSkipped += browserResults.totalSkipped || 0
      totalResults.totalDuration += browserResults.totalDuration || 0
      
      if (browserResults.totalFailed > 0) {
        logMessage(`${browserResults.totalFailed} tests failed in ${browser}`, 'error')
      } else {
        logMessage(`All tests passed in ${browser}`, 'success')
      }
    }
    
    // Run mobile responsiveness tests
    logMessage('Running mobile responsiveness tests...', 'info')
    
    for (const viewport of testConfig.viewports) {
      const mobileResults = await cypress.run({
        browser: 'chrome',
        spec: 'cypress/e2e/mobile/mobile-responsiveness.cy.ts',
        config: {
          viewportWidth: viewport.width,
          viewportHeight: viewport.height,
          video: true,
          screenshotOnRunFailure: true,
          reporter: 'mochawesome',
          reporterOptions: {
            reportDir: `cypress/reports/mobile-${viewport.name}`,
            overwrite: false,
            html: true,
            json: true
          }
        },
        env: {
          VIEWPORT: viewport.name
        }
      })
      
      totalResults.runs.push({
        browser: 'chrome',
        viewport: viewport.name,
        ...mobileResults
      })
    }
    
    // Run accessibility tests
    logMessage('Running accessibility tests...', 'info')
    
    const a11yResults = await cypress.run({
      browser: 'chrome',
      spec: 'cypress/e2e/accessibility/a11y.cy.ts',
      config: {
        video: true,
        screenshotOnRunFailure: true,
        reporter: 'mochawesome',
        reporterOptions: {
          reportDir: 'cypress/reports/accessibility',
          overwrite: false,
          html: true,
          json: true
        }
      }
    })
    
    totalResults.runs.push({
      browser: 'chrome',
      testType: 'accessibility',
      ...a11yResults
    })
    
    // Run performance tests
    logMessage('Running performance tests...', 'info')
    
    const performanceTestResults = await cypress.run({
      browser: 'chrome',
      spec: 'cypress/e2e/performance/performance-benchmarks.cy.ts',
      config: {
        video: true,
        screenshotOnRunFailure: true,
        reporter: 'mochawesome',
        reporterOptions: {
          reportDir: 'cypress/reports/performance',
          overwrite: false,
          html: true,
          json: true
        }
      }
    })
    
    totalResults.runs.push({
      browser: 'chrome',
      testType: 'performance',
      ...performanceTestResults
    })
    
    const endTime = Date.now()
    totalResults.totalDuration = endTime - startTime
    
    // Generate comprehensive report
    generateReport(totalResults)
    generatePerformanceReport()
    
    // Log summary
    logMessage('='.repeat(50), 'info')
    logMessage('E2E Test Suite Summary:', 'info')
    logMessage(`Total Tests: ${totalResults.totalTests}`, 'info')
    logMessage(`Passed: ${totalResults.totalPassed}`, 'success')
    logMessage(`Failed: ${totalResults.totalFailed}`, totalResults.totalFailed > 0 ? 'error' : 'info')
    logMessage(`Skipped: ${totalResults.totalSkipped}`, 'info')
    logMessage(`Total Duration: ${Math.round(totalResults.totalDuration / 1000)}s`, 'info')
    logMessage('='.repeat(50), 'info')
    
    // Exit with appropriate code
    process.exit(totalResults.totalFailed > 0 ? 1 : 0)
    
  } catch (error) {
    logMessage(`Test execution failed: ${error.message}`, 'error')
    console.error(error)
    process.exit(1)
  }
}

// Performance monitoring
function trackPerformance(testName, duration, metrics = {}) {
  performanceResults.testRuns.push({
    testName,
    duration,
    metrics,
    timestamp: new Date().toISOString()
  })
  
  performanceResults.summary.totalTests++
  
  if (metrics.failed) {
    performanceResults.summary.failedTests++
  } else {
    performanceResults.summary.passedTests++
  }
  
  // Check for performance issues
  if (duration > 30000) { // 30 seconds threshold
    performanceResults.summary.performanceIssues.push({
      testName,
      issue: 'Slow test execution',
      duration
    })
  }
  
  // Update average
  const totalDuration = performanceResults.testRuns.reduce((sum, run) => sum + run.duration, 0)
  performanceResults.summary.averageRunTime = totalDuration / performanceResults.testRuns.length
}

// CLI argument parsing
const args = process.argv.slice(2)
const options = {
  browser: args.includes('--browser') ? args[args.indexOf('--browser') + 1] : 'chrome',
  spec: args.includes('--spec') ? args[args.indexOf('--spec') + 1] : null,
  headed: args.includes('--headed'),
  record: args.includes('--record'),
  parallel: args.includes('--parallel')
}

// Override config based on CLI args
if (options.browser && options.browser !== 'all') {
  testConfig.browsers = [options.browser]
}

if (options.spec) {
  testConfig.testSuites = [options.spec]
}

// Run the tests
if (require.main === module) {
  runE2ETests()
}

module.exports = {
  runE2ETests,
  testConfig,
  trackPerformance
}