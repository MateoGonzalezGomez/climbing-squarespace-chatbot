#!/usr/bin/env node

/**
 * Tunnel Manager - Advanced ngrok tunnel management utility
 * Handles tunnel creation, monitoring, health checks, and recovery
 */

const fs = require('fs');
const path = require('path');
const { spawn, exec } = require('child_process');
const https = require('https');
const http = require('http');

class TunnelManager {
  constructor() {
    this.loadConfig();
    this.ngrokProcess = null;
    this.tunnelUrl = null;
    this.healthCheckInterval = null;
    this.retryCount = 0;
    this.isShuttingDown = false;
    
    // Ensure logs directory exists
    if (!fs.existsSync(this.config.TUNNEL_LOG_DIR)) {
      fs.mkdirSync(this.config.TUNNEL_LOG_DIR, { recursive: true });
    }
    
    // Setup graceful shutdown
    process.on('SIGINT', () => this.shutdown());
    process.on('SIGTERM', () => this.shutdown());
  }
  
  loadConfig() {
    try {
      // Load environment variables from .env.tunnel
      if (fs.existsSync('.env.tunnel')) {
        const envContent = fs.readFileSync('.env.tunnel', 'utf8');
        const envVars = {};
        
        envContent.split('\n').forEach(line => {
          line = line.trim();
          if (line && !line.startsWith('#')) {
            const [key, value] = line.split('=');
            if (key && value) {
              envVars[key.trim()] = value.trim();
            }
          }
        });
        
        Object.assign(process.env, envVars);
      }
      
      this.config = {
        NGROK_AUTH_TOKEN: process.env.NGROK_AUTH_TOKEN || '',
        NGROK_SUBDOMAIN: process.env.NGROK_SUBDOMAIN || '',
        TUNNEL_PORT: parseInt(process.env.TUNNEL_PORT) || 3001,
        TUNNEL_REGION: process.env.TUNNEL_REGION || 'us',
        TUNNEL_PROTOCOL: process.env.TUNNEL_PROTOCOL || 'https',
        HEALTH_CHECK_INTERVAL: parseInt(process.env.HEALTH_CHECK_INTERVAL) || 30000,
        HEALTH_CHECK_TIMEOUT: parseInt(process.env.HEALTH_CHECK_TIMEOUT) || 5000,
        HEALTH_CHECK_MAX_RETRIES: parseInt(process.env.HEALTH_CHECK_MAX_RETRIES) || 3,
        TUNNEL_RETRY_ATTEMPTS: parseInt(process.env.TUNNEL_RETRY_ATTEMPTS) || 5,
        TUNNEL_RETRY_DELAY: parseInt(process.env.TUNNEL_RETRY_DELAY) || 2000,
        TUNNEL_BACKOFF_MULTIPLIER: parseFloat(process.env.TUNNEL_BACKOFF_MULTIPLIER) || 1.5,
        TUNNEL_LOG_LEVEL: process.env.TUNNEL_LOG_LEVEL || 'info',
        TUNNEL_LOG_DIR: process.env.TUNNEL_LOG_DIR || './logs',
        NODE_ENV: process.env.NODE_ENV || 'development'
      };
      
      if (!this.config.NGROK_AUTH_TOKEN) {
        throw new Error('NGROK_AUTH_TOKEN is required. Please set it in .env.tunnel file.');
      }
    } catch (error) {
      console.error('❌ Failed to load configuration:', error.message);
      process.exit(1);
    }
  }
  
  log(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      data,
      service: 'tunnel-manager'
    };
    
    // Console output with colors
    const colors = {
      info: '\x1b[36m',    // Cyan
      warn: '\x1b[33m',    // Yellow
      error: '\x1b[31m',   // Red
      success: '\x1b[32m', // Green
      reset: '\x1b[0m'     // Reset
    };
    
    const color = colors[level] || colors.reset;
    console.log(`${color}[${timestamp}] ${level.toUpperCase()}: ${message}${colors.reset}`);
    if (data) {
      console.log(`${color}${JSON.stringify(data, null, 2)}${colors.reset}`);
    }
    
    // File logging
    const logFile = path.join(this.config.TUNNEL_LOG_DIR, 'tunnel-manager.log');
    const logLine = JSON.stringify(logEntry) + '\n';
    fs.appendFileSync(logFile, logLine);
  }
  
  async startTunnel() {
    if (this.ngrokProcess) {
      this.log('warn', 'Tunnel already running');
      return;
    }
    
    try {
      this.log('info', 'Starting ngrok tunnel...', {
        port: this.config.TUNNEL_PORT,
        region: this.config.TUNNEL_REGION,
        protocol: this.config.TUNNEL_PROTOCOL
      });
      
      // Set auth token first
      await this.setAuthToken();
      
      // Start ngrok with configuration
      await this.spawnNgrok();
      
      // Wait for tunnel URL
      await this.waitForTunnelUrl();
      
      // Start health monitoring
      this.startHealthChecks();
      
      this.log('success', 'Tunnel started successfully', {
        url: this.tunnelUrl,
        localPort: this.config.TUNNEL_PORT
      });
      
      this.retryCount = 0; // Reset retry count on success
      
    } catch (error) {
      this.log('error', 'Failed to start tunnel', { error: error.message });
      await this.handleTunnelFailure();
    }
  }
  
  async setAuthToken() {
    return new Promise((resolve, reject) => {
      const authCmd = `ngrok config add-authtoken ${this.config.NGROK_AUTH_TOKEN}`;
      exec(authCmd, (error, stdout, stderr) => {
        if (error) {
          reject(new Error(`Failed to set auth token: ${error.message}`));
        } else {
          this.log('info', 'Auth token set successfully');
          resolve();
        }
      });
    });
  }
  
  async spawnNgrok() {
    return new Promise((resolve, reject) => {
      const args = [
        'http',
        this.config.TUNNEL_PORT.toString(),
        '--region', this.config.TUNNEL_REGION,
        '--log', path.join(this.config.TUNNEL_LOG_DIR, 'ngrok.log'),
        '--log-level', this.config.TUNNEL_LOG_LEVEL,
        '--log-format', 'json'
      ];
      
      // Add subdomain if configured (requires paid plan)
      if (this.config.NGROK_SUBDOMAIN) {
        args.push('--subdomain', this.config.NGROK_SUBDOMAIN);
      }
      
      this.ngrokProcess = spawn('ngrok', args, {
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: false
      });
      
      this.ngrokProcess.stdout.on('data', (data) => {
        const output = data.toString();
        this.log('info', 'ngrok stdout', { output: output.trim() });
      });
      
      this.ngrokProcess.stderr.on('data', (data) => {
        const output = data.toString();
        this.log('warn', 'ngrok stderr', { output: output.trim() });
      });
      
      this.ngrokProcess.on('close', (code) => {
        this.log('warn', 'ngrok process closed', { code });
        this.ngrokProcess = null;
        this.tunnelUrl = null;
        
        if (!this.isShuttingDown) {
          this.handleTunnelFailure();
        }
      });
      
      this.ngrokProcess.on('error', (error) => {
        reject(new Error(`Failed to start ngrok: ${error.message}`));
      });
      
      // Give ngrok time to start
      setTimeout(resolve, 3000);
    });
  }
  
  async waitForTunnelUrl(maxAttempts = 30) {
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const tunnelInfo = await this.getNgrokApi();
        if (tunnelInfo && tunnelInfo.public_url) {
          this.tunnelUrl = tunnelInfo.public_url;
          
          // Save tunnel URL to file for other processes
          const urlFile = path.join(this.config.TUNNEL_LOG_DIR, 'tunnel-url.txt');
          fs.writeFileSync(urlFile, this.tunnelUrl);
          
          return this.tunnelUrl;
        }
      } catch (error) {
        // Continue waiting
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    throw new Error('Timeout waiting for tunnel URL');
  }
  
  async getNgrokApi() {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'localhost',
        port: 4040,
        path: '/api/tunnels',
        method: 'GET',
        timeout: 5000
      };
      
      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const response = JSON.parse(data);
            const tunnel = response.tunnels?.find(t => 
              t.config?.addr === `localhost:${this.config.TUNNEL_PORT}`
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
  
  startHealthChecks() {
    this.healthCheckInterval = setInterval(async () => {
      try {
        await this.performHealthCheck();
      } catch (error) {
        this.log('error', 'Health check failed', { error: error.message });
      }
    }, this.config.HEALTH_CHECK_INTERVAL);
    
    this.log('info', 'Health monitoring started', {
      interval: this.config.HEALTH_CHECK_INTERVAL
    });
  }
  
  async performHealthCheck() {
    if (!this.tunnelUrl) {
      throw new Error('No tunnel URL available');
    }
    
    const healthUrl = `${this.tunnelUrl}/health`;
    
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      const options = {
        timeout: this.config.HEALTH_CHECK_TIMEOUT,
        headers: {
          'User-Agent': 'TunnelManager/1.0',
          'ngrok-skip-browser-warning': 'true'
        }
      };
      
      const req = https.get(healthUrl, options, (res) => {
        const duration = Date.now() - startTime;
        let data = '';
        
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode === 200) {
            try {
              const healthData = JSON.parse(data);
              this.log('info', 'Health check passed', {
                status: res.statusCode,
                duration: `${duration}ms`,
                tunnelUrl: this.tunnelUrl,
                serverStatus: healthData.status
              });
              resolve(healthData);
            } catch (error) {
              this.log('warn', 'Health check response parsing failed', {
                status: res.statusCode,
                duration: `${duration}ms`,
                data: data.slice(0, 200)
              });
              resolve({ status: 'unknown', duration });
            }
          } else {
            reject(new Error(`Health check failed with status ${res.statusCode}`));
          }
        });
      });
      
      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Health check timeout'));
      });
    });
  }
  
  async handleTunnelFailure() {
    if (this.isShuttingDown) return;
    
    this.retryCount++;
    this.log('warn', 'Tunnel failure detected', { 
      retryCount: this.retryCount,
      maxRetries: this.config.TUNNEL_RETRY_ATTEMPTS
    });
    
    if (this.retryCount <= this.config.TUNNEL_RETRY_ATTEMPTS) {
      const delay = this.config.TUNNEL_RETRY_DELAY * 
                   Math.pow(this.config.TUNNEL_BACKOFF_MULTIPLIER, this.retryCount - 1);
      
      this.log('info', `Retrying in ${delay}ms...`);
      
      setTimeout(async () => {
        await this.cleanup();
        await this.startTunnel();
      }, delay);
    } else {
      this.log('error', 'Maximum retry attempts reached. Manual intervention required.');
    }
  }
  
  async stopTunnel() {
    this.isShuttingDown = true;
    
    this.log('info', 'Stopping tunnel...');
    
    // Stop health checks
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
    
    await this.cleanup();
    this.log('success', 'Tunnel stopped successfully');
  }
  
  async cleanup() {
    // Kill ngrok process
    if (this.ngrokProcess) {
      this.ngrokProcess.kill('SIGTERM');
      
      // Wait for graceful shutdown, then force kill if needed
      setTimeout(() => {
        if (this.ngrokProcess) {
          this.ngrokProcess.kill('SIGKILL');
        }
      }, 5000);
      
      this.ngrokProcess = null;
    }
    
    // Clear tunnel URL
    this.tunnelUrl = null;
    
    // Remove URL file
    const urlFile = path.join(this.config.TUNNEL_LOG_DIR, 'tunnel-url.txt');
    if (fs.existsSync(urlFile)) {
      fs.unlinkSync(urlFile);
    }
  }
  
  async shutdown() {
    this.log('info', 'Graceful shutdown initiated...');
    await this.stopTunnel();
    process.exit(0);
  }
  
  async getStatus() {
    const status = {
      isRunning: !!this.ngrokProcess,
      tunnelUrl: this.tunnelUrl,
      retryCount: this.retryCount,
      healthMonitoring: !!this.healthCheckInterval,
      config: {
        port: this.config.TUNNEL_PORT,
        region: this.config.TUNNEL_REGION,
        protocol: this.config.TUNNEL_PROTOCOL
      },
      lastHealthCheck: null
    };
    
    if (this.tunnelUrl) {
      try {
        const healthData = await this.performHealthCheck();
        status.lastHealthCheck = {
          timestamp: new Date().toISOString(),
          status: 'healthy',
          data: healthData
        };
      } catch (error) {
        status.lastHealthCheck = {
          timestamp: new Date().toISOString(),
          status: 'unhealthy',
          error: error.message
        };
      }
    }
    
    return status;
  }
}

// CLI Interface
if (require.main === module) {
  const command = process.argv[2];
  const tunnelManager = new TunnelManager();
  
  switch (command) {
    case 'start':
      tunnelManager.startTunnel().catch(error => {
        console.error('Failed to start tunnel:', error.message);
        process.exit(1);
      });
      break;
      
    case 'stop':
      tunnelManager.stopTunnel().catch(error => {
        console.error('Failed to stop tunnel:', error.message);
        process.exit(1);
      });
      break;
      
    case 'status':
      tunnelManager.getStatus().then(status => {
        console.log(JSON.stringify(status, null, 2));
      }).catch(error => {
        console.error('Failed to get status:', error.message);
        process.exit(1);
      });
      break;
      
    case 'restart':
      tunnelManager.stopTunnel()
        .then(() => tunnelManager.startTunnel())
        .catch(error => {
          console.error('Failed to restart tunnel:', error.message);
          process.exit(1);
        });
      break;
      
    default:
      console.log('Usage: node tunnel-manager.js [start|stop|status|restart]');
      process.exit(1);
  }
}

module.exports = TunnelManager;