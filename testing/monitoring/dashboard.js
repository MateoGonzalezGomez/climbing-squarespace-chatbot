/**
 * Real-time Monitoring Dashboard
 * Monitors message flow, system health, and performance metrics
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const axios = require('axios');
const path = require('path');
const fs = require('fs');

class MonitoringDashboard {
  constructor() {
    this.app = express();
    this.server = http.createServer(this.app);
    this.io = socketIo(this.server);
    this.port = process.env.MONITOR_PORT || 3333;
    
    this.metrics = {
      messageCount: 0,
      successCount: 0,
      errorCount: 0,
      avgResponseTime: 0,
      lastActivity: null,
      uptime: Date.now(),
      services: {
        cloudBridge: { status: 'unknown', lastCheck: null, responseTime: null },
        localServer: { status: 'unknown', lastCheck: null, responseTime: null },
        tunnel: { status: 'unknown', lastCheck: null, url: null }
      },
      recentMessages: [],
      performanceHistory: [],
      errorHistory: [],
      alerts: []
    };
    
    this.config = {
      endpoints: {
        cloudBridge: process.env.CLOUD_BRIDGE_URL || 'http://localhost:3000',
        localServer: process.env.LOCAL_SERVER_URL || 'http://localhost:3001'
      },
      monitoring: {
        healthCheckInterval: 10000, // 10 seconds
        metricsInterval: 5000, // 5 seconds
        alertThreshold: {
          responseTime: 5000, // 5 seconds
          errorRate: 0.1, // 10%
          uptime: 0.95 // 95%
        }
      }
    };
    
    this.setupMiddleware();
    this.setupRoutes();
    this.setupSocketHandlers();
    this.startMonitoring();
  }

  setupMiddleware() {
    this.app.use(express.static(path.join(__dirname, 'public')));
    this.app.use(express.json());
    
    // Enable CORS for dashboard access
    this.app.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
      next();
    });
  }

  setupRoutes() {
    // Dashboard HTML
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, 'dashboard.html'));
    });
    
    // API endpoints
    this.app.get('/api/metrics', (req, res) => {
      res.json(this.getMetricsSummary());
    });
    
    this.app.get('/api/health', (req, res) => {
      res.json({
        status: 'healthy',
        uptime: Date.now() - this.metrics.uptime,
        services: this.metrics.services,
        timestamp: new Date().toISOString()
      });
    });
    
    this.app.post('/api/test-message', async (req, res) => {
      try {
        const testResult = await this.sendTestMessage(req.body.message || 'Dashboard test message');
        res.json({ success: true, result: testResult });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });
    
    this.app.get('/api/logs', (req, res) => {
      const logDir = path.join(__dirname, '../logs');
      const logs = this.getRecentLogs(logDir, req.query.limit || 100);
      res.json(logs);
    });
    
    this.app.post('/api/alerts/dismiss/:id', (req, res) => {
      this.dismissAlert(req.params.id);
      res.json({ success: true });
    });
  }

  setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log('📊 Dashboard client connected:', socket.id);
      
      // Send initial data
      socket.emit('metrics-update', this.getMetricsSummary());
      socket.emit('service-status', this.metrics.services);
      
      socket.on('request-test', async (data) => {
        try {
          const result = await this.sendTestMessage(data.message);
          socket.emit('test-result', { success: true, result });
        } catch (error) {
          socket.emit('test-result', { success: false, error: error.message });
        }
      });
      
      socket.on('request-logs', (data) => {
        const logs = this.getRecentLogs(path.join(__dirname, '../logs'), data.limit || 50);
        socket.emit('logs-update', logs);
      });
      
      socket.on('disconnect', () => {
        console.log('📊 Dashboard client disconnected:', socket.id);
      });
    });
  }

  async startMonitoring() {
    console.log('🔄 Starting monitoring services...');
    
    // Start health check monitoring
    setInterval(() => {
      this.checkServiceHealth();
    }, this.config.monitoring.healthCheckInterval);
    
    // Start metrics collection
    setInterval(() => {
      this.updateMetrics();
      this.broadcastMetrics();
    }, this.config.monitoring.metricsInterval);
    
    // Start alert checking
    setInterval(() => {
      this.checkAlerts();
    }, this.config.monitoring.healthCheckInterval * 2);
    
    // Initial health check
    await this.checkServiceHealth();
  }

  async checkServiceHealth() {
    console.log('🏥 Checking service health...');
    
    // Check Cloud Bridge
    try {
      const start = Date.now();
      const response = await axios.get(`${this.config.endpoints.cloudBridge}/health`, {
        timeout: 10000,
        headers: { 'User-Agent': 'Dashboard-Monitor/1.0' }
      });
      
      const responseTime = Date.now() - start;
      
      this.metrics.services.cloudBridge = {
        status: response.status === 200 ? 'healthy' : 'unhealthy',
        lastCheck: new Date().toISOString(),
        responseTime: responseTime,
        data: response.data
      };
      
    } catch (error) {
      this.metrics.services.cloudBridge = {
        status: 'unhealthy',
        lastCheck: new Date().toISOString(),
        responseTime: null,
        error: error.message
      };
    }
    
    // Check Local Server
    try {
      const start = Date.now();
      const response = await axios.get(`${this.config.endpoints.localServer}/health`, {
        timeout: 10000,
        headers: { 'User-Agent': 'Dashboard-Monitor/1.0' }
      });
      
      const responseTime = Date.now() - start;
      
      this.metrics.services.localServer = {
        status: response.status === 200 ? 'healthy' : 'unhealthy',
        lastCheck: new Date().toISOString(),
        responseTime: responseTime,
        data: response.data
      };
      
    } catch (error) {
      this.metrics.services.localServer = {
        status: 'unhealthy',
        lastCheck: new Date().toISOString(),
        responseTime: null,
        error: error.message
      };
    }
    
    // Check Tunnel Status via Cloud Bridge
    try {
      const response = await axios.get(`${this.config.endpoints.cloudBridge}/status`, {
        timeout: 10000,
        headers: { 'User-Agent': 'Dashboard-Monitor/1.0' }
      });
      
      if (response.data.tunnel) {
        this.metrics.services.tunnel = {
          status: response.data.tunnel.healthStatus || 'unknown',
          lastCheck: new Date().toISOString(),
          url: response.data.tunnel.tunnelUrl,
          data: response.data.tunnel
        };
      }
      
    } catch (error) {
      this.metrics.services.tunnel = {
        status: 'unknown',
        lastCheck: new Date().toISOString(),
        error: error.message
      };
    }
    
    // Broadcast service status update
    this.io.emit('service-status', this.metrics.services);
  }

  async sendTestMessage(message = 'Dashboard monitoring test') {
    const testStart = Date.now();
    
    try {
      const response = await axios.post(`${this.config.endpoints.cloudBridge}/chat`, {
        message: message,
        userId: 'dashboard-monitor',
        timestamp: new Date().toISOString(),
        source: 'monitoring-dashboard'
      }, {
        timeout: 15000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Dashboard-Monitor/1.0'
        }
      });
      
      const responseTime = Date.now() - testStart;
      
      // Update metrics
      this.metrics.messageCount++;
      this.metrics.lastActivity = new Date().toISOString();
      
      if (response.data.status === 'success') {
        this.metrics.successCount++;
      } else {
        this.metrics.errorCount++;
      }
      
      // Update response time average
      this.updateAverageResponseTime(responseTime);
      
      // Add to recent messages
      this.addRecentMessage({
        message: message,
        response: response.data.reply,
        responseTime: responseTime,
        status: response.data.status,
        timestamp: new Date().toISOString()
      });
      
      // Add to performance history
      this.addPerformanceData(responseTime, response.data.status === 'success');
      
      return {
        success: true,
        responseTime: responseTime,
        status: response.data.status,
        reply: response.data.reply
      };
      
    } catch (error) {
      const responseTime = Date.now() - testStart;
      
      this.metrics.messageCount++;
      this.metrics.errorCount++;
      this.metrics.lastActivity = new Date().toISOString();
      
      // Add to error history
      this.addErrorData(error.message, responseTime);
      
      return {
        success: false,
        responseTime: responseTime,
        error: error.message
      };
    }
  }

  updateMetrics() {
    // Calculate uptime
    const uptimeMs = Date.now() - this.metrics.uptime;
    
    // Calculate error rate
    const totalMessages = this.metrics.messageCount;
    const errorRate = totalMessages > 0 ? this.metrics.errorCount / totalMessages : 0;
    
    // Update metrics object with calculated values
    this.metrics.uptimeMs = uptimeMs;
    this.metrics.errorRate = errorRate;
    this.metrics.successRate = totalMessages > 0 ? this.metrics.successCount / totalMessages : 0;
  }

  updateAverageResponseTime(newResponseTime) {
    if (this.metrics.avgResponseTime === 0) {
      this.metrics.avgResponseTime = newResponseTime;
    } else {
      // Simple moving average with weight for recent values
      this.metrics.avgResponseTime = (this.metrics.avgResponseTime * 0.8) + (newResponseTime * 0.2);
    }
  }

  addRecentMessage(messageData) {
    this.metrics.recentMessages.unshift(messageData);
    
    // Keep only last 50 messages
    if (this.metrics.recentMessages.length > 50) {
      this.metrics.recentMessages = this.metrics.recentMessages.slice(0, 50);
    }
  }

  addPerformanceData(responseTime, success) {
    this.metrics.performanceHistory.unshift({
      timestamp: new Date().toISOString(),
      responseTime: responseTime,
      success: success
    });
    
    // Keep only last 100 data points
    if (this.metrics.performanceHistory.length > 100) {
      this.metrics.performanceHistory = this.metrics.performanceHistory.slice(0, 100);
    }
  }

  addErrorData(error, responseTime) {
    this.metrics.errorHistory.unshift({
      timestamp: new Date().toISOString(),
      error: error,
      responseTime: responseTime
    });
    
    // Keep only last 50 errors
    if (this.metrics.errorHistory.length > 50) {
      this.metrics.errorHistory = this.metrics.errorHistory.slice(0, 50);
    }
  }

  checkAlerts() {
    const alerts = [];
    
    // Check response time
    if (this.metrics.avgResponseTime > this.config.monitoring.alertThreshold.responseTime) {
      alerts.push({
        id: 'high-response-time',
        type: 'warning',
        message: `High average response time: ${Math.round(this.metrics.avgResponseTime)}ms`,
        timestamp: new Date().toISOString()
      });
    }
    
    // Check error rate
    if (this.metrics.errorRate > this.config.monitoring.alertThreshold.errorRate) {
      alerts.push({
        id: 'high-error-rate',
        type: 'error',
        message: `High error rate: ${Math.round(this.metrics.errorRate * 100)}%`,
        timestamp: new Date().toISOString()
      });
    }
    
    // Check service health
    Object.entries(this.metrics.services).forEach(([service, data]) => {
      if (data.status === 'unhealthy') {
        alerts.push({
          id: `${service}-unhealthy`,
          type: 'error',
          message: `${service} service is unhealthy`,
          timestamp: new Date().toISOString()
        });
      }
    });
    
    // Add new alerts
    alerts.forEach(alert => {
      const exists = this.metrics.alerts.find(a => a.id === alert.id);
      if (!exists) {
        this.metrics.alerts.unshift(alert);
        this.io.emit('new-alert', alert);
      }
    });
    
    // Clean up old alerts (keep last 20)
    if (this.metrics.alerts.length > 20) {
      this.metrics.alerts = this.metrics.alerts.slice(0, 20);
    }
  }

  dismissAlert(alertId) {
    this.metrics.alerts = this.metrics.alerts.filter(alert => alert.id !== alertId);
    this.io.emit('alert-dismissed', alertId);
  }

  broadcastMetrics() {
    const summary = this.getMetricsSummary();
    this.io.emit('metrics-update', summary);
  }

  getMetricsSummary() {
    return {
      messageCount: this.metrics.messageCount,
      successCount: this.metrics.successCount,
      errorCount: this.metrics.errorCount,
      avgResponseTime: Math.round(this.metrics.avgResponseTime),
      lastActivity: this.metrics.lastActivity,
      uptimeMs: Date.now() - this.metrics.uptime,
      errorRate: this.metrics.errorRate,
      successRate: this.metrics.successRate,
      recentMessages: this.metrics.recentMessages.slice(0, 10),
      performanceHistory: this.metrics.performanceHistory.slice(0, 20),
      errorHistory: this.metrics.errorHistory.slice(0, 10),
      alerts: this.metrics.alerts,
      services: this.metrics.services,
      timestamp: new Date().toISOString()
    };
  }

  getRecentLogs(logDir, limit = 100) {
    try {
      if (!fs.existsSync(logDir)) {
        return [];
      }
      
      const logFiles = fs.readdirSync(logDir)
        .filter(file => file.endsWith('.log'))
        .sort((a, b) => b.localeCompare(a)) // Most recent first
        .slice(0, 3); // Last 3 log files
      
      let logs = [];
      
      for (const logFile of logFiles) {
        const logPath = path.join(logDir, logFile);
        const content = fs.readFileSync(logPath, 'utf8');
        const lines = content.split('\n')
          .filter(line => line.trim())
          .map(line => {
            try {
              const match = line.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)\s+\[(\w+)\]\s+(.*?):(.*)$/);
              if (match) {
                return {
                  timestamp: match[1],
                  level: match[2],
                  source: match[3],
                  message: match[4].trim(),
                  file: logFile
                };
              }
              return { raw: line, file: logFile };
            } catch (e) {
              return { raw: line, file: logFile };
            }
          })
          .slice(-limit); // Last N lines from each file
        
        logs.push(...lines);
      }
      
      return logs
        .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
        .slice(0, limit);
        
    } catch (error) {
      console.error('Error reading logs:', error);
      return [];
    }
  }

  start() {
    this.server.listen(this.port, () => {
      console.log('📊 Monitoring Dashboard Started');
      console.log('=' .repeat(50));
      console.log(`📍 Dashboard URL: http://localhost:${this.port}`);
      console.log(`🔄 Health checks every ${this.config.monitoring.healthCheckInterval / 1000}s`);
      console.log(`📊 Metrics updates every ${this.config.monitoring.metricsInterval / 1000}s`);
      console.log(`🎯 Monitoring endpoints:`);
      console.log(`   Cloud Bridge: ${this.config.endpoints.cloudBridge}`);
      console.log(`   Local Server: ${this.config.endpoints.localServer}`);
      console.log(`📅 Started at: ${new Date().toISOString()}`);
      console.log('=' .repeat(50));
      console.log('🚀 Dashboard ready for monitoring!');
      console.log('');
    });
  }
}

// Start the monitoring dashboard if run directly
if (require.main === module) {
  const dashboard = new MonitoringDashboard();
  dashboard.start();
  
  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down monitoring dashboard...');
    process.exit(0);
  });
}

module.exports = { MonitoringDashboard };