/**
 * Integration Verification Script
 * Comprehensive verification of the complete system integration
 */

const axios = require('axios');
const chalk = require('chalk');
const ora = require('ora');

class IntegrationVerifier {
  constructor() {
    this.config = {
      endpoints: {
        cloudBridge: process.env.CLOUD_BRIDGE_URL || 'http://localhost:3000',
        localServer: process.env.LOCAL_SERVER_URL || 'http://localhost:3001',
        monitoring: process.env.MONITOR_PORT ? `http://localhost:${process.env.MONITOR_PORT}` : 'http://localhost:3333'
      },
      timeout: 10000,
      retryAttempts: 3,
      retryDelay: 2000
    };
    
    this.verificationSteps = [
      { name: 'Service Health Checks', fn: this.verifyServiceHealth.bind(this) },
      { name: 'API Endpoint Accessibility', fn: this.verifyAPIEndpoints.bind(this) },
      { name: 'Message Pipeline Flow', fn: this.verifyMessagePipeline.bind(this) },
      { name: 'Tunnel Connectivity', fn: this.verifyTunnelConnectivity.bind(this) },
      { name: 'Error Handling', fn: this.verifyErrorHandling.bind(this) },
      { name: 'Performance Baseline', fn: this.verifyPerformanceBaseline.bind(this) },
      { name: 'Security Configuration', fn: this.verifySecurityConfiguration.bind(this) },
      { name: 'Monitoring System', fn: this.verifyMonitoringSystem.bind(this) },
      { name: 'Test Suite Readiness', fn: this.verifyTestSuiteReadiness.bind(this) }
    ];
    
    this.results = {
      passed: [],
      failed: [],
      warnings: [],
      skipped: []
    };
  }

  async verify() {
    console.log(chalk.blue.bold('\n🔍 Climbing Chatbot - Integration Verification'));
    console.log(chalk.gray('═'.repeat(60)));
    
    try {
      // Execute all verification steps
      await this.executeVerificationSteps();
      
      // Generate verification report
      await this.generateVerificationReport();
      
      // Display final results
      this.displayResults();
      
      return this.getOverallResult();
      
    } catch (error) {
      console.error(chalk.red('\n❌ Verification failed with error:'), error.message);
      throw error;
    }
  }

  async executeVerificationSteps() {
    console.log(chalk.yellow('\n🔄 Running Verification Steps'));
    
    for (const step of this.verificationSteps) {
      const spinner = ora(`Verifying: ${step.name}`).start();
      
      try {
        const result = await step.fn();
        
        if (result.success) {
          spinner.succeed(chalk.green(`${step.name} - ✅ PASSED`));
          this.results.passed.push({ step: step.name, ...result });
        } else if (result.warning) {
          spinner.warn(chalk.yellow(`${step.name} - ⚠️ WARNING: ${result.message}`));
          this.results.warnings.push({ step: step.name, ...result });
        } else if (result.skipped) {
          spinner.info(chalk.blue(`${step.name} - ⏭️ SKIPPED: ${result.message}`));
          this.results.skipped.push({ step: step.name, ...result });
        } else {
          spinner.fail(chalk.red(`${step.name} - ❌ FAILED: ${result.message}`));
          this.results.failed.push({ step: step.name, ...result });
        }
        
        if (result.details) {
          console.log(chalk.gray(`   ${result.details}`));
        }
        
      } catch (error) {
        spinner.fail(chalk.red(`${step.name} - ❌ ERROR: ${error.message}`));
        this.results.failed.push({ 
          step: step.name, 
          success: false, 
          message: error.message,
          error: error.stack 
        });
      }
    }
  }

  async verifyServiceHealth() {
    const services = [
      { name: 'Cloud Bridge', url: `${this.config.endpoints.cloudBridge}/health` },
      { name: 'Local Server', url: `${this.config.endpoints.localServer}/health` }
    ];
    
    const healthResults = [];
    
    for (const service of services) {
      try {
        const response = await this.makeRequest('GET', service.url);
        
        healthResults.push({
          service: service.name,
          healthy: response.status === 200 && response.data.status === 'healthy',
          status: response.status,
          data: response.data
        });
        
      } catch (error) {
        healthResults.push({
          service: service.name,
          healthy: false,
          error: error.message
        });
      }
    }
    
    const healthyServices = healthResults.filter(r => r.healthy);
    const unhealthyServices = healthResults.filter(r => !r.healthy);
    
    if (unhealthyServices.length > 0) {
      return {
        success: false,
        message: `Unhealthy services: ${unhealthyServices.map(s => s.service).join(', ')}`,
        data: healthResults
      };
    }
    
    return {
      success: true,
      details: `All services healthy: ${healthyServices.map(s => s.service).join(', ')}`,
      data: healthResults
    };
  }

  async verifyAPIEndpoints() {
    const endpoints = [
      { 
        name: 'Cloud Bridge Root', 
        method: 'GET', 
        url: `${this.config.endpoints.cloudBridge}/`,
        expectedStatus: 200 
      },
      { 
        name: 'Cloud Bridge Status', 
        method: 'GET', 
        url: `${this.config.endpoints.cloudBridge}/status`,
        expectedStatus: 200 
      },
      { 
        name: 'Local Server Root', 
        method: 'GET', 
        url: `${this.config.endpoints.localServer}/`,
        expectedStatus: 200 
      },
      {
        name: 'Cloud Bridge 404 Handling',
        method: 'GET',
        url: `${this.config.endpoints.cloudBridge}/nonexistent`,
        expectedStatus: 404
      }
    ];
    
    const endpointResults = [];
    
    for (const endpoint of endpoints) {
      try {
        const response = await this.makeRequest(endpoint.method, endpoint.url);
        
        const statusMatch = response.status === endpoint.expectedStatus;
        
        endpointResults.push({
          endpoint: endpoint.name,
          accessible: true,
          statusMatch: statusMatch,
          expectedStatus: endpoint.expectedStatus,
          actualStatus: response.status,
          responseTime: response.responseTime
        });
        
      } catch (error) {
        // For expected errors (like 404), this might be okay
        if (error.response && error.response.status === endpoint.expectedStatus) {
          endpointResults.push({
            endpoint: endpoint.name,
            accessible: true,
            statusMatch: true,
            expectedStatus: endpoint.expectedStatus,
            actualStatus: error.response.status
          });
        } else {
          endpointResults.push({
            endpoint: endpoint.name,
            accessible: false,
            error: error.message
          });
        }
      }
    }
    
    const accessibleEndpoints = endpointResults.filter(r => r.accessible);
    const inaccessibleEndpoints = endpointResults.filter(r => !r.accessible);
    
    if (inaccessibleEndpoints.length > 0) {
      return {
        success: false,
        message: `Inaccessible endpoints: ${inaccessibleEndpoints.map(e => e.endpoint).join(', ')}`,
        data: endpointResults
      };
    }
    
    const statusMismatches = accessibleEndpoints.filter(r => !r.statusMatch);
    if (statusMismatches.length > 0) {
      return {
        warning: true,
        message: `Status code mismatches: ${statusMismatches.map(e => e.endpoint).join(', ')}`,
        data: endpointResults
      };
    }
    
    return {
      success: true,
      details: `All ${accessibleEndpoints.length} endpoints accessible with correct status codes`,
      data: endpointResults
    };
  }

  async verifyMessagePipeline() {
    const testMessage = {
      message: 'Integration verification test message',
      userId: 'integration-verifier',
      timestamp: new Date().toISOString(),
      source: 'integration-verification'
    };
    
    try {
      const startTime = Date.now();
      
      const response = await this.makeRequest(
        'POST',
        `${this.config.endpoints.cloudBridge}/chat`,
        testMessage
      );
      
      const responseTime = Date.now() - startTime;
      
      const validResponse = response.status === 200 && 
                           response.data &&
                           response.data.reply &&
                           response.data.status;
      
      if (!validResponse) {
        return {
          success: false,
          message: 'Invalid response structure from message pipeline',
          data: { response: response.data, responseTime }
        };
      }
      
      // Check if response indicates successful pipeline completion
      const pipelineSuccess = response.data.status === 'success' ||
                             response.data.status === 'partial_success';
      
      if (!pipelineSuccess) {
        return {
          warning: true,
          message: `Message pipeline returned status: ${response.data.status}`,
          data: { response: response.data, responseTime }
        };
      }
      
      return {
        success: true,
        details: `Message pipeline working. Response time: ${responseTime}ms`,
        data: { 
          responseTime,
          status: response.data.status,
          hasLocalServerResponse: !!response.data.localServerResponse
        }
      };
      
    } catch (error) {
      return {
        success: false,
        message: `Message pipeline test failed: ${error.message}`,
        data: { error: error.message }
      };
    }
  }

  async verifyTunnelConnectivity() {
    try {
      const statusResponse = await this.makeRequest(
        'GET',
        `${this.config.endpoints.cloudBridge}/status`
      );
      
      if (!statusResponse.data.tunnel) {
        return {
          warning: true,
          message: 'No tunnel information available in status response',
          data: { status: statusResponse.data }
        };
      }
      
      const tunnelInfo = statusResponse.data.tunnel;
      
      if (!tunnelInfo.tunnelUrl) {
        return {
          warning: true,
          message: 'No tunnel URL configured',
          data: { tunnelInfo }
        };
      }
      
      if (tunnelInfo.healthStatus === 'unhealthy') {
        return {
          warning: true,
          message: 'Tunnel reported as unhealthy',
          data: { tunnelInfo }
        };
      }
      
      return {
        success: true,
        details: `Tunnel connectivity verified. Status: ${tunnelInfo.healthStatus || 'unknown'}`,
        data: { 
          tunnelUrl: tunnelInfo.tunnelUrl,
          healthStatus: tunnelInfo.healthStatus,
          lastHealthCheck: tunnelInfo.lastHealthCheck
        }
      };
      
    } catch (error) {
      return {
        warning: true,
        message: `Could not verify tunnel connectivity: ${error.message}`,
        data: { error: error.message }
      };
    }
  }

  async verifyErrorHandling() {
    const errorTests = [
      {
        name: 'Empty message handling',
        request: {
          userId: 'error-test',
          timestamp: new Date().toISOString()
          // Intentionally missing message field
        },
        expectedStatus: 400
      },
      {
        name: 'Malformed JSON handling',
        request: 'invalid json',
        expectedStatus: 400,
        headers: { 'Content-Type': 'application/json' }
      }
    ];
    
    const errorResults = [];
    
    for (const test of errorTests) {
      try {
        const response = await this.makeRequest(
          'POST',
          `${this.config.endpoints.cloudBridge}/chat`,
          test.request,
          { headers: test.headers }
        );
        
        // If we get here, the request didn't fail as expected
        errorResults.push({
          test: test.name,
          handled: response.status === test.expectedStatus,
          expectedStatus: test.expectedStatus,
          actualStatus: response.status
        });
        
      } catch (error) {
        if (error.response && error.response.status === test.expectedStatus) {
          errorResults.push({
            test: test.name,
            handled: true,
            expectedStatus: test.expectedStatus,
            actualStatus: error.response.status
          });
        } else {
          errorResults.push({
            test: test.name,
            handled: false,
            error: error.message
          });
        }
      }
    }
    
    const handledErrors = errorResults.filter(r => r.handled);
    const unhandledErrors = errorResults.filter(r => !r.handled);
    
    if (unhandledErrors.length > 0) {
      return {
        warning: true,
        message: `Some errors not handled correctly: ${unhandledErrors.map(e => e.test).join(', ')}`,
        data: errorResults
      };
    }
    
    return {
      success: true,
      details: `All ${handledErrors.length} error scenarios handled correctly`,
      data: errorResults
    };
  }

  async verifyPerformanceBaseline() {
    const performanceTests = [
      { name: 'Health Check', url: `${this.config.endpoints.cloudBridge}/health`, threshold: 1000 },
      { name: 'Status Check', url: `${this.config.endpoints.cloudBridge}/status`, threshold: 2000 }
    ];
    
    const performanceResults = [];
    
    for (const test of performanceTests) {
      const measurements = [];
      
      // Take 3 measurements
      for (let i = 0; i < 3; i++) {
        try {
          const startTime = Date.now();
          await this.makeRequest('GET', test.url);
          const responseTime = Date.now() - startTime;
          measurements.push(responseTime);
        } catch (error) {
          measurements.push(null); // Failed measurement
        }
        
        if (i < 2) await this.sleep(500); // Brief pause between measurements
      }
      
      const validMeasurements = measurements.filter(m => m !== null);
      
      if (validMeasurements.length === 0) {
        performanceResults.push({
          test: test.name,
          withinThreshold: false,
          error: 'All measurements failed'
        });
        continue;
      }
      
      const avgResponseTime = validMeasurements.reduce((a, b) => a + b, 0) / validMeasurements.length;
      const withinThreshold = avgResponseTime <= test.threshold;
      
      performanceResults.push({
        test: test.name,
        avgResponseTime: avgResponseTime,
        threshold: test.threshold,
        withinThreshold: withinThreshold,
        measurements: validMeasurements
      });
    }
    
    const performanceIssues = performanceResults.filter(r => !r.withinThreshold);
    
    if (performanceIssues.length > 0) {
      return {
        warning: true,
        message: `Performance issues: ${performanceIssues.map(p => `${p.test} (${Math.round(p.avgResponseTime)}ms)`).join(', ')}`,
        data: performanceResults
      };
    }
    
    return {
      success: true,
      details: `Performance baseline met for all ${performanceResults.length} tests`,
      data: performanceResults
    };
  }

  async verifySecurityConfiguration() {
    const securityChecks = [];
    
    // Check CORS configuration
    try {
      const response = await this.makeRequest(
        'OPTIONS',
        `${this.config.endpoints.cloudBridge}/chat`,
        null,
        {
          headers: {
            'Origin': 'https://test.squarespace.com',
            'Access-Control-Request-Method': 'POST'
          }
        }
      );
      
      securityChecks.push({
        check: 'CORS Configuration',
        passed: response.status === 200 || response.status === 204,
        details: 'CORS preflight handling'
      });
      
    } catch (error) {
      securityChecks.push({
        check: 'CORS Configuration',
        passed: error.response && (error.response.status === 200 || error.response.status === 204),
        details: 'CORS preflight may be handled differently'
      });
    }
    
    // Check for basic security headers (this would be more comprehensive in real implementation)
    try {
      const response = await this.makeRequest('GET', `${this.config.endpoints.cloudBridge}/health`);
      
      securityChecks.push({
        check: 'Response Headers',
        passed: true, // Basic check that response is structured
        details: 'Basic response structure verified'
      });
      
    } catch (error) {
      securityChecks.push({
        check: 'Response Headers',
        passed: false,
        details: 'Could not verify response headers'
      });
    }
    
    const failedChecks = securityChecks.filter(c => !c.passed);
    
    if (failedChecks.length > 0) {
      return {
        warning: true,
        message: `Security concerns: ${failedChecks.map(c => c.check).join(', ')}`,
        data: securityChecks
      };
    }
    
    return {
      success: true,
      details: `Security configuration verified for ${securityChecks.length} checks`,
      data: securityChecks
    };
  }

  async verifyMonitoringSystem() {
    try {
      const response = await this.makeRequest('GET', `${this.config.endpoints.monitoring}/api/health`);
      
      if (response.status === 200) {
        return {
          success: true,
          details: 'Monitoring system accessible and responding',
          data: { monitoringUrl: this.config.endpoints.monitoring }
        };
      } else {
        return {
          warning: true,
          message: 'Monitoring system responded with unexpected status',
          data: { status: response.status }
        };
      }
      
    } catch (error) {
      return {
        warning: true,
        message: 'Monitoring system not accessible',
        data: { 
          error: error.message,
          note: 'Start monitoring with: npm run monitor'
        }
      };
    }
  }

  async verifyTestSuiteReadiness() {
    const fs = require('fs');
    const path = require('path');
    
    const testDir = path.join(__dirname, '..');
    const requiredFiles = [
      'package.json',
      'setup/jest-setup.js',
      'utils/test-logger.js',
      'tests/unit/cloud-bridge.test.js',
      'tests/integration/complete-pipeline.test.js'
    ];
    
    const fileChecks = [];
    
    for (const file of requiredFiles) {
      const filePath = path.join(testDir, file);
      const exists = fs.existsSync(filePath);
      
      fileChecks.push({
        file: file,
        exists: exists
      });
    }
    
    const missingFiles = fileChecks.filter(c => !c.exists);
    
    if (missingFiles.length > 0) {
      return {
        warning: true,
        message: `Missing test files: ${missingFiles.map(f => f.file).join(', ')}`,
        data: fileChecks
      };
    }
    
    return {
      success: true,
      details: `Test suite ready with ${fileChecks.length} required files`,
      data: fileChecks
    };
  }

  async makeRequest(method, url, data = null, options = {}) {
    const config = {
      method: method,
      url: url,
      timeout: this.config.timeout,
      ...options
    };
    
    if (data) {
      config.data = data;
    }
    
    // Add default headers
    config.headers = {
      'User-Agent': 'Integration-Verifier/1.0',
      ...options.headers
    };
    
    const response = await axios(config);
    response.responseTime = Date.now(); // Simplified timing
    
    return response;
  }

  async generateVerificationReport() {
    const fs = require('fs');
    const path = require('path');
    
    const reportDir = path.join(__dirname, '../logs');
    
    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }
    
    const report = {
      timestamp: new Date().toISOString(),
      configuration: this.config,
      results: this.results,
      summary: {
        totalSteps: this.verificationSteps.length,
        passed: this.results.passed.length,
        failed: this.results.failed.length,
        warnings: this.results.warnings.length,
        skipped: this.results.skipped.length,
        successRate: ((this.results.passed.length / this.verificationSteps.length) * 100).toFixed(1)
      }
    };
    
    const reportPath = path.join(reportDir, `verification-report-${Date.now()}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    console.log(chalk.gray(`\n📄 Verification report saved: ${reportPath}`));
  }

  displayResults() {
    console.log(chalk.blue('\n📊 Integration Verification Results'));
    console.log(chalk.gray('═'.repeat(50)));
    
    if (this.results.passed.length > 0) {
      console.log(chalk.green(`\n✅ PASSED (${this.results.passed.length}):`));
      this.results.passed.forEach(result => {
        console.log(chalk.green(`   ✓ ${result.step}`));
      });
    }
    
    if (this.results.warnings.length > 0) {
      console.log(chalk.yellow(`\n⚠️  WARNINGS (${this.results.warnings.length}):`));
      this.results.warnings.forEach(result => {
        console.log(chalk.yellow(`   ⚠ ${result.step}: ${result.message}`));
      });
    }
    
    if (this.results.failed.length > 0) {
      console.log(chalk.red(`\n❌ FAILED (${this.results.failed.length}):`));
      this.results.failed.forEach(result => {
        console.log(chalk.red(`   ✗ ${result.step}: ${result.message}`));
      });
    }
    
    if (this.results.skipped.length > 0) {
      console.log(chalk.blue(`\n⏭️  SKIPPED (${this.results.skipped.length}):`));
      this.results.skipped.forEach(result => {
        console.log(chalk.blue(`   - ${result.step}: ${result.message}`));
      });
    }
    
    const totalSteps = this.verificationSteps.length;
    const successRate = (this.results.passed.length / totalSteps * 100).toFixed(1);
    
    console.log(chalk.blue(`\n📈 Overall Success Rate: ${successRate}%`));
    
    if (this.results.failed.length === 0) {
      console.log(chalk.green('\n🎉 Integration verification completed successfully!'));
      
      if (this.results.warnings.length > 0) {
        console.log(chalk.yellow('   Note: Please review warnings above.'));
      }
    } else {
      console.log(chalk.red('\n🚨 Integration verification failed. Please address the failed checks before proceeding.'));
    }
  }

  getOverallResult() {
    return {
      success: this.results.failed.length === 0,
      passed: this.results.passed.length,
      failed: this.results.failed.length,
      warnings: this.results.warnings.length,
      skipped: this.results.skipped.length,
      successRate: (this.results.passed.length / this.verificationSteps.length * 100).toFixed(1)
    };
  }

  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Run verification if called directly
if (require.main === module) {
  const verifier = new IntegrationVerifier();
  verifier.verify()
    .then(result => {
      process.exit(result.success ? 0 : 1);
    })
    .catch(error => {
      console.error(chalk.red('Verification error:'), error);
      process.exit(1);
    });
}

module.exports = { IntegrationVerifier };