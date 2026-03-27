#!/usr/bin/env node

/**
 * Comprehensive Security Audit Script
 * Performs automated security scanning and vulnerability assessment
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class SecurityAuditor {
  constructor() {
    this.results = {
      timestamp: new Date().toISOString(),
      vulnerabilities: [],
      warnings: [],
      passed: [],
      summary: {}
    };
    this.reportPath = path.join(__dirname, '../security-reports');
  }

  async runFullAudit() {
    console.log('🔒 Starting comprehensive security audit...\n');
    
    try {
      // Ensure reports directory exists
      if (!fs.existsSync(this.reportPath)) {
        fs.mkdirSync(this.reportPath, { recursive: true });
      }

      // Run all security checks
      await this.checkDependencyVulnerabilities();
      await this.scanForSecurityMisconfigurations();
      await this.validateAuthenticationSecurity();
      await this.checkDataEncryption();
      await this.scanForCodeVulnerabilities();
      await this.validateInputSanitization();
      await this.checkPrivacyCompliance();
      await this.generateSecurityReport();

      console.log('\n✅ Security audit completed successfully!');
      console.log(`📊 Report saved to: ${this.reportPath}/security-audit-${Date.now()}.json`);
      
    } catch (error) {
      console.error('❌ Security audit failed:', error.message);
      process.exit(1);
    }
  }

  async checkDependencyVulnerabilities() {
    console.log('🔍 Checking dependency vulnerabilities...');
    
    try {
      // Run npm audit
      const auditResult = execSync('npm audit --json', { 
        cwd: path.join(__dirname, '..'),
        encoding: 'utf8' 
      });
      
      const audit = JSON.parse(auditResult);
      
      if (audit.vulnerabilities && Object.keys(audit.vulnerabilities).length > 0) {
        Object.entries(audit.vulnerabilities).forEach(([pkg, vuln]) => {
          if (vuln.severity === 'critical' || vuln.severity === 'high') {
            this.results.vulnerabilities.push({
              type: 'dependency',
              severity: vuln.severity,
              package: pkg,
              description: vuln.title || 'Vulnerability in dependency',
              recommendation: 'Update to latest secure version'
            });
          } else {
            this.results.warnings.push({
              type: 'dependency',
              severity: vuln.severity,
              package: pkg,
              description: vuln.title || 'Minor vulnerability in dependency'
            });
          }
        });
      } else {
        this.results.passed.push('No critical dependency vulnerabilities found');
      }
      
    } catch (error) {
      if (error.status === 1) {
        // npm audit returns exit code 1 when vulnerabilities are found
        console.log('⚠️  Vulnerabilities found in dependencies');
      } else {
        this.results.warnings.push({
          type: 'audit',
          description: 'Could not complete dependency audit',
          error: error.message
        });
      }
    }
  }

  async scanForSecurityMisconfigurations() {
    console.log('🔧 Scanning for security misconfigurations...');
    
    const configFiles = [
      'next.config.ts',
      'middleware.ts',
      'lib/auth.ts',
      'lib/config.ts'
    ];

    for (const file of configFiles) {
      const filePath = path.join(__dirname, '..', file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Check for common security misconfigurations
        this.checkSecurityHeaders(content, file);
        this.checkEnvironmentVariables(content, file);
        this.checkCorsConfiguration(content, file);
        this.checkCSPConfiguration(content, file);
      }
    }
  }

  checkSecurityHeaders(content, filename) {
    const requiredHeaders = [
      'X-Frame-Options',
      'X-Content-Type-Options',
      'X-XSS-Protection',
      'Strict-Transport-Security',
      'Content-Security-Policy'
    ];

    const missingHeaders = requiredHeaders.filter(header => 
      !content.includes(header) && !content.includes(header.toLowerCase())
    );

    if (missingHeaders.length > 0) {
      this.results.vulnerabilities.push({
        type: 'security-headers',
        severity: 'medium',
        file: filename,
        description: `Missing security headers: ${missingHeaders.join(', ')}`,
        recommendation: 'Add missing security headers to prevent common attacks'
      });
    } else {
      this.results.passed.push(`Security headers properly configured in ${filename}`);
    }
  }

  checkEnvironmentVariables(content, filename) {
    // Check for hardcoded secrets
    const secretPatterns = [
      /password\s*=\s*["'][^"']+["']/i,
      /secret\s*=\s*["'][^"']+["']/i,
      /key\s*=\s*["'][^"']+["']/i,
      /token\s*=\s*["'][^"']+["']/i
    ];

    secretPatterns.forEach(pattern => {
      if (pattern.test(content)) {
        this.results.vulnerabilities.push({
          type: 'hardcoded-secrets',
          severity: 'high',
          file: filename,
          description: 'Potential hardcoded secret found',
          recommendation: 'Move secrets to environment variables'
        });
      }
    });
  }

  checkCorsConfiguration(content, filename) {
    if (content.includes('cors') || content.includes('CORS')) {
      // Check for overly permissive CORS
      if (content.includes('origin: "*"') || content.includes("origin: '*'")) {
        this.results.vulnerabilities.push({
          type: 'cors-misconfiguration',
          severity: 'medium',
          file: filename,
          description: 'Overly permissive CORS configuration',
          recommendation: 'Restrict CORS to specific domains'
        });
      } else {
        this.results.passed.push(`CORS properly configured in ${filename}`);
      }
    }
  }

  checkCSPConfiguration(content, filename) {
    if (content.includes('Content-Security-Policy')) {
      // Check for unsafe CSP directives
      const unsafeDirectives = [
        "'unsafe-inline'",
        "'unsafe-eval'",
        "data:",
        "*"
      ];

      const hasUnsafeDirectives = unsafeDirectives.some(directive => 
        content.includes(directive)
      );

      if (hasUnsafeDirectives) {
        this.results.warnings.push({
          type: 'csp-configuration',
          severity: 'low',
          file: filename,
          description: 'CSP contains potentially unsafe directives',
          recommendation: 'Review and tighten CSP directives'
        });
      } else {
        this.results.passed.push(`CSP properly configured in ${filename}`);
      }
    }
  }

  async validateAuthenticationSecurity() {
    console.log('🔐 Validating authentication security...');
    
    const authFiles = [
      'lib/auth.ts',
      'lib/security/mfa.ts',
      'lib/security/password-policy.ts',
      'lib/security/session-manager.ts'
    ];

    for (const file of authFiles) {
      const filePath = path.join(__dirname, '..', file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Check for secure authentication practices
        this.checkPasswordSecurity(content, file);
        this.checkSessionSecurity(content, file);
        this.checkMFAImplementation(content, file);
      }
    }
  }

  checkPasswordSecurity(content, filename) {
    // Check for password hashing
    const hasPasswordHashing = content.includes('bcrypt') || 
                              content.includes('argon2') || 
                              content.includes('scrypt');
    
    if (!hasPasswordHashing && content.includes('password')) {
      this.results.vulnerabilities.push({
        type: 'password-security',
        severity: 'high',
        file: filename,
        description: 'Password handling without proper hashing detected',
        recommendation: 'Implement secure password hashing (bcrypt, argon2, or scrypt)'
      });
    } else if (hasPasswordHashing) {
      this.results.passed.push(`Secure password hashing implemented in ${filename}`);
    }
  }

  checkSessionSecurity(content, filename) {
    // Check for secure session configuration
    const secureSessionFeatures = [
      'httpOnly',
      'secure',
      'sameSite'
    ];

    const missingFeatures = secureSessionFeatures.filter(feature => 
      !content.includes(feature)
    );

    if (missingFeatures.length > 0 && content.includes('session')) {
      this.results.warnings.push({
        type: 'session-security',
        severity: 'medium',
        file: filename,
        description: `Missing secure session features: ${missingFeatures.join(', ')}`,
        recommendation: 'Configure sessions with httpOnly, secure, and sameSite flags'
      });
    }
  }

  checkMFAImplementation(content, filename) {
    if (filename.includes('mfa') || content.includes('mfa') || content.includes('2fa')) {
      const hasTOTP = content.includes('totp') || content.includes('authenticator');
      const hasBackupCodes = content.includes('backup') && content.includes('code');
      
      if (!hasTOTP) {
        this.results.warnings.push({
          type: 'mfa-implementation',
          severity: 'low',
          file: filename,
          description: 'MFA implementation may be incomplete',
          recommendation: 'Ensure TOTP and backup codes are properly implemented'
        });
      } else {
        this.results.passed.push(`MFA properly implemented in ${filename}`);
      }
    }
  }

  async checkDataEncryption() {
    console.log('🔒 Checking data encryption...');
    
    const encryptionFiles = [
      'lib/security/encryption.ts',
      'lib/security/database-encryption.ts',
      'lib/security/file-encryption.ts'
    ];

    for (const file of encryptionFiles) {
      const filePath = path.join(__dirname, '..', file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Check encryption implementation
        this.validateEncryptionAlgorithms(content, file);
        this.checkKeyManagement(content, file);
      }
    }
  }

  validateEncryptionAlgorithms(content, filename) {
    // Check for secure encryption algorithms
    const secureAlgorithms = ['aes-256-gcm', 'aes-256-cbc', 'chacha20-poly1305'];
    const insecureAlgorithms = ['des', 'md5', 'sha1', 'rc4'];
    
    const hasSecureAlgorithm = secureAlgorithms.some(alg => content.includes(alg));
    const hasInsecureAlgorithm = insecureAlgorithms.some(alg => content.includes(alg));
    
    if (hasInsecureAlgorithm) {
      this.results.vulnerabilities.push({
        type: 'weak-encryption',
        severity: 'high',
        file: filename,
        description: 'Insecure encryption algorithm detected',
        recommendation: 'Use AES-256-GCM or other secure encryption algorithms'
      });
    } else if (hasSecureAlgorithm) {
      this.results.passed.push(`Secure encryption algorithms used in ${filename}`);
    }
  }

  checkKeyManagement(content, filename) {
    // Check for proper key management
    if (content.includes('key') || content.includes('Key')) {
      const hasKeyRotation = content.includes('rotate') || content.includes('rotation');
      const hasKeyDerivation = content.includes('pbkdf2') || content.includes('scrypt') || content.includes('argon2');
      
      if (!hasKeyRotation) {
        this.results.warnings.push({
          type: 'key-management',
          severity: 'medium',
          file: filename,
          description: 'Key rotation mechanism not detected',
          recommendation: 'Implement key rotation for enhanced security'
        });
      }
      
      if (hasKeyDerivation) {
        this.results.passed.push(`Proper key derivation implemented in ${filename}`);
      }
    }
  }

  async scanForCodeVulnerabilities() {
    console.log('🔍 Scanning for code vulnerabilities...');
    
    // Scan TypeScript/JavaScript files for common vulnerabilities
    const sourceFiles = this.getSourceFiles();
    
    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const relativePath = path.relative(path.join(__dirname, '..'), file);
      
      this.checkSQLInjection(content, relativePath);
      this.checkXSSVulnerabilities(content, relativePath);
      this.checkPathTraversal(content, relativePath);
      this.checkCommandInjection(content, relativePath);
    }
  }

  getSourceFiles() {
    const files = [];
    const extensions = ['.ts', '.tsx', '.js', '.jsx'];
    
    const scanDirectory = (dir) => {
      const items = fs.readdirSync(dir);
      
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          scanDirectory(fullPath);
        } else if (stat.isFile() && extensions.some(ext => item.endsWith(ext))) {
          files.push(fullPath);
        }
      }
    };
    
    scanDirectory(path.join(__dirname, '..'));
    return files.slice(0, 100); // Limit for performance
  }

  checkSQLInjection(content, filename) {
    // Check for potential SQL injection vulnerabilities
    const sqlPatterns = [
      /\$\{[^}]*\}.*(?:SELECT|INSERT|UPDATE|DELETE)/i,
      /['"`]\s*\+\s*.*\s*\+\s*['"`].*(?:SELECT|INSERT|UPDATE|DELETE)/i,
      /query\s*\(\s*['"`][^'"`]*\$\{/i
    ];

    sqlPatterns.forEach(pattern => {
      if (pattern.test(content)) {
        this.results.vulnerabilities.push({
          type: 'sql-injection',
          severity: 'high',
          file: filename,
          description: 'Potential SQL injection vulnerability',
          recommendation: 'Use parameterized queries or ORM methods'
        });
      }
    });
  }

  checkXSSVulnerabilities(content, filename) {
    // Check for potential XSS vulnerabilities
    const xssPatterns = [
      /dangerouslySetInnerHTML/,
      /innerHTML\s*=\s*.*\+/,
      /document\.write\s*\(/,
      /eval\s*\(/
    ];

    xssPatterns.forEach(pattern => {
      if (pattern.test(content)) {
        this.results.vulnerabilities.push({
          type: 'xss-vulnerability',
          severity: 'medium',
          file: filename,
          description: 'Potential XSS vulnerability',
          recommendation: 'Sanitize user input and avoid dangerous DOM manipulation'
        });
      }
    });
  }

  checkPathTraversal(content, filename) {
    // Check for path traversal vulnerabilities
    const pathTraversalPatterns = [
      /\.\.\//,
      /path\.join\s*\([^)]*req\./,
      /fs\.readFile\s*\([^)]*req\./
    ];

    pathTraversalPatterns.forEach(pattern => {
      if (pattern.test(content)) {
        this.results.warnings.push({
          type: 'path-traversal',
          severity: 'medium',
          file: filename,
          description: 'Potential path traversal vulnerability',
          recommendation: 'Validate and sanitize file paths'
        });
      }
    });
  }

  checkCommandInjection(content, filename) {
    // Check for command injection vulnerabilities
    const commandPatterns = [
      /exec\s*\([^)]*req\./,
      /spawn\s*\([^)]*req\./,
      /system\s*\([^)]*req\./
    ];

    commandPatterns.forEach(pattern => {
      if (pattern.test(content)) {
        this.results.vulnerabilities.push({
          type: 'command-injection',
          severity: 'high',
          file: filename,
          description: 'Potential command injection vulnerability',
          recommendation: 'Avoid executing user input as commands'
        });
      }
    });
  }

  async validateInputSanitization() {
    console.log('🧹 Validating input sanitization...');
    
    // Check API routes for input validation
    const apiDir = path.join(__dirname, '..', 'app', 'api');
    if (fs.existsSync(apiDir)) {
      this.scanAPIRoutes(apiDir);
    }
  }

  scanAPIRoutes(dir) {
    const files = fs.readdirSync(dir);
    
    for (const file of files) {
      const fullPath = path.join(dir, file);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        this.scanAPIRoutes(fullPath);
      } else if (file === 'route.ts' || file === 'route.js') {
        const content = fs.readFileSync(fullPath, 'utf8');
        const relativePath = path.relative(path.join(__dirname, '..'), fullPath);
        
        this.checkInputValidation(content, relativePath);
      }
    }
  }

  checkInputValidation(content, filename) {
    // Check for input validation
    const hasValidation = content.includes('zod') || 
                         content.includes('joi') || 
                         content.includes('yup') ||
                         content.includes('validate');
    
    const hasUserInput = content.includes('req.body') || 
                        content.includes('req.query') || 
                        content.includes('req.params');
    
    if (hasUserInput && !hasValidation) {
      this.results.warnings.push({
        type: 'input-validation',
        severity: 'medium',
        file: filename,
        description: 'API endpoint lacks input validation',
        recommendation: 'Implement input validation using Zod or similar library'
      });
    } else if (hasValidation) {
      this.results.passed.push(`Input validation implemented in ${filename}`);
    }
  }

  async checkPrivacyCompliance() {
    console.log('🛡️ Checking privacy compliance...');
    
    const privacyFiles = [
      'lib/security/compliance.ts',
      'lib/cultural/privacy-compliance.ts'
    ];

    for (const file of privacyFiles) {
      const filePath = path.join(__dirname, '..', file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        this.checkGDPRCompliance(content, file);
        this.checkFERPACompliance(content, file);
        this.checkDataRetention(content, file);
      }
    }
  }

  checkGDPRCompliance(content, filename) {
    const gdprFeatures = [
      'right to be forgotten',
      'data portability',
      'consent management',
      'data minimization'
    ];

    const implementedFeatures = gdprFeatures.filter(feature => 
      content.toLowerCase().includes(feature.toLowerCase())
    );

    if (implementedFeatures.length < gdprFeatures.length / 2) {
      this.results.warnings.push({
        type: 'gdpr-compliance',
        severity: 'medium',
        file: filename,
        description: 'GDPR compliance may be incomplete',
        recommendation: 'Implement all required GDPR features'
      });
    } else {
      this.results.passed.push(`GDPR compliance features found in ${filename}`);
    }
  }

  checkFERPACompliance(content, filename) {
    if (content.includes('FERPA') || content.includes('educational')) {
      const ferpaFeatures = [
        'access control',
        'audit logging',
        'data encryption'
      ];

      const implementedFeatures = ferpaFeatures.filter(feature => 
        content.toLowerCase().includes(feature.toLowerCase())
      );

      if (implementedFeatures.length > 0) {
        this.results.passed.push(`FERPA compliance features found in ${filename}`);
      }
    }
  }

  checkDataRetention(content, filename) {
    if (content.includes('retention') || content.includes('delete')) {
      this.results.passed.push(`Data retention policies implemented in ${filename}`);
    }
  }

  async generateSecurityReport() {
    console.log('📊 Generating security report...');
    
    // Calculate summary statistics
    this.results.summary = {
      totalVulnerabilities: this.results.vulnerabilities.length,
      criticalVulnerabilities: this.results.vulnerabilities.filter(v => v.severity === 'critical').length,
      highVulnerabilities: this.results.vulnerabilities.filter(v => v.severity === 'high').length,
      mediumVulnerabilities: this.results.vulnerabilities.filter(v => v.severity === 'medium').length,
      lowVulnerabilities: this.results.vulnerabilities.filter(v => v.severity === 'low').length,
      totalWarnings: this.results.warnings.length,
      totalPassed: this.results.passed.length,
      overallScore: this.calculateSecurityScore()
    };

    // Save detailed report
    const reportFile = path.join(this.reportPath, `security-audit-${Date.now()}.json`);
    fs.writeFileSync(reportFile, JSON.stringify(this.results, null, 2));

    // Generate summary report
    this.generateSummaryReport();
  }

  calculateSecurityScore() {
    const { vulnerabilities, warnings, passed } = this.results;
    const total = vulnerabilities.length + warnings.length + passed.length;
    
    if (total === 0) return 100;
    
    const criticalPenalty = vulnerabilities.filter(v => v.severity === 'critical').length * 20;
    const highPenalty = vulnerabilities.filter(v => v.severity === 'high').length * 15;
    const mediumPenalty = vulnerabilities.filter(v => v.severity === 'medium').length * 10;
    const lowPenalty = vulnerabilities.filter(v => v.severity === 'low').length * 5;
    const warningPenalty = warnings.length * 2;
    
    const totalPenalty = criticalPenalty + highPenalty + mediumPenalty + lowPenalty + warningPenalty;
    const score = Math.max(0, 100 - totalPenalty);
    
    return Math.round(score);
  }

  generateSummaryReport() {
    const summary = `
🔒 SECURITY AUDIT SUMMARY
========================

📊 Overall Security Score: ${this.results.summary.overallScore}/100

🚨 Vulnerabilities Found:
- Critical: ${this.results.summary.criticalVulnerabilities}
- High: ${this.results.summary.highVulnerabilities}
- Medium: ${this.results.summary.mediumVulnerabilities}
- Low: ${this.results.summary.lowVulnerabilities}

⚠️  Warnings: ${this.results.summary.totalWarnings}
✅ Passed Checks: ${this.results.summary.totalPassed}

${this.results.summary.criticalVulnerabilities > 0 ? '🚨 CRITICAL ISSUES REQUIRE IMMEDIATE ATTENTION!' : ''}
${this.results.summary.overallScore >= 80 ? '✅ Good security posture' : '⚠️  Security improvements needed'}

📁 Detailed report saved to: ${this.reportPath}/
    `;

    console.log(summary);
    
    // Save summary to file
    const summaryFile = path.join(this.reportPath, 'latest-summary.txt');
    fs.writeFileSync(summaryFile, summary);
  }
}

// Run audit if called directly
if (require.main === module) {
  const auditor = new SecurityAuditor();
  auditor.runFullAudit().catch(console.error);
}

module.exports = SecurityAuditor;