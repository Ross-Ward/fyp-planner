#!/usr/bin/env node

/**
 * Comprehensive Security Testing Runner
 * Orchestrates all security testing tools and generates consolidated reports
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

class SecurityTestRunner {
  constructor() {
    this.results = {
      timestamp: new Date().toISOString(),
      tests: {},
      summary: {},
      recommendations: []
    };
    this.reportPath = path.join(__dirname, '../security-reports');
  }

  async runAllSecurityTests() {
    console.log('🔒 Starting comprehensive security testing suite...\n');
    
    try {
      // Ensure reports directory exists
      if (!fs.existsSync(this.reportPath)) {
        fs.mkdirSync(this.reportPath, { recursive: true });
      }

      // Run all security tests
      await this.runSecurityAudit();
      await this.runPenetrationTests();
      await this.runPrivacyComplianceAudit();
      await this.runCypressSecurityTests();
      await this.runDependencySecurityScan();
      await this.runCodeSecurityAnalysis();
      
      // Generate consolidated report
      await this.generateConsolidatedReport();
      
      console.log('\n✅ All security tests completed!');
      console.log(`📊 Consolidated report: ${this.reportPath}/consolidated-security-report-${Date.now()}.json`);
      
      // Exit with appropriate code
      const hasVulnerabilities = this.results.summary.totalVulnerabilities > 0;
      process.exit(hasVulnerabilities ? 1 : 0);
      
    } catch (error) {
      console.error('❌ Security testing failed:', error.message);
      process.exit(1);
    }
  }

  async runSecurityAudit() {
    console.log('🔍 Running security audit...');
    
    try {
      const SecurityAuditor = require('./security-audit');
      const auditor = new SecurityAuditor();
      await auditor.runFullAudit();
      
      // Read the latest audit results
      const auditFiles = fs.readdirSync(this.reportPath)
        .filter(file => file.startsWith('security-audit-'))
        .sort()
        .reverse();
      
      if (auditFiles.length > 0) {
        const latestAudit = JSON.parse(
          fs.readFileSync(path.join(this.reportPath, auditFiles[0]), 'utf8')
        );
        
        this.results.tests.securityAudit = {
          status: 'completed',
          score: latestAudit.summary.overallScore,
          vulnerabilities: latestAudit.vulnerabilities,
          warnings: latestAudit.warnings,
          passed: latestAudit.passed
        };
      }
      
      console.log('✅ Security audit completed');
    } catch (error) {
      console.error('❌ Security audit failed:', error.message);
      this.results.tests.securityAudit = {
        status: 'failed',
        error: error.message
      };
    }
  }

  async runPenetrationTests() {
    console.log('🎯 Running penetration tests...');
    
    try {
      // Start the application if not running
      const isAppRunning = await this.checkApplicationStatus();
      let appProcess = null;
      
      if (!isAppRunning) {
        console.log('Starting application for penetration testing...');
        appProcess = spawn('npm', ['run', 'dev'], {
          cwd: path.join(__dirname, '..'),
          stdio: 'pipe'
        });
        
        // Wait for app to start
        await this.waitForApplication();
      }
      
      const PenetrationTester = require('./penetration-testing');
      const tester = new PenetrationTester();
      await tester.runPenetrationTests();
      
      // Read the latest penetration test results
      const penTestPath = path.join(this.reportPath, 'penetration');
      if (fs.existsSync(penTestPath)) {
        const penTestFiles = fs.readdirSync(penTestPath)
          .filter(file => file.startsWith('penetration-test-'))
          .sort()
          .reverse();
        
        if (penTestFiles.length > 0) {
          const latestPenTest = JSON.parse(
            fs.readFileSync(path.join(penTestPath, penTestFiles[0]), 'utf8')
          );
          
          this.results.tests.penetrationTesting = {
            status: 'completed',
            score: latestPenTest.summary.securityScore,
            vulnerabilities: latestPenTest.vulnerabilities,
            tests: latestPenTest.tests
          };
        }
      }
      
      // Clean up app process
      if (appProcess) {
        appProcess.kill();
      }
      
      console.log('✅ Penetration tests completed');
    } catch (error) {
      console.error('❌ Penetration tests failed:', error.message);
      this.results.tests.penetrationTesting = {
        status: 'failed',
        error: error.message
      };
    }
  }

  async runPrivacyComplianceAudit() {
    console.log('🛡️ Running privacy compliance audit...');
    
    try {
      const PrivacyAuditor = require('./privacy-compliance-audit');
      const auditor = new PrivacyAuditor();
      await auditor.runPrivacyAudit();
      
      // Read the latest privacy audit results
      const privacyPath = path.join(this.reportPath, 'privacy');
      if (fs.existsSync(privacyPath)) {
        const privacyFiles = fs.readdirSync(privacyPath)
          .filter(file => file.startsWith('privacy-audit-'))
          .sort()
          .reverse();
        
        if (privacyFiles.length > 0) {
          const latestPrivacyAudit = JSON.parse(
            fs.readFileSync(path.join(privacyPath, privacyFiles[0]), 'utf8')
          );
          
          this.results.tests.privacyCompliance = {
            status: 'completed',
            score: latestPrivacyAudit.summary.overallScore,
            gdprScore: latestPrivacyAudit.summary.gdprScore,
            ferpaScore: latestPrivacyAudit.summary.ferpaScore,
            recommendations: latestPrivacyAudit.summary.recommendations
          };
        }
      }
      
      console.log('✅ Privacy compliance audit completed');
    } catch (error) {
      console.error('❌ Privacy compliance audit failed:', error.message);
      this.results.tests.privacyCompliance = {
        status: 'failed',
        error: error.message
      };
    }
  }

  async runCypressSecurityTests() {
    console.log('🧪 Running Cypress security tests...');
    
    try {
      // Start the application if not running
      const isAppRunning = await this.checkApplicationStatus();
      let appProcess = null;
      
      if (!isAppRunning) {
        console.log('Starting application for Cypress tests...');
        appProcess = spawn('npm', ['run', 'dev'], {
          cwd: path.join(__dirname, '..'),
          stdio: 'pipe'
        });
        
        await this.waitForApplication();
      }
      
      // Run Cypress security tests
      const cypressResult = execSync(
        'npx cypress run --spec "cypress/e2e/security/**/*.cy.ts" --reporter json',
        {
          cwd: path.join(__dirname, '..'),
          encoding: 'utf8',
          timeout: 300000 // 5 minutes
        }
      );
      
      const cypressResults = JSON.parse(cypressResult);
      
      this.results.tests.cypressSecurity = {
        status: 'completed',
        totalTests: cypressResults.totalTests,
        passes: cypressResults.totalPassed,
        failures: cypressResults.totalFailed,
        pending: cypressResults.totalPending,
        duration: cypressResults.totalDuration
      };
      
      // Clean up app process
      if (appProcess) {
        appProcess.kill();
      }
      
      console.log('✅ Cypress security tests completed');
    } catch (error) {
      console.error('❌ Cypress security tests failed:', error.message);
      this.results.tests.cypressSecurity = {
        status: 'failed',
        error: error.message
      };
    }
  }

  async runDependencySecurityScan() {
    console.log('📦 Running dependency security scan...');
    
    try {
      // Run npm audit
      const auditResult = execSync('npm audit --json', {
        cwd: path.join(__dirname, '..'),
        encoding: 'utf8'
      });
      
      const audit = JSON.parse(auditResult);
      
      this.results.tests.dependencySecurity = {
        status: 'completed',
        vulnerabilities: audit.metadata?.vulnerabilities || {},
        totalVulnerabilities: Object.values(audit.metadata?.vulnerabilities || {})
          .reduce((sum, count) => sum + count, 0)
      };
      
      console.log('✅ Dependency security scan completed');
    } catch (error) {
      // npm audit returns exit code 1 when vulnerabilities are found
      if (error.status === 1 && error.stdout) {
        try {
          const audit = JSON.parse(error.stdout);
          this.results.tests.dependencySecurity = {
            status: 'completed',
            vulnerabilities: audit.metadata?.vulnerabilities || {},
            totalVulnerabilities: Object.values(audit.metadata?.vulnerabilities || {})
              .reduce((sum, count) => sum + count, 0)
          };
          console.log('✅ Dependency security scan completed (vulnerabilities found)');
        } catch (parseError) {
          throw error;
        }
      } else {
        console.error('❌ Dependency security scan failed:', error.message);
        this.results.tests.dependencySecurity = {
          status: 'failed',
          error: error.message
        };
      }
    }
  }

  async runCodeSecurityAnalysis() {
    console.log('🔍 Running code security analysis...');
    
    try {
      // Run ESLint security rules
      const eslintResult = execSync(
        'npx eslint . --ext .ts,.tsx,.js,.jsx --format json --config .eslintrc-security.json || true',
        {
          cwd: path.join(__dirname, '..'),
          encoding: 'utf8'
        }
      );
      
      let eslintResults = [];
      try {
        eslintResults = JSON.parse(eslintResult);
      } catch (e) {
        // ESLint might not return valid JSON if no config found
        eslintResults = [];
      }
      
      const securityIssues = eslintResults.reduce((total, file) => 
        total + file.messages.filter(msg => 
          msg.ruleId && msg.ruleId.includes('security')
        ).length, 0
      );
      
      this.results.tests.codeSecurityAnalysis = {
        status: 'completed',
        securityIssues,
        totalFiles: eslintResults.length,
        details: eslintResults.filter(file => 
          file.messages.some(msg => msg.ruleId && msg.ruleId.includes('security'))
        )
      };
      
      console.log('✅ Code security analysis completed');
    } catch (error) {
      console.error('❌ Code security analysis failed:', error.message);
      this.results.tests.codeSecurityAnalysis = {
        status: 'failed',
        error: error.message
      };
    }
  }

  async checkApplicationStatus() {
    try {
      const response = await fetch('http://localhost:3000/api/health');
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  async waitForApplication(timeout = 30000) {
    const start = Date.now();
    
    while (Date.now() - start < timeout) {
      try {
        const response = await fetch('http://localhost:3000/api/health');
        if (response.ok) {
          return true;
        }
      } catch (error) {
        // App not ready yet
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    throw new Error('Application failed to start within timeout');
  }

  async generateConsolidatedReport() {
    console.log('📊 Generating consolidated security report...');
    
    // Calculate summary statistics
    const summary = {
      totalTests: 0,
      passedTests: 0,
      failedTests: 0,
      totalVulnerabilities: 0,
      criticalVulnerabilities: 0,
      highVulnerabilities: 0,
      mediumVulnerabilities: 0,
      lowVulnerabilities: 0,
      overallSecurityScore: 0,
      complianceScore: 0
    };

    // Aggregate results from all tests
    Object.values(this.results.tests).forEach(test => {
      if (test.status === 'completed') {
        summary.passedTests++;
        
        if (test.vulnerabilities) {
          if (Array.isArray(test.vulnerabilities)) {
            summary.totalVulnerabilities += test.vulnerabilities.length;
            test.vulnerabilities.forEach(vuln => {
              switch (vuln.severity) {
                case 'critical':
                  summary.criticalVulnerabilities++;
                  break;
                case 'high':
                  summary.highVulnerabilities++;
                  break;
                case 'medium':
                  summary.mediumVulnerabilities++;
                  break;
                case 'low':
                  summary.lowVulnerabilities++;
                  break;
              }
            });
          } else if (typeof test.vulnerabilities === 'object') {
            // Handle npm audit format
            Object.entries(test.vulnerabilities).forEach(([severity, count]) => {
              summary.totalVulnerabilities += count;
              summary[`${severity}Vulnerabilities`] += count;
            });
          }
        }
        
        if (test.totalVulnerabilities) {
          summary.totalVulnerabilities += test.totalVulnerabilities;
        }
      } else {
        summary.failedTests++;
      }
      
      summary.totalTests++;
    });

    // Calculate overall security score
    const scores = [];
    if (this.results.tests.securityAudit?.score) {
      scores.push(this.results.tests.securityAudit.score);
    }
    if (this.results.tests.penetrationTesting?.score) {
      scores.push(this.results.tests.penetrationTesting.score);
    }
    if (this.results.tests.privacyCompliance?.score) {
      scores.push(this.results.tests.privacyCompliance.score);
      summary.complianceScore = this.results.tests.privacyCompliance.score;
    }
    
    if (scores.length > 0) {
      summary.overallSecurityScore = Math.round(
        scores.reduce((a, b) => a + b, 0) / scores.length
      );
    }

    // Generate recommendations
    this.generateSecurityRecommendations(summary);

    this.results.summary = summary;

    // Save consolidated report
    const reportFile = path.join(this.reportPath, `consolidated-security-report-${Date.now()}.json`);
    fs.writeFileSync(reportFile, JSON.stringify(this.results, null, 2));

    // Generate executive summary
    this.generateExecutiveSummary();
  }

  generateSecurityRecommendations(summary) {
    const recommendations = [];

    if (summary.criticalVulnerabilities > 0) {
      recommendations.push({
        priority: 'CRITICAL',
        category: 'Vulnerabilities',
        description: `${summary.criticalVulnerabilities} critical vulnerabilities require immediate attention`,
        action: 'Fix critical vulnerabilities before deployment'
      });
    }

    if (summary.highVulnerabilities > 0) {
      recommendations.push({
        priority: 'HIGH',
        category: 'Vulnerabilities',
        description: `${summary.highVulnerabilities} high-severity vulnerabilities found`,
        action: 'Address high-severity vulnerabilities within 24 hours'
      });
    }

    if (summary.overallSecurityScore < 70) {
      recommendations.push({
        priority: 'HIGH',
        category: 'Security Posture',
        description: `Overall security score is ${summary.overallSecurityScore}/100`,
        action: 'Improve security controls and practices'
      });
    }

    if (summary.complianceScore < 80) {
      recommendations.push({
        priority: 'MEDIUM',
        category: 'Compliance',
        description: `Privacy compliance score is ${summary.complianceScore}/100`,
        action: 'Address privacy compliance gaps'
      });
    }

    if (summary.failedTests > 0) {
      recommendations.push({
        priority: 'MEDIUM',
        category: 'Testing',
        description: `${summary.failedTests} security tests failed`,
        action: 'Fix failing security tests'
      });
    }

    // Add specific recommendations from individual tests
    if (this.results.tests.privacyCompliance?.recommendations) {
      this.results.tests.privacyCompliance.recommendations.forEach(rec => {
        recommendations.push({
          priority: 'MEDIUM',
          category: 'Privacy Compliance',
          description: rec,
          action: 'Implement privacy compliance requirement'
        });
      });
    }

    this.results.recommendations = recommendations;
  }

  generateExecutiveSummary() {
    const { summary } = this.results;
    
    const executiveSummary = `
🔒 SECURITY TESTING EXECUTIVE SUMMARY
=====================================

📊 Overall Security Score: ${summary.overallSecurityScore}/100
📋 Privacy Compliance Score: ${summary.complianceScore}/100

🧪 Test Results:
- Total Tests: ${summary.totalTests}
- Passed: ${summary.passedTests}
- Failed: ${summary.failedTests}

🚨 Vulnerabilities Found:
- Critical: ${summary.criticalVulnerabilities}
- High: ${summary.highVulnerabilities}
- Medium: ${summary.mediumVulnerabilities}
- Low: ${summary.lowVulnerabilities}
- Total: ${summary.totalVulnerabilities}

${summary.criticalVulnerabilities > 0 ? '🚨 CRITICAL ISSUES REQUIRE IMMEDIATE ATTENTION!' : ''}
${summary.overallSecurityScore >= 80 ? '✅ Good security posture' : '⚠️  Security improvements needed'}
${summary.complianceScore >= 80 ? '✅ Good compliance posture' : '⚠️  Compliance improvements needed'}

🔧 Top Recommendations:
${this.results.recommendations.slice(0, 5).map(rec => 
  `- [${rec.priority}] ${rec.description}`
).join('\n')}

📁 Detailed reports available in: ${this.reportPath}/

⚡ Next Steps:
1. Address critical and high-severity vulnerabilities immediately
2. Review and implement security recommendations
3. Re-run security tests after fixes
4. Establish regular security testing schedule
    `;

    console.log(executiveSummary);
    
    // Save executive summary
    const summaryFile = path.join(this.reportPath, 'executive-summary.txt');
    fs.writeFileSync(summaryFile, executiveSummary);
  }
}

// Create ESLint security configuration
const eslintSecurityConfig = {
  "extends": [
    "plugin:security/recommended"
  ],
  "plugins": ["security"],
  "rules": {
    "security/detect-object-injection": "error",
    "security/detect-non-literal-regexp": "error",
    "security/detect-unsafe-regex": "error",
    "security/detect-buffer-noassert": "error",
    "security/detect-child-process": "error",
    "security/detect-disable-mustache-escape": "error",
    "security/detect-eval-with-expression": "error",
    "security/detect-no-csrf-before-method-override": "error",
    "security/detect-non-literal-fs-filename": "error",
    "security/detect-non-literal-require": "error",
    "security/detect-possible-timing-attacks": "error",
    "security/detect-pseudoRandomBytes": "error"
  }
};

// Save ESLint security config
const eslintConfigPath = path.join(__dirname, '..', '.eslintrc-security.json');
if (!fs.existsSync(eslintConfigPath)) {
  fs.writeFileSync(eslintConfigPath, JSON.stringify(eslintSecurityConfig, null, 2));
}

// Run security tests if called directly
if (require.main === module) {
  const runner = new SecurityTestRunner();
  runner.runAllSecurityTests().catch(console.error);
}

module.exports = SecurityTestRunner;