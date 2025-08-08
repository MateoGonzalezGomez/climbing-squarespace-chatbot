# Tunnel URL Integration Guide for Task-Worker 2 (Cloud Bridge)

This document provides specific instructions for Task-Worker 2 to access and use the tunnel URL created by Task-Worker 4.

## 🔗 Getting the Tunnel URL

### Method 1: Read from File (Recommended)

The tunnel URL is automatically saved to a file when the tunnel starts:

```javascript
// In your cloud bridge code
const fs = require('fs');
const path = require('path');

function getTunnelUrl() {
  const urlFile = path.join(__dirname, '../local-server/logs/tunnel-url.txt');
  
  if (!fs.existsSync(urlFile)) {
    throw new Error('Tunnel URL file not found. Is the tunnel running?');
  }
  
  const url = fs.readFileSync(urlFile, 'utf8').trim();
  if (!url) {
    throw new Error('Tunnel URL file is empty');
  }
  
  return url;
}

// Usage
try {
  const tunnelUrl = getTunnelUrl();
  console.log('Using tunnel URL:', tunnelUrl);
  
  // Use the tunnel URL for your cloud bridge endpoints
  const webhook_url = `${tunnelUrl}/api/message`;
  
} catch (error) {
  console.error('Failed to get tunnel URL:', error.message);
}
```

### Method 2: Use the Utility Script

```javascript
const { exec } = require('child_process');
const path = require('path');

function getTunnelUrlViaScript() {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(__dirname, '../local-server/get-tunnel-url.js');
    exec(`node "${scriptPath}" url`, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`Failed to get tunnel URL: ${error.message}`));
      } else {
        const url = stdout.trim();
        if (url) {
          resolve(url);
        } else {
          reject(new Error('No tunnel URL returned'));
        }
      }
    });
  });
}

// Usage
getTunnelUrlViaScript()
  .then(tunnelUrl => {
    console.log('Tunnel URL:', tunnelUrl);
    // Use the tunnel URL
  })
  .catch(error => {
    console.error('Error:', error.message);
  });
```

### Method 3: Environment Variable

Set the tunnel URL as an environment variable after starting the tunnel:

```bash
# Windows Command Prompt
for /f %i in ('node get-tunnel-url.js url') do set TUNNEL_URL=%i
echo %TUNNEL_URL%

# PowerShell
$env:TUNNEL_URL = node get-tunnel-url.js url
echo $env:TUNNEL_URL

# Node.js code
const tunnelUrl = process.env.TUNNEL_URL;
if (!tunnelUrl) {
  throw new Error('TUNNEL_URL environment variable not set');
}
```

## 🏥 Health Check Integration

Before using the tunnel URL, verify it's healthy:

```javascript
const https = require('https');

async function checkTunnelHealth(tunnelUrl) {
  return new Promise((resolve, reject) => {
    const healthUrl = `${tunnelUrl}/health`;
    const options = {
      timeout: 5000,
      headers: {
        'ngrok-skip-browser-warning': 'true'
      }
    };
    
    const req = https.get(healthUrl, options, (res) => {
      if (res.statusCode === 200) {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const healthData = JSON.parse(data);
            resolve(healthData);
          } catch (error) {
            resolve({ status: 'unknown', message: 'Health check passed but response not JSON' });
          }
        });
      } else {
        reject(new Error(`Health check failed with status ${res.statusCode}`));
      }
    });
    
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Health check timeout'));
    });
  });
}

// Usage
async function getHealthyTunnelUrl() {
  try {
    const tunnelUrl = getTunnelUrl();
    await checkTunnelHealth(tunnelUrl);
    console.log('Tunnel is healthy:', tunnelUrl);
    return tunnelUrl;
  } catch (error) {
    console.error('Tunnel health check failed:', error.message);
    throw error;
  }
}
```

## 🔄 Complete Integration Example

```javascript
/**
 * Cloud Bridge Tunnel Integration
 * Complete example for Task-Worker 2
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

class TunnelIntegration {
  constructor() {
    this.tunnelUrl = null;
    this.lastHealthCheck = null;
    this.healthCheckInterval = null;
  }
  
  // Initialize tunnel integration
  async initialize() {
    try {
      await this.refreshTunnelUrl();
      await this.verifyTunnelHealth();
      this.startHealthMonitoring();
      console.log('Tunnel integration initialized successfully');
      return this.tunnelUrl;
    } catch (error) {
      console.error('Failed to initialize tunnel integration:', error.message);
      throw error;
    }
  }
  
  // Get tunnel URL from file
  refreshTunnelUrl() {
    return new Promise((resolve, reject) => {
      const urlFile = path.join(__dirname, '../local-server/logs/tunnel-url.txt');
      
      if (!fs.existsSync(urlFile)) {
        reject(new Error('Tunnel URL file not found. Is the tunnel running?'));
        return;
      }
      
      fs.readFile(urlFile, 'utf8', (error, data) => {
        if (error) {
          reject(error);
        } else {
          const url = data.trim();
          if (url && url.startsWith('https://')) {
            this.tunnelUrl = url;
            resolve(url);
          } else {
            reject(new Error('Invalid tunnel URL format'));
          }
        }
      });
    });
  }
  
  // Verify tunnel is accessible
  async verifyTunnelHealth() {
    if (!this.tunnelUrl) {
      throw new Error('No tunnel URL available');
    }
    
    return new Promise((resolve, reject) => {
      const healthUrl = `${this.tunnelUrl}/health`;
      const options = {
        timeout: 10000,
        headers: {
          'User-Agent': 'CloudBridge/1.0',
          'ngrok-skip-browser-warning': 'true'
        }
      };
      
      const req = https.get(healthUrl, options, (res) => {
        if (res.statusCode === 200) {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            this.lastHealthCheck = {
              timestamp: new Date().toISOString(),
              status: 'healthy',
              statusCode: res.statusCode
            };
            resolve(true);
          });
        } else {
          reject(new Error(`Health check failed with status ${res.statusCode}`));
        }
      });
      
      req.on('error', (error) => {
        this.lastHealthCheck = {
          timestamp: new Date().toISOString(),
          status: 'unhealthy',
          error: error.message
        };
        reject(error);
      });
      
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Health check timeout'));
      });
    });
  }
  
  // Start periodic health monitoring
  startHealthMonitoring(interval = 60000) {
    this.healthCheckInterval = setInterval(async () => {
      try {
        await this.verifyTunnelHealth();
      } catch (error) {
        console.warn('Health check failed:', error.message);
        // Optionally refresh tunnel URL and retry
        try {
          await this.refreshTunnelUrl();
          await this.verifyTunnelHealth();
          console.log('Tunnel URL refreshed and health restored');
        } catch (refreshError) {
          console.error('Failed to refresh tunnel URL:', refreshError.message);
        }
      }
    }, interval);
  }
  
  // Stop health monitoring
  stopHealthMonitoring() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }
  
  // Get current tunnel URL with health check
  async getTunnelUrl() {
    if (!this.tunnelUrl) {
      await this.refreshTunnelUrl();
    }
    
    // Check if last health check was recent (within 5 minutes)
    const fiveMinutesAgo = Date.now() - 300000;
    const lastCheckTime = this.lastHealthCheck ? new Date(this.lastHealthCheck.timestamp).getTime() : 0;
    
    if (lastCheckTime < fiveMinutesAgo || this.lastHealthCheck?.status !== 'healthy') {
      await this.verifyTunnelHealth();
    }
    
    return this.tunnelUrl;
  }
  
  // Create webhook URL for specific endpoint
  getWebhookUrl(endpoint = '/api/message') {
    if (!this.tunnelUrl) {
      throw new Error('Tunnel URL not available');
    }
    
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${this.tunnelUrl}${cleanEndpoint}`;
  }
  
  // Get status information
  getStatus() {
    return {
      tunnelUrl: this.tunnelUrl,
      lastHealthCheck: this.lastHealthCheck,
      isMonitoring: !!this.healthCheckInterval,
      timestamp: new Date().toISOString()
    };
  }
  
  // Clean shutdown
  shutdown() {
    this.stopHealthMonitoring();
    console.log('Tunnel integration shut down');
  }
}

// Usage example
async function main() {
  const tunnel = new TunnelIntegration();
  
  try {
    // Initialize tunnel integration
    const tunnelUrl = await tunnel.initialize();
    console.log('Tunnel URL ready:', tunnelUrl);
    
    // Get webhook URL for your cloud bridge
    const webhookUrl = tunnel.getWebhookUrl('/api/message');
    console.log('Webhook URL:', webhookUrl);
    
    // Use the webhook URL in your cloud bridge configuration
    // Example: Set up webhook with Squarespace or other service
    
    // Monitor status
    setInterval(() => {
      const status = tunnel.getStatus();
      console.log('Tunnel Status:', status);
    }, 300000); // Check every 5 minutes
    
    // Graceful shutdown
    process.on('SIGINT', () => {
      console.log('Shutting down...');
      tunnel.shutdown();
      process.exit(0);
    });
    
  } catch (error) {
    console.error('Failed to set up tunnel integration:', error.message);
    process.exit(1);
  }
}

// Export for use in other modules
module.exports = TunnelIntegration;

// Run if called directly
if (require.main === module) {
  main();
}
```

## 📝 Quick Reference for Cloud Bridge

### Essential Code Snippets

#### 1. Simple Tunnel URL Getter
```javascript
const fs = require('fs');
const tunnelUrl = fs.readFileSync('../local-server/logs/tunnel-url.txt', 'utf8').trim();
```

#### 2. Webhook URL Builder
```javascript
const webhookUrl = `${tunnelUrl}/api/message`;
```

#### 3. Health Check
```javascript
const response = await fetch(`${tunnelUrl}/health`);
const isHealthy = response.ok;
```

#### 4. Error Handling
```javascript
try {
  const tunnelUrl = getTunnelUrl();
  // Use tunnel URL
} catch (error) {
  console.error('Tunnel not available:', error.message);
  // Fallback logic or fail gracefully
}
```

## 🚨 Important Notes for Task-Worker 2

1. **Dependency**: The tunnel must be running before the cloud bridge starts
2. **File Monitoring**: Watch for changes to `tunnel-url.txt` to detect tunnel restarts
3. **Health Checks**: Always verify tunnel health before critical operations
4. **Error Handling**: Implement graceful fallbacks when tunnel is unavailable
5. **HTTPS Only**: The tunnel provides HTTPS URLs - use them directly
6. **Headers**: Include `ngrok-skip-browser-warning: true` in requests to avoid ngrok warning pages

## 🔧 Troubleshooting for Cloud Bridge

### Common Issues

1. **File not found**: Tunnel hasn't started yet
2. **Empty URL**: Tunnel failed to start properly
3. **Connection refused**: Local server isn't running
4. **SSL errors**: Use `https` module for HTTPS tunnel URLs
5. **403/404 errors**: Check endpoint paths and CORS configuration

### Debug Commands

```bash
# Check if tunnel is running
node ../local-server/tunnel-manager.js status

# Get current tunnel URL
node ../local-server/get-tunnel-url.js

# Check tunnel health
node ../local-server/health-check.js tunnel

# Monitor tunnel continuously
node ../local-server/health-check.js monitor
```