# FYP Planner - Comprehensive End-to-End Testing Suite

This directory contains a comprehensive end-to-end testing automation suite for the FYP Planner application, implementing complete user workflows, cross-browser compatibility testing, mobile responsiveness testing, accessibility testing, and performance benchmarking.

## 🚀 Features

### Complete User Workflows
- **Student Workflow**: Full lifecycle from registration to project completion
- **Lecturer Workflow**: Complete supervision process from student assignment to grading
- **Error Handling**: Comprehensive error scenario testing
- **Data Persistence**: Session and data consistency testing

### Cross-Browser Compatibility
- **Multi-Browser Support**: Chrome, Firefox, Edge testing
- **JavaScript Features**: ES6+ compatibility testing
- **CSS Compatibility**: Grid, Flexbox, and modern CSS features
- **File Operations**: Upload/download across browsers
- **Real-time Features**: WebSocket compatibility testing

### Mobile Responsiveness
- **Device Testing**: iPhone, Samsung, iPad simulation
- **Touch Interactions**: Tap, swipe, pinch gestures
- **Mobile UI**: Navigation, forms, and component optimization
- **Performance**: Mobile-specific performance testing
- **Offline Support**: PWA functionality testing

### Accessibility Testing
- **WCAG 2.1 AA Compliance**: Comprehensive accessibility standards
- **Keyboard Navigation**: Complete keyboard-only testing
- **Screen Reader Support**: ARIA labels and semantic structure
- **Visual Accessibility**: Color contrast and focus indicators
- **Assistive Technology**: Voice control and switch navigation

### Performance Benchmarking
- **Page Load Performance**: Core Web Vitals monitoring
- **API Performance**: Response time measurement
- **File Upload Performance**: Large file handling
- **Real-time Performance**: WebSocket and video call testing
- **Memory Usage**: Leak detection and monitoring

## 📁 Directory Structure

```
cypress/
├── e2e/                          # End-to-end test files
│   ├── workflows/                # Complete user workflow tests
│   │   ├── complete-student-workflow.cy.ts
│   │   └── complete-lecturer-workflow.cy.ts
│   ├── cross-browser/            # Browser compatibility tests
│   │   └── browser-compatibility.cy.ts
│   ├── mobile/                   # Mobile responsiveness tests
│   │   └── mobile-responsiveness.cy.ts
│   ├── accessibility/            # Accessibility compliance tests
│   │   └── a11y.cy.ts
│   ├── performance/              # Performance benchmarking tests
│   │   └── performance-benchmarks.cy.ts
│   └── security/                 # Security testing (existing)
├── support/                      # Support files and commands
│   ├── commands.ts               # Custom Cypress commands
│   ├── accessibility-commands.ts # Accessibility testing commands
│   ├── performance-commands.ts   # Performance testing commands
│   ├── database-tasks.ts         # Database seeding and cleanup
│   └── e2e.ts                   # Global configuration and setup
├── fixtures/                     # Test data and files
│   ├── sample-research.pdf
│   ├── sample-document.pdf
│   ├── mobile-test-file.pdf
│   └── small-test-file.txt
├── scripts/                      # Test execution scripts
│   └── run-e2e-tests.js         # Comprehensive test runner
└── reports/                      # Generated test reports
    ├── e2e-test-report.json
    └── performance-report.json
```

## 🛠️ Setup and Installation

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL database
- Chrome, Firefox, and Edge browsers installed

### Installation
```bash
# Install dependencies
npm install

# Install additional testing dependencies
npm install --save-dev cypress-axe cypress-real-events mochawesome lighthouse pa11y

# Set up test database
npm run db:generate
npm run db:migrate
```

### Environment Configuration
Create a `.env.test` file with test-specific configuration:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/fyp_planner_test"
NEXTAUTH_SECRET="test-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

## 🏃‍♂️ Running Tests

### Quick Start
```bash
# Run all end-to-end tests
npm run test:e2e

# Open Cypress Test Runner
npm run cypress:open

# Run specific test suites
npm run test:e2e:workflows
npm run test:e2e:cross-browser
npm run test:e2e:mobile
npm run test:e2e:accessibility
npm run test:e2e:performance
```

### Advanced Usage
```bash
# Run tests in specific browser
npm run cypress:run:chrome
npm run cypress:run:firefox
npm run cypress:run:edge

# Run tests with video recording
npm run test:e2e:headed

# Run comprehensive test suite with reporting
node cypress/scripts/run-e2e-tests.js
```

### Command Line Options
```bash
# Run specific browser
node cypress/scripts/run-e2e-tests.js --browser chrome

# Run specific test file
node cypress/scripts/run-e2e-tests.js --spec "workflows/complete-student-workflow.cy.ts"

# Run in headed mode
node cypress/scripts/run-e2e-tests.js --headed

# Enable test recording
node cypress/scripts/run-e2e-tests.js --record
```

## 🧪 Test Categories

### 1. Complete User Workflows

#### Student Workflow (`workflows/complete-student-workflow.cy.ts`)
- User registration and profile setup
- Project creation and management
- Task management and progress tracking
- File upload and organization
- Communication with lecturers
- Submission creation and management
- Calendar and meeting scheduling
- Research tools usage
- Analytics and progress monitoring

#### Lecturer Workflow (`workflows/complete-lecturer-workflow.cy.ts`)
- Student assignment and management
- Project review and approval
- Submission grading with rubrics
- Feedback provision and annotation
- Meeting scheduling and management
- Analytics and supervision insights
- Bulk operations and efficiency tools

### 2. Cross-Browser Compatibility (`cross-browser/browser-compatibility.cy.ts`)
- UI component rendering consistency
- JavaScript feature compatibility
- File operation handling
- Real-time communication features
- Responsive design behavior
- Form validation consistency
- CSS animation and transition support
- Local storage functionality
- Error boundary behavior

### 3. Mobile Responsiveness (`mobile/mobile-responsiveness.cy.ts`)
- Touch interaction handling
- Mobile navigation optimization
- Form input optimization
- File upload on mobile devices
- Chat interface adaptation
- Video call mobile interface
- Calendar mobile optimization
- Performance on mobile devices
- Offline functionality
- Accessibility on mobile

### 4. Accessibility Testing (`accessibility/a11y.cy.ts`)
- WCAG 2.1 AA compliance verification
- Keyboard navigation testing
- Screen reader compatibility
- ARIA label and role verification
- Color contrast validation
- Focus management testing
- High contrast mode support
- Reduced motion preferences
- Touch target size validation
- Voice control compatibility

### 5. Performance Benchmarking (`performance/performance-benchmarks.cy.ts`)
- Page load performance measurement
- API response time monitoring
- File upload performance testing
- Real-time communication performance
- Component rendering optimization
- Memory usage and leak detection
- Bundle size analysis
- Database query performance
- Performance regression testing

## 📊 Performance Thresholds

The test suite enforces the following performance budgets:

```javascript
const performanceThresholds = {
  pageLoad: 3000,              // 3 seconds
  firstContentfulPaint: 1500,  // 1.5 seconds
  largestContentfulPaint: 2500, // 2.5 seconds
  cumulativeLayoutShift: 0.1,
  firstInputDelay: 100,        // 100ms
  timeToInteractive: 3500,     // 3.5 seconds
  apiResponse: 500,            // 500ms
  fileUpload: 10000,           // 10 seconds for large files
  searchResponse: 300,         // 300ms
  renderTime: 200              // 200ms for component rendering
}
```

## 🔧 Custom Commands

### General Commands
- `cy.loginAsStudent()` - Login as test student
- `cy.loginAsLecturer()` - Login as test lecturer
- `cy.createProject(title, description)` - Create test project
- `cy.uploadFile(selector, fileName)` - Upload test file
- `cy.waitForLoading()` - Wait for loading completion

### Accessibility Commands
- `cy.checkA11y()` - Run accessibility audit
- `cy.testKeyboardNavigation()` - Test keyboard navigation
- `cy.testScreenReader()` - Test screen reader compatibility
- `cy.enableHighContrast()` - Enable high contrast mode
- `cy.enableReducedMotion()` - Enable reduced motion
- `cy.testTouchTargets()` - Validate touch target sizes

### Performance Commands
- `cy.measurePageLoad()` - Measure page load performance
- `cy.measureApiResponse(url)` - Measure API response time
- `cy.checkCoreWebVitals()` - Check Core Web Vitals
- `cy.monitorMemoryUsage()` - Monitor memory usage
- `cy.testBundleSize()` - Analyze bundle sizes

### Mobile Commands
- `cy.testResponsive()` - Test responsive design
- `cy.simulateMobileDevice(device)` - Simulate mobile device
- `cy.simulateNetworkCondition(condition)` - Simulate network conditions

## 📈 Reporting

### Test Reports
- **HTML Reports**: Generated in `cypress/reports/` directory
- **JSON Reports**: Machine-readable test results
- **Performance Reports**: Detailed performance metrics
- **Screenshots**: Failure screenshots automatically captured
- **Videos**: Test execution videos for debugging

### Report Generation
```bash
# Generate comprehensive report
npm run test:e2e

# View reports
open cypress/reports/index.html
```

### Performance Monitoring
Performance metrics are automatically tracked and stored in:
- `cypress/reports/performance-report.json`
- Console output during test execution
- Cypress dashboard (if configured)

## 🐛 Debugging

### Debug Mode
```bash
# Run tests in debug mode
npm run cypress:open

# Run specific test with debugging
npx cypress run --spec "cypress/e2e/workflows/complete-student-workflow.cy.ts" --headed --no-exit
```

### Common Issues

#### Database Connection
```bash
# Reset test database
npm run db:reset
npm run db:seed
```

#### Browser Issues
```bash
# Clear browser cache
npx cypress cache clear
npx cypress install
```

#### Performance Issues
```bash
# Run performance tests in isolation
npm run test:e2e:performance
```

## 🔄 Continuous Integration

### GitHub Actions Integration
```yaml
name: E2E Tests
on: [push, pull_request]
jobs:
  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run build
      - run: npm run test:e2e
      - uses: actions/upload-artifact@v3
        with:
          name: cypress-reports
          path: cypress/reports/
```

### Docker Integration
```dockerfile
FROM cypress/browsers:latest
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
CMD ["npm", "run", "test:e2e"]
```

## 📚 Best Practices

### Test Organization
- Group related tests in describe blocks
- Use descriptive test names
- Keep tests independent and isolated
- Use proper setup and teardown

### Data Management
- Use test-specific data prefixes
- Clean up test data after execution
- Use database transactions for isolation
- Seed consistent test data

### Performance Testing
- Set realistic performance budgets
- Test on various network conditions
- Monitor memory usage patterns
- Track performance regressions

### Accessibility Testing
- Test with keyboard only
- Verify screen reader compatibility
- Check color contrast ratios
- Validate ARIA implementations

## 🤝 Contributing

### Adding New Tests
1. Create test file in appropriate directory
2. Follow naming convention: `*.cy.ts`
3. Include proper test data setup
4. Add performance assertions
5. Update documentation

### Test Guidelines
- Write clear, descriptive test names
- Include both positive and negative test cases
- Test error conditions and edge cases
- Maintain test independence
- Follow accessibility best practices

## 📞 Support

For issues or questions regarding the testing suite:
1. Check existing test documentation
2. Review Cypress logs and screenshots
3. Consult performance reports
4. Create detailed issue reports

## 🔗 Resources

- [Cypress Documentation](https://docs.cypress.io/)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Core Web Vitals](https://web.dev/vitals/)
- [Mobile Testing Best Practices](https://web.dev/mobile/)
- [Cross-Browser Testing Guide](https://developer.mozilla.org/en-US/docs/Learn/Tools_and_testing/Cross_browser_testing)