/**
 * Health Check Utility for Cloud Bridge
 * Provides health monitoring and diagnostics
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Configuration
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const TIMEOUT = 5000;

class HealthChecker {
  constructor(baseUrl = BASE_URL) {
    this.baseUrl = baseUrl;
    this.results = {};
  }

  // Check if service is responding
  async checkServiceHealth() {
    try {
      const response = await axios.get(`${this.baseUrl}/health`, {
        timeout: TIMEOUT,
        validateStatus: (status) => status === 200
      });

      return {
        status: 'healthy',
        response: response.data,
        responseTime: response.headers['response-time'] || 'unknown',
        statusCode: response.status
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        code: error.code,
        statusCode: error.response?.status
      };
    }
  }

  // Check tunnel connectivity
  async checkTunnelHealth() {
    try {
      const response = await axios.get(`${this.baseUrl}/status`, {
        timeout: TIMEOUT
      });

      const tunnelStatus = response.data.tunnel;
      
      return {
        status: tunnelStatus?.healthStatus === 'healthy' ? 'healthy' : 'unhealthy',
        tunnelUrl: tunnelStatus?.tunnelUrl,
        lastHealthCheck: tunnelStatus?.lastHealthCheck,
        details: tunnelStatus
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        code: error.code
      };
    }
  }

  // Check chat endpoint functionality
  async checkChatEndpoint() {
    const testMessage = {
      message: "Health check test message",
      userId: "health-check",
      timestamp: new Date().toISOString()
    };

    try {
      const response = await axios.post(`${this.baseUrl}/chat`, testMessage, {
        timeout: 30000, // Longer timeout for chat
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'HealthCheck/1.0'
        },
        validateStatus: (status) => status >= 200 && status < 300
      });

      return {
        status: 'healthy',
        response: response.data,
        statusCode: response.status,
        processingTime: response.data.processingTimeMs || 'unknown'
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        code: error.code,
        statusCode: error.response?.status,
        responseData: error.response?.data
      };
    }
  }

  // Check local tunnel file (development)
  async checkTunnelFile() {
    try {
      const tunnelFile = path.join(__dirname, '../local-server/logs/tunnel-url.txt');
      
      if (!fs.existsSync(tunnelFile)) {
        return {
          status: 'missing',
          file: tunnelFile,
          exists: false
        };
      }

      const content = fs.readFileSync(tunnelFile, 'utf8').trim();
      
      if (!content) {
        return {
          status: 'empty',
          file: tunnelFile,
          exists: true
        };
      }

      if (!content.startsWith('https://')) {
        return {
          status: 'invalid',
          file: tunnelFile,
          content: content,
          exists: true
        };
      }

      return {
        status: 'valid',
        file: tunnelFile,
        url: content,
        exists: true
      };
    } catch (error) {
      return {
        status: 'error',
        error: error.message
      };
    }
  }

  // Run comprehensive health check
  async runComprehensiveCheck() {
    console.log('🏥 Comprehensive Health Check');
    console.log('═'.repeat(40));
    
    const startTime = Date.now();
    
    // Service health
    console.log('📊 Checking service health...');
    this.results.service = await this.checkServiceHealth();
    const serviceStatus = this.results.service.status === 'healthy' ? '✅' : '❌';
    console.log(`   ${serviceStatus} Service: ${this.results.service.status}`);

    // Tunnel connectivity
    console.log('🔗 Checking tunnel connectivity...');
    this.results.tunnel = await this.checkTunnelHealth();
    const tunnelStatus = this.results.tunnel.status === 'healthy' ? '✅' : '❌';
    console.log(`   ${tunnelStatus} Tunnel: ${this.results.tunnel.status}`);

    // Chat endpoint
    console.log('💬 Checking chat endpoint...');
    this.results.chat = await this.checkChatEndpoint();
    const chatStatus = this.results.chat.status === 'healthy' ? '✅' : '❌';
    console.log(`   ${chatStatus} Chat: ${this.results.chat.status}`);

    // Tunnel file (development)
    console.log('📁 Checking tunnel file...');
    this.results.tunnelFile = await this.checkTunnelFile();
    const fileStatus = this.results.tunnelFile.status === 'valid' ? '✅' : '🟡';
    console.log(`   ${fileStatus} File: ${this.results.tunnelFile.status}`);

    const endTime = Date.now();
    const totalTime = endTime - startTime;

    // Summary
    console.log('');
    console.log('📋 HEALTH CHECK SUMMARY');
    console.log('─'.repeat(40));
    console.log(`⏱️  Total check time: ${totalTime}ms`);
    console.log(`🌐 Service URL: ${this.baseUrl}`);
    console.log(`⏰ Timestamp: ${new Date().toISOString()}`);
    console.log('');

    // Detailed results
    const overallHealthy = (
      this.results.service.status === 'healthy' &&
      this.results.tunnel.status === 'healthy' &&
      this.results.chat.status === 'healthy'
    );

    if (overallHealthy) {
      console.log('🎉 Overall Status: HEALTHY');
      console.log('✅ All systems operational');
    } else {
      console.log('⚠️  Overall Status: DEGRADED');
      console.log('❌ Some systems need attention');
    }

    console.log('');

    // Detailed breakdown
    console.log('📊 DETAILED RESULTS');
    console.log('─'.repeat(40));
    
    Object.entries(this.results).forEach(([key, result]) => {
      console.log(`\n${key.toUpperCase()}:`);
      console.log(`  Status: ${result.status}`);
      
      if (result.error) {
        console.log(`  Error: ${result.error}`);
      }
      
      if (result.tunnelUrl) {
        console.log(`  Tunnel URL: ${result.tunnelUrl}`);
      }
      
      if (result.processingTime) {
        console.log(`  Processing Time: ${result.processingTime}ms`);
      }
      
      if (result.responseTime) {
        console.log(`  Response Time: ${result.responseTime}`);
      }
    });

    return {
      overall: overallHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      checkTime: totalTime,
      results: this.results
    };
  }

  // Monitor health continuously
  async startMonitoring(interval = 60000) {
    console.log('🔄 Starting health monitoring...');
    console.log(`⏱️  Check interval: ${interval / 1000} seconds`);
    console.log('Press Ctrl+C to stop monitoring');
    console.log('');

    const runCheck = async () => {
      try {
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] Running health check...`);
        
        const results = await this.runComprehensiveCheck();
        
        if (results.overall === 'healthy') {
          console.log('✅ System healthy - all checks passed');
        } else {
          console.log('⚠️  System degraded - check details above');
        }
        
        console.log('═'.repeat(60));
        console.log('');
      } catch (error) {
        console.error('💥 Health check failed:', error.message);
      }
    };

    // Initial check
    await runCheck();

    // Set up interval
    const intervalId = setInterval(runCheck, interval);

    // Handle shutdown
    process.on('SIGINT', () => {
      console.log('\n🛑 Stopping health monitoring...');
      clearInterval(intervalId);
      process.exit(0);
    });
  }

  // Generate health report
  async generateReport() {
    const results = await this.runComprehensiveCheck();
    
    const report = {
      timestamp: results.timestamp,
      overall_status: results.overall,
      check_duration_ms: results.checkTime,
      service_url: this.baseUrl,
      components: {
        service: {
          status: results.results.service.status,
          response_code: results.results.service.statusCode,
          error: results.results.service.error || null
        },
        tunnel: {
          status: results.results.tunnel.status,
          url: results.results.tunnel.tunnelUrl || null,
          last_check: results.results.tunnel.lastHealthCheck || null
        },
        chat_endpoint: {
          status: results.results.chat.status,
          processing_time_ms: results.results.chat.processingTime || null,
          error: results.results.chat.error || null
        },
        tunnel_file: {
          status: results.results.tunnelFile.status,
          exists: results.results.tunnelFile.exists || false,
          url: results.results.tunnelFile.url || null
        }
      }
    };

    return report;
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  const checker = new HealthChecker();

  try {
    switch (command) {
      case 'service':
        console.log('🏥 Checking service health...');
        const serviceResult = await checker.checkServiceHealth();
        console.log(JSON.stringify(serviceResult, null, 2));
        process.exit(serviceResult.status === 'healthy' ? 0 : 1);
        break;

      case 'tunnel':
        console.log('🔗 Checking tunnel health...');
        const tunnelResult = await checker.checkTunnelHealth();
        console.log(JSON.stringify(tunnelResult, null, 2));
        process.exit(tunnelResult.status === 'healthy' ? 0 : 1);
        break;

      case 'chat':
        console.log('💬 Checking chat endpoint...');
        const chatResult = await checker.checkChatEndpoint();
        console.log(JSON.stringify(chatResult, null, 2));
        process.exit(chatResult.status === 'healthy' ? 0 : 1);
        break;

      case 'monitor':
        const interval = parseInt(args[1]) || 60000;
        await checker.startMonitoring(interval);
        break;

      case 'report':
        console.log('📊 Generating health report...');
        const report = await checker.generateReport();
        console.log(JSON.stringify(report, null, 2));
        process.exit(report.overall_status === 'healthy' ? 0 : 1);
        break;

      case 'help':
      case '--help':
      case '-h':
        console.log('Cloud Bridge Health Check Utility');
        console.log('');
        console.log('Usage:');
        console.log('  node health-check.js [command] [options]');
        console.log('');
        console.log('Commands:');
        console.log('  (none)           Run comprehensive health check');
        console.log('  service          Check service health only');
        console.log('  tunnel           Check tunnel connectivity only');
        console.log('  chat             Check chat endpoint only');
        console.log('  monitor [ms]     Start continuous monitoring');
        console.log('  report           Generate JSON health report');
        console.log('  help             Show this help message');
        console.log('');
        console.log('Environment Variables:');
        console.log('  BASE_URL         Service URL (default: http://localhost:3000)');
        console.log('');
        console.log('Examples:');
        console.log('  node health-check.js');
        console.log('  node health-check.js monitor 30000');
        console.log('  BASE_URL=https://myapp.railway.app node health-check.js');
        break;

      default:
        // Run comprehensive check by default
        const results = await checker.runComprehensiveCheck();
        process.exit(results.overall === 'healthy' ? 0 : 1);
    }
  } catch (error) {
    console.error('💥 Health check failed:', error.message);
    process.exit(1);
  }
}

// Export for use as module
module.exports = HealthChecker;

// Run CLI if called directly
if (require.main === module) {
  main();
}