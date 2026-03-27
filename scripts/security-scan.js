#!/usr/bin/env node

/**
 * Security scanning script for FYP Planner
 * Runs various security checks and generates a report
 */

const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

class SecurityScanner {
  constructor() {
    this.results = {
      timestamp: new Date().toISOString(),
      vulnerabilities: [],
      warnings: [],
      passed: [],
      summary: {}
    }
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString()
    console.log(`[${timestamp}] [${type.toUpperCase()}] ${message}`)
  }

  addResult(test, status, message, severity = 'medium') {
    const result = {
      test,
      status,
      message,
      severity,
      timestamp: new Date().toISOString()
    }

    if (status === 'FAIL') {
      this.results.vulnerabilities.push(result)
    } else if (status === 'WARN') {
      this.results.warnings.push(result)
    } else {
      this.results.passed.push(result)
    }
  }

  // Check for hardcoded secrets
  scanForSecrets() {
    this.log('Scanning for hardcoded secrets...')
    
    const secretPatterns = [
      { name: 'API Keys', pattern: /api[_-]?key\s*[:=]\s*['"][^'"]{20,}['"]/ },
      { name: 'Database URLs', pattern: /database[_-]?url\s*[:=]\s*['"][^'"]+['"]/ },
      { name: 'JWT Secrets', pattern: /jwt[_-]?secret\s*[:=]\s*['"][^'"]{10,}['"]/ },
      { name: 'Private Keys', pattern: /-----BEGIN\s+(RSA\s+)?PRIVATE\s+KEY-----/ },
      { name: 'AWS Keys', pattern: /AKIA[0-9A-Z]{16}/ },
      { name: 'Generic Secrets', pattern: /secret\s*[:=]\s*['"][^'"]{10,}['"]/ }
    ]

    const filesToScan = this.getSourceFiles()
    let secretsFound = false

    filesToScan.forEach(file => {
      try {
        const content = fs.readFileSync(file, 'utf8')
        
        secretPatterns.forEach(({ name, pattern }) => {
          const matches = content.match(pattern)
          if (matches) {
            secretsFound = true
            this.addResult(
              'Hardcoded Secrets',
              'FAIL',
              `${name} found in ${file}: ${matches[0].substring(0, 50)}...`,
              'high'
            )
          }
        })
      } catch (error) {
        this.log(`Error scanning ${file}: ${error.message}`, 'warn')
      }
    })

    if (!secretsFound) {
      this.addResult('Hardcoded Secrets', 'PASS', 'No hardcoded secrets found')
    }
  }

  // Check dependencies for known vulnerabilities
  scanDependencies() {
    this.log('Scanning dependencies for vulnerabilities...')
    
    try {
      const auditResult = execSync('npm audit --json', { 
        cwd: path.join(__dirname, '..'),
        encoding: 'utf8'
      })
      
      const audit = JSON.parse(auditResult)
      
      if (audit.vulnerabilities && Object.keys(audit.vulnerabilities).length > 0) {
        Object.entries(audit.vulnerabilities).forEach(([pkg, vuln]) => {
          const severity = vuln.severity || 'medium'
          this.addResult(
            'Dependency Vulnerabilities',
            'FAIL',
            `${pkg}: ${vuln.title} (${severity})`,
            severity
          )
        })
      } else {
        this.addResult('Dependency Vulnerabilities', 'PASS', 'No known vulnerabilities in dependencies')
      }
    } catch (error) {
      this.addResult(
        'Dependency Vulnerabilities',
        'WARN',
        `Could not run npm audit: ${error.message}`
      )
    }
  }

  // Check for insecure configurations
  checkConfigurations() {
    this.log('Checking security configurations...')
    
    // Check Next.js config
    const nextConfigPath = path.join(__dirname, '..', 'next.config.ts')
    if (fs.existsSync(nextConfigPath)) {
      const config = fs.readFileSync(nextConfigPath, 'utf8')
      
      // Check for security headers
      if (!config.includes('X-Frame-Options')) {
        this.addResult(
          'Security Headers',
          'WARN',
          'X-Frame-Options header not configured'
        )
      }
      
      if (!config.includes('Content-Security-Policy')) {
        this.addResult(
          'Security Headers',
          'WARN',
          'Content-Security-Policy header not configured'
        )
      }
      
      if (!config.includes('Strict-Transport-Security')) {
        this.addResult(
          'Security Headers',
          'WARN',
          'HSTS header not configured'
        )
      }
    }

    // Check environment files
    const envFiles = ['.env', '.env.local', '.env.production']
    envFiles.forEach(envFile => {
      const envPath = path.join(__dirname, '..', envFile)
      if (fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf8')
        
        // Check for weak secrets
        if (envContent.includes('password=123') || envContent.includes('secret=test')) {
          this.addResult(
            'Weak Credentials',
            'FAIL',
            `Weak credentials found in ${envFile}`,
            'high'
          )
        }
        
        // Check for production secrets in development files
        if (envFile.includes('local') && envContent.includes('PROD')) {
          this.addResult(
            'Configuration Security',
            'WARN',
            `Production configuration in ${envFile}`
          )
        }
      }
    })
  }

  // Check for insecure code patterns
  scanCodePatterns() {
    this.log('Scanning for insecure code patterns...')
    
    const insecurePatterns = [
      {
        name: 'SQL Injection Risk',
        pattern: /query\s*\(\s*['"`][^'"`]*\$\{[^}]+\}[^'"`]*['"`]/,
        severity: 'high'
      },
      {
        name: 'XSS Risk',
        pattern: /dangerouslySetInnerHTML|innerHTML\s*=|document\.write/,
        severity: 'medium'
      },
      {
        name: 'Eval Usage',
        pattern: /\beval\s*\(|new\s+Function\s*\(/,
        severity: 'high'
      },
      {
        name: 'Weak Random',
        pattern: /Math\.random\(\)/,
        severity: 'low'
      },
      {
        name: 'Console Logs',
        pattern: /console\.(log|debug|info)/,
        severity: 'low'
      }
    ]

    const sourceFiles = this.getSourceFiles()
    
    sourceFiles.forEach(file => {
      try {
        const content = fs.readFileSync(file, 'utf8')
        
        insecurePatterns.forEach(({ name, pattern, severity }) => {
          const matches = content.match(new RegExp(pattern, 'g'))
          if (matches) {
            matches.forEach(match => {
              this.addResult(
                'Insecure Code Patterns',
                severity === 'high' ? 'FAIL' : 'WARN',
                `${name} in ${file}: ${match.substring(0, 50)}...`,
                severity
              )
            })
          }
        })
      } catch (error) {
        this.log(`Error scanning ${file}: ${error.message}`, 'warn')
      }
    })
  }

  // Check file permissions
  checkFilePermissions() {
    this.log('Checking file permissions...')
    
    const sensitiveFiles = [
      '.env',
      '.env.local',
      '.env.production',
      'package.json',
      'next.config.ts'
    ]

    sensitiveFiles.forEach(file => {
      const filePath = path.join(__dirname, '..', file)
      if (fs.existsSync(filePath)) {
        try {
          const stats = fs.statSync(filePath)
          const mode = stats.mode & parseInt('777', 8)
          
          // Check if file is world-readable
          if (mode & parseInt('004', 8)) {
            this.addResult(
              'File Permissions',
              'WARN',
              `${file} is world-readable (${mode.toString(8)})`
            )
          }
          
          // Check if file is world-writable
          if (mode & parseInt('002', 8)) {
            this.addResult(
              'File Permissions',
              'FAIL',
              `${file} is world-writable (${mode.toString(8)})`,
              'high'
            )
          }
        } catch (error) {
          this.log(`Error checking permissions for ${file}: ${error.message}`, 'warn')
        }
      }
    })
  }

  // Get list of source files to scan
  getSourceFiles() {
    const extensions = ['.ts', '.tsx', '.js', '.jsx']
    const directories = ['app', 'components', 'lib', 'hooks', 'pages']
    const files = []

    directories.forEach(dir => {
      const dirPath = path.join(__dirname, '..', dir)
      if (fs.existsSync(dirPath)) {
        this.scanDirectory(dirPath, extensions, files)
      }
    })

    return files
  }

  scanDirectory(dirPath, extensions, files) {
    try {
      const items = fs.readdirSync(dirPath)
      
      items.forEach(item => {
        const itemPath = path.join(dirPath, item)
        const stats = fs.statSync(itemPath)
        
        if (stats.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          this.scanDirectory(itemPath, extensions, files)
        } else if (stats.isFile() && extensions.some(ext => item.endsWith(ext))) {
          files.push(itemPath)
        }
      })
    } catch (error) {
      this.log(`Error scanning directory ${dirPath}: ${error.message}`, 'warn')
    }
  }

  // Generate summary
  generateSummary() {
    this.results.summary = {
      total: this.results.vulnerabilities.length + this.results.warnings.length + this.results.passed.length,
      vulnerabilities: this.results.vulnerabilities.length,
      warnings: this.results.warnings.length,
      passed: this.results.passed.length,
      highSeverity: this.results.vulnerabilities.filter(v => v.severity === 'high').length,
      mediumSeverity: this.results.vulnerabilities.filter(v => v.severity === 'medium').length,
      lowSeverity: this.results.vulnerabilities.filter(v => v.severity === 'low').length
    }
  }

  // Save results to file
  saveResults() {
    const reportPath = path.join(__dirname, '..', 'security-report.json')
    fs.writeFileSync(reportPath, JSON.stringify(this.results, null, 2))
    this.log(`Security report saved to ${reportPath}`)
  }

  // Print summary
  printSummary() {
    console.log('\n' + '='.repeat(60))
    console.log('SECURITY SCAN SUMMARY')
    console.log('='.repeat(60))
    console.log(`Total Tests: ${this.results.summary.total}`)
    console.log(`Vulnerabilities: ${this.results.summary.vulnerabilities}`)
    console.log(`  - High: ${this.results.summary.highSeverity}`)
    console.log(`  - Medium: ${this.results.summary.mediumSeverity}`)
    console.log(`  - Low: ${this.results.summary.lowSeverity}`)
    console.log(`Warnings: ${this.results.summary.warnings}`)
    console.log(`Passed: ${this.results.summary.passed}`)
    console.log('='.repeat(60))

    if (this.results.vulnerabilities.length > 0) {
      console.log('\nVULNERABILITIES:')
      this.results.vulnerabilities.forEach(vuln => {
        console.log(`  [${vuln.severity.toUpperCase()}] ${vuln.test}: ${vuln.message}`)
      })
    }

    if (this.results.warnings.length > 0) {
      console.log('\nWARNINGS:')
      this.results.warnings.forEach(warn => {
        console.log(`  [WARN] ${warn.test}: ${warn.message}`)
      })
    }
  }

  // Run all security scans
  async run() {
    this.log('Starting security scan...')
    
    try {
      this.scanForSecrets()
      this.scanDependencies()
      this.checkConfigurations()
      this.scanCodePatterns()
      this.checkFilePermissions()
      
      this.generateSummary()
      this.saveResults()
      this.printSummary()
      
      this.log('Security scan completed')
      
      // Exit with error code if high severity vulnerabilities found
      if (this.results.summary.highSeverity > 0) {
        process.exit(1)
      }
      
    } catch (error) {
      this.log(`Security scan failed: ${error.message}`, 'error')
      process.exit(1)
    }
  }
}

// Run the scanner if called directly
if (require.main === module) {
  const scanner = new SecurityScanner()
  scanner.run()
}

module.exports = SecurityScanner