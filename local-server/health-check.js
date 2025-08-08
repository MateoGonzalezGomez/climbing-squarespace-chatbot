#!/usr/bin/env node

/**
 * Health Check Utility - Standalone health monitoring for tunnel and local server
 * Can be used independently or integrated with other monitoring systems
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

class HealthChecker {
  constructor(options = {}) {
    this.config = {
      localPort: options.localPort || 3001,
      timeout: options.timeout || 5000,
      retries: options.retries || 3,
      retryDelay: options.retryDelay || 1000,
      logDir: options.logDir || './logs',
      verbose: options.verbose || false,
      ...options
    };
    
    // Ensure logs directory exists
    if (!fs.existsSync(this.config.logDir)) {
      fs.mkdirSync(this.config.logDir, { recursive: true });
    }
    
    this.tunnelUrl = this.loadTunnelUrl();
  }
  
  loadTunnelUrl() {
    try {
      const urlFile = path.join(this.config.logDir, 'tunnel-url.txt');
      if (fs.existsSync(urlFile)) {
        return fs.readFileSync(urlFile, 'utf8').trim();
      }
    } catch (error) {
      // Ignore error, will detect tunnel URL later
    }
    return null;
  }
  
  log(message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      message,
      data,
      service: 'health-checker'
    };
    
    if (this.config.verbose) {
      console.log(`[${timestamp}] ${message}`);
      if (data) {
        console.log(JSON.stringify(data, null, 2));
      }
    }
    
    // File logging
    const logFile = path.join(this.config.logDir, 'health-check.log');
    const logLine = JSON.stringify(logEntry) + '\n';
    fs.appendFileSync(logFile, logLine);
  }
  
  async checkLocalServer() {
    const healthUrl = `http://localhost:${this.config.localPort}/health`;
    
    try {
      const result = await this.performHttpCheck(healthUrl, 'Local Server');
      return {
        status: 'healthy',
        url: healthUrl,
        ...result
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        url: healthUrl,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
  
  async checkTunnel() {
    if (!this.tunnelUrl) {
      // Try to detect tunnel URL from ngrok API
      this.tunnelUrl = await this.detectTunnelUrl();
    }
    
    if (!this.tunnelUrl) {
      return {
        status: 'unavailable',
        error: 'No tunnel URL available',
        timestamp: new Date().toISOString()
      };
    }
    
    const healthUrl = `${this.tunnelUrl}/health`;
    
    try {
      const result = await this.performHttpCheck(healthUrl, 'Tunnel');
      return {
        status: 'healthy',
        url: this.tunnelUrl,
        healthUrl,
        ...result
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        url: this.tunnelUrl,
        healthUrl,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
  
  async detectTunnelUrl() {
    try {
      const tunnelInfo = await this.getNgrokApi();
      if (tunnelInfo && tunnelInfo.public_url) {
        this.tunnelUrl = tunnelInfo.public_url;
        
        // Save detected URL
        const urlFile = path.join(this.config.logDir, 'tunnel-url.txt');
        fs.writeFileSync(urlFile, this.tunnelUrl);
        
        return this.tunnelUrl;
      }
    } catch (error) {
      this.log('Failed to detect tunnel URL', { error: error.message });
    }
    return null;
  }
  
  async getNgrokApi() {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'localhost',
        port: 4040,
        path: '/api/tunnels',
        method: 'GET',
        timeout: this.config.timeout
      };
      
      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const response = JSON.parse(data);
            const tunnel = response.tunnels?.find(t => 
              t.config?.addr === `localhost:${this.config.localPort}`
            );
            resolve(tunnel);
          } catch (error) {
            reject(error);
          }
        });
      });
      
      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });
      
      req.end();
    });
  }
  
  async performHttpCheck(url, serviceName) {
    const isHttps = url.startsWith('https');
    const httpModule = isHttps ? https : http;
    
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      const options = {
        timeout: this.config.timeout,
        headers: {
          'User-Agent': 'HealthChecker/1.0',
          'ngrok-skip-browser-warning': 'true'
        }
      };
      
      const req = httpModule.get(url, options, (res) => {
        const duration = Date.now() - startTime;
        let data = '';
        
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode === 200) {
            try {
              const healthData = JSON.parse(data);
              const result = {
                statusCode: res.statusCode,
                duration: `${duration}ms`,
                timestamp: new Date().toISOString(),
                serverData: healthData
              };
              
              this.log(`${serviceName} health check passed`, result);
              resolve(result);
            } catch (error) {
              const result = {
                statusCode: res.statusCode,
                duration: `${duration}ms`,
                timestamp: new Date().toISOString(),
                warning: 'Failed to parse health response as JSON'
              };
              
              this.log(`${serviceName} responded but data parsing failed`, result);
              resolve(result);
            }
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`));
          }
        });
      });
      
      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error(`Request timeout (${this.config.timeout}ms)`));
      });
    });
  }
  
  async performHealthCheck() {
    const results = {
      timestamp: new Date().toISOString(),
      checks: {}
    };
    
    // Check local server
    this.log('Checking local server health...');
    results.checks.localServer = await this.checkLocalServer();
    
    // Check tunnel
    this.log('Checking tunnel health...');
    results.checks.tunnel = await this.checkTunnel();
    
    // Overall status
    const localHealthy = results.checks.localServer.status === 'healthy';
    const tunnelHealthy = results.checks.tunnel.status === 'healthy';
    const tunnelAvailable = results.checks.tunnel.status !== 'unavailable';
    
    if (localHealthy && (!tunnelAvailable || tunnelHealthy)) {
      results.overallStatus = 'healthy';
    } else if (localHealthy && tunnelAvailable && !tunnelHealthy) {
      results.overallStatus = 'degraded'; // Local works, tunnel doesn't
    } else {
      results.overallStatus = 'unhealthy';
    }
    
    // Summary
    results.summary = {
      localServer: localHealthy ? 'OK' : 'FAIL',
      tunnel: tunnelAvailable ? (tunnelHealthy ? 'OK' : 'FAIL') : 'N/A',
      overall: results.overallStatus.toUpperCase()
    };
    
    this.log('Health check completed', results.summary);
    
    return results;
  }
  
  async performHealthCheckWithRetries() {
    let lastError;
    
    for (let attempt = 1; attempt <= this.config.retries; attempt++) {
      try {
        const results = await this.performHealthCheck();
        
        if (results.overallStatus === 'healthy' || attempt === this.config.retries) {
          return results;
        }
        
        // If not healthy and not last attempt, wait and retry
        if (attempt < this.config.retries) {
          this.log(`Health check attempt ${attempt} failed, retrying in ${this.config.retryDelay}ms...`);
          await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        }
        
      } catch (error) {
        lastError = error;
        
        if (attempt < this.config.retries) {
          this.log(`Health check attempt ${attempt} error: ${error.message}, retrying...`);
          await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        }
      }
    }
    
    // If we get here, all retries failed
    throw lastError || new Error('All health check attempts failed');
  }
  
  async monitorContinuous(interval = 30000) {
    this.log(`Starting continuous health monitoring (interval: ${interval}ms)`);
    
    const performCheck = async () => {
      try {
        const results = await this.performHealthCheck();
        
        // Write results to file for other processes to read
        const resultsFile = path.join(this.config.logDir, 'health-status.json');
        fs.writeFileSync(resultsFile, JSON.stringify(results, null, 2));
        
        if (this.config.verbose) {
          console.log('Health Status:', results.summary);
        }
        
      } catch (error) {
        this.log('Continuous health check error', { error: error.message });
      }
    };
    
    // Initial check
    await performCheck();
    
    // Set up interval
    const intervalId = setInterval(performCheck, interval);
    
    // Graceful shutdown
    process.on('SIGINT', () => {
      this.log('Stopping continuous health monitoring...');
      clearInterval(intervalId);
      process.exit(0);
    });
    
    process.on('SIGTERM', () => {
      this.log('Stopping continuous health monitoring...');
      clearInterval(intervalId);
      process.exit(0);
    });
    
    return intervalId;
  }
}

// CLI Interface
if (require.main === module) {
  const command = process.argv[2];
  const options = {};
  
  // Parse CLI options
  for (let i = 3; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === '--verbose' || arg === '-v') {
      options.verbose = true;
    } else if (arg === '--port') {
      options.localPort = parseInt(process.argv[++i]);
    } else if (arg === '--timeout') {
      options.timeout = parseInt(process.argv[++i]);
    } else if (arg === '--retries') {
      options.retries = parseInt(process.argv[++i]);
    } else if (arg === '--interval') {
      options.interval = parseInt(process.argv[++i]);
    }
  }
  
  const healthChecker = new HealthChecker(options);
  
  switch (command) {
    case 'check':
      healthChecker.performHealthCheckWithRetries()
        .then(results => {
          console.log(JSON.stringify(results, null, 2));
          process.exit(results.overallStatus === 'healthy' ? 0 : 1);
        })
        .catch(error => {
          console.error('Health check failed:', error.message);
          process.exit(1);
        });
      break;
      
    case 'monitor':
      const interval = options.interval || 30000;
      healthChecker.monitorContinuous(interval)
        .catch(error => {
          console.error('Continuous monitoring failed:', error.message);
          process.exit(1);
        });
      break;
      
    case 'local':
      healthChecker.checkLocalServer()
        .then(result => {
          console.log(JSON.stringify(result, null, 2));
          process.exit(result.status === 'healthy' ? 0 : 1);
        })
        .catch(error => {
          console.error('Local server check failed:', error.message);
          process.exit(1);
        });
      break;
      
    case 'tunnel':
      healthChecker.checkTunnel()
        .then(result => {
          console.log(JSON.stringify(result, null, 2));
          process.exit(result.status === 'healthy' ? 0 : 1);
        })
        .catch(error => {
          console.error('Tunnel check failed:', error.message);
          process.exit(1);
        });
      break;
      
    default:
      console.log(`
Usage: node health-check.js [command] [options]

Commands:
  check     - Perform complete health check with retries
  monitor   - Start continuous health monitoring
  local     - Check only local server health
  tunnel    - Check only tunnel health

Options:
  --verbose, -v    - Enable verbose logging
  --port <port>    - Local server port (default: 3001)
  --timeout <ms>   - Request timeout (default: 5000)
  --retries <num>  - Number of retries (default: 3)
  --interval <ms>  - Monitor interval (default: 30000)

Examples:
  node health-check.js check --verbose
  node health-check.js monitor --interval 15000
  node health-check.js local --port 3001
      `);
      process.exit(1);
  }
}

module.exports = HealthChecker;