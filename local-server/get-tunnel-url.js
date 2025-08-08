#!/usr/bin/env node

/**
 * Get Tunnel URL Utility - Simple utility to retrieve the current tunnel URL
 * Can be used by other scripts or processes to get the tunnel URL
 */

const fs = require('fs');
const path = require('path');
const http = require('http');

class TunnelUrlRetriever {
  constructor() {
    this.logDir = './logs';
  }
  
  // Method 1: Read from saved file
  getUrlFromFile() {
    try {
      const urlFile = path.join(this.logDir, 'tunnel-url.txt');
      if (fs.existsSync(urlFile)) {
        const url = fs.readFileSync(urlFile, 'utf8').trim();
        if (url) {
          return url;
        }
      }
    } catch (error) {
      // Continue to next method
    }
    return null;
  }
  
  // Method 2: Query ngrok API directly
  async getUrlFromApi() {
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
              t.config?.addr === 'localhost:3001' || 
              t.config?.addr === '3001'
            );
            
            if (tunnel && tunnel.public_url) {
              resolve(tunnel.public_url);
            } else {
              resolve(null);
            }
          } catch (error) {
            resolve(null);
          }
        });
      });
      
      req.on('error', () => resolve(null));
      req.on('timeout', () => {
        req.destroy();
        resolve(null);
      });
      
      req.end();
    });
  }
  
  // Method 3: Read from health status
  getUrlFromHealthStatus() {
    try {
      const statusFile = path.join(this.logDir, 'health-status.json');
      if (fs.existsSync(statusFile)) {
        const status = JSON.parse(fs.readFileSync(statusFile, 'utf8'));
        if (status.checks?.tunnel?.url) {
          return status.checks.tunnel.url;
        }
      }
    } catch (error) {
      // Continue to next method
    }
    return null;
  }
  
  async getTunnelUrl() {
    // Try multiple methods in order of preference
    
    // 1. Try from saved file (fastest)
    let url = this.getUrlFromFile();
    if (url) {
      return { url, source: 'file', method: 'cached' };
    }
    
    // 2. Try from health status (recent)
    url = this.getUrlFromHealthStatus();
    if (url) {
      return { url, source: 'health-status', method: 'cached' };
    }
    
    // 3. Try ngrok API (real-time)
    url = await this.getUrlFromApi();
    if (url) {
      // Save for future use
      try {
        const urlFile = path.join(this.logDir, 'tunnel-url.txt');
        fs.writeFileSync(urlFile, url);
      } catch (error) {
        // Ignore save error
      }
      return { url, source: 'ngrok-api', method: 'live' };
    }
    
    return { url: null, source: 'none', method: 'unavailable' };
  }
  
  async checkTunnelStatus() {
    const result = await this.getTunnelUrl();
    
    if (result.url) {
      return {
        available: true,
        url: result.url,
        source: result.source,
        method: result.method,
        timestamp: new Date().toISOString()
      };
    } else {
      return {
        available: false,
        url: null,
        source: result.source,
        method: result.method,
        timestamp: new Date().toISOString(),
        message: 'No tunnel URL found. Make sure the tunnel is running.'
      };
    }
  }
}

// CLI Interface
if (require.main === module) {
  const command = process.argv[2];
  const retriever = new TunnelUrlRetriever();
  
  switch (command) {
    case 'url':
    case 'get':
    default:
      retriever.getTunnelUrl().then(result => {
        if (result.url) {
          console.log(result.url);
          process.exit(0);
        } else {
          console.error('No tunnel URL available');
          process.exit(1);
        }
      }).catch(error => {
        console.error('Error getting tunnel URL:', error.message);
        process.exit(1);
      });
      break;
      
    case 'status':
      retriever.checkTunnelStatus().then(status => {
        console.log(JSON.stringify(status, null, 2));
        process.exit(status.available ? 0 : 1);
      }).catch(error => {
        console.error('Error checking tunnel status:', error.message);
        process.exit(1);
      });
      break;
      
    case 'help':
      console.log(`
Usage: node get-tunnel-url.js [command]

Commands:
  url, get  - Get tunnel URL (default)
  status    - Get detailed tunnel status
  help      - Show this help message

Examples:
  node get-tunnel-url.js
  node get-tunnel-url.js url
  node get-tunnel-url.js status

Exit codes:
  0 - Success (tunnel URL available)
  1 - Error or no tunnel URL available
      `);
      process.exit(0);
      break;
  }
}

module.exports = TunnelUrlRetriever;