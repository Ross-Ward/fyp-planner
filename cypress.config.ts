import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    supportFile: 'cypress/support/e2e.ts',
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    viewportWidth: 1280,
    viewportHeight: 720,
    video: true,
    videosFolder: 'cypress/videos',
    screenshotOnRunFailure: true,
    screenshotsFolder: 'cypress/screenshots',
    defaultCommandTimeout: 15000,
    requestTimeout: 15000,
    responseTimeout: 15000,
    pageLoadTimeout: 30000,
    retries: {
      runMode: 2,
      openMode: 0,
    },
    env: {
      // Test environment variables
      TEST_USER_EMAIL: 'test@example.com',
      TEST_USER_PASSWORD: 'password123',
      TEST_LECTURER_EMAIL: 'lecturer@example.com',
      TEST_LECTURER_PASSWORD: 'password123',
      TEST_ADMIN_EMAIL: 'admin@example.com',
      TEST_ADMIN_PASSWORD: 'password123',
      // Performance thresholds
      PERFORMANCE_BUDGET: {
        FCP: 2000, // First Contentful Paint
        LCP: 4000, // Largest Contentful Paint
        CLS: 0.1,  // Cumulative Layout Shift
        FID: 100,  // First Input Delay
      },
      // Accessibility settings
      A11Y_OPTIONS: {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21aa']
        }
      }
    },
    setupNodeEvents(on, config) {
      // Import database tasks
      const { seedTestDatabase, cleanupTestDatabase } = require('./cypress/support/database-tasks')
      
      // Performance monitoring and database tasks
      on('task', {
        log(message) {
          console.log(message)
          return null
        },
        table(message) {
          console.table(message)
          return null
        },
        // Database tasks
        'db:seed': seedTestDatabase,
        'db:cleanup': cleanupTestDatabase,
        // Performance measurement task
        measurePerformance(metrics) {
          console.log('Performance Metrics:', metrics)
          return null
        },
        // Cross-browser testing task
        setBrowserConfig(browserName) {
          if (browserName === 'chrome') {
            config.chromeWebSecurity = false
          }
          return config
        },
        // Mobile testing task
        setMobileViewport(device) {
          const devices = {
            'iphone-x': { width: 375, height: 812 },
            'ipad': { width: 768, height: 1024 },
            'samsung-s10': { width: 360, height: 760 }
          }
          return devices[device] || devices['iphone-x']
        }
      })

      // Code coverage setup
      require('@cypress/code-coverage/task')(on, config)
      
      // Accessibility plugin
      on('file:preprocessor', require('@cypress/webpack-preprocessor')({
        webpackOptions: {
          resolve: {
            extensions: ['.ts', '.js']
          },
          module: {
            rules: [
              {
                test: /\.ts$/,
                exclude: [/node_modules/],
                use: [
                  {
                    loader: 'ts-loader'
                  }
                ]
              }
            ]
          }
        }
      }))
      
      return config
    },
  },
  component: {
    devServer: {
      framework: 'next',
      bundler: 'webpack',
    },
    specPattern: 'cypress/component/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: 'cypress/support/component.ts',
  },
})