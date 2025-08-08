/**
 * Test Logger Utility
 * Enhanced logging for test execution and debugging
 */

const fs = require('fs');
const path = require('path');

class TestLogger {
  constructor() {
    this.logDir = path.join(__dirname, '../logs');
    this.ensureLogDir();
    
    this.currentSuite = null;
    this.testResults = [];
    this.startTime = Date.now();
  }

  ensureLogDir() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  formatTimestamp() {
    return new Date().toISOString();
  }

  log(level, message, data = null) {
    const timestamp = this.formatTimestamp();
    const logEntry = {
      timestamp,
      level,
      message,
      suite: this.currentSuite,
      data
    };

    // Console output with colors
    const colors = {
      INFO: '\x1b[36m',    // Cyan
      WARN: '\x1b[33m',    // Yellow
      ERROR: '\x1b[31m',   // Red
      SUCCESS: '\x1b[32m', // Green
      DEBUG: '\x1b[37m',   // White
      RESET: '\x1b[0m'
    };

    const color = colors[level] || colors.DEBUG;
    console.log(`${color}[${timestamp}] ${level}: ${message}${colors.RESET}`);
    
    if (data) {
      console.log(`${color}${JSON.stringify(data, null, 2)}${colors.RESET}`);
    }

    // File logging
    this.writeToFile(logEntry);
  }

  info(message, data) {
    this.log('INFO', message, data);
  }

  warn(message, data) {
    this.log('WARN', message, data);
  }

  error(message, data) {
    this.log('ERROR', message, data);
  }

  success(message, data) {
    this.log('SUCCESS', message, data);
  }

  debug(message, data) {
    if (process.env.DEBUG_TESTS === 'true') {
      this.log('DEBUG', message, data);
    }
  }

  setSuite(suiteName) {
    this.currentSuite = suiteName;
    this.info(`Starting test suite: ${suiteName}`);
  }

  recordTestResult(testName, status, duration, error = null) {
    const result = {
      testName,
      status,
      duration,
      timestamp: this.formatTimestamp(),
      suite: this.currentSuite,
      error: error ? error.message : null
    };

    this.testResults.push(result);
    
    if (status === 'passed') {
      this.success(`✅ ${testName} (${duration}ms)`);
    } else if (status === 'failed') {
      this.error(`❌ ${testName} (${duration}ms)`, { error: error?.message });
    } else {
      this.warn(`⏭️  ${testName} (${status})`);
    }
  }

  writeToFile(logEntry) {
    const filename = `test-${new Date().toISOString().split('T')[0]}.log`;
    const filepath = path.join(this.logDir, filename);
    const logLine = `${logEntry.timestamp} [${logEntry.level}] ${logEntry.suite || 'GLOBAL'}: ${logEntry.message}\n`;
    
    if (logEntry.data) {
      logLine += `${JSON.stringify(logEntry.data, null, 2)}\n`;
    }

    fs.appendFileSync(filepath, logLine);
  }

  generateReport() {
    const duration = Date.now() - this.startTime;
    const passed = this.testResults.filter(r => r.status === 'passed').length;
    const failed = this.testResults.filter(r => r.status === 'failed').length;
    const skipped = this.testResults.filter(r => r.status === 'skipped').length;
    
    const report = {
      summary: {
        total: this.testResults.length,
        passed,
        failed,
        skipped,
        duration: `${(duration / 1000).toFixed(2)}s`,
        timestamp: this.formatTimestamp()
      },
      results: this.testResults,
      suites: [...new Set(this.testResults.map(r => r.suite))],
      failures: this.testResults.filter(r => r.status === 'failed')
    };

    // Write detailed report
    const reportPath = path.join(this.logDir, `test-report-${Date.now()}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    // Console summary
    this.info('📊 TEST EXECUTION SUMMARY');
    this.info(`Total Tests: ${report.summary.total}`);
    this.success(`Passed: ${passed}`);
    if (failed > 0) this.error(`Failed: ${failed}`);
    if (skipped > 0) this.warn(`Skipped: ${skipped}`);
    this.info(`Duration: ${report.summary.duration}`);
    this.info(`Report saved: ${reportPath}`);

    return report;
  }

  measureOperation(name, operation) {
    const start = Date.now();
    this.debug(`Starting operation: ${name}`);
    
    return Promise.resolve(operation()).then(
      result => {
        const duration = Date.now() - start;
        this.debug(`Completed operation: ${name} (${duration}ms)`);
        return { result, duration };
      },
      error => {
        const duration = Date.now() - start;
        this.error(`Failed operation: ${name} (${duration}ms)`, { error: error.message });
        throw error;
      }
    );
  }
}

module.exports = { TestLogger };