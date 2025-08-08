/**
 * Comprehensive Health Check Script
 * Monitors and reports on the health of all system components
 */

const axios = require('axios');
const chalk = require('chalk');
const cron = require('node-cron');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

class HealthCheckMonitor {
  constructor() {
    this.config = {
      endpoints: {
        cloudBridge: process.env.CLOUD_BRIDGE_URL || 'http://localhost:3000',
        localServer: process.env.LOCAL_SERVER_URL || 'http://localhost:3001',
        monitoring: process.env.MONITOR_PORT ? `http://localhost:${process.env.MONITOR_PORT}` : 'http://localhost:3333'
      },
      timeout: 10000,
      retryAttempts: 3,
      retryDelay: 2000,
      alertThresholds: {
        responseTime: 5000, // 5 seconds
        errorRate: 0.1, // 10%
        consecutiveFailures: 3
      },
      monitoring: {
        interval: '*/2 * * * *', // Every 2 minutes
        logRetentionDays: 7,
        alertCooldown: 300000 // 5 minutes
      },
      notifications: {
        enabled: process.env.HEALTH_NOTIFICATIONS === 'true',
        email: {
          host: process.env.SMTP_HOST,
          port: process.env.SMTP_PORT || 587,
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
          from: process.env.ALERT_FROM_EMAIL,
          to: process.env.ALERT_TO_EMAIL
        }
      }
    };
    
    this.state = {
      lastCheck: null,
      consecutiveFailures: {},
      lastAlert: {},
      healthHistory: [],
      isRunning: false
    };
    
    this.logDir = path.join(__dirname, '../logs/health-checks');
    this.ensureLogDirectory();
  }

  ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  async start(options = {}) {
    console.log(chalk.blue.bold('\n🏥 Health Check Monitor Starting'));
    console.log(chalk.gray('═'.repeat(50)));
    
    if (options.continuous) {
      console.log(chalk.yellow('📅 Starting continuous monitoring...'));
      this.startContinuousMonitoring();
    } else {
      console.log(chalk.yellow('🔍 Running one-time health check...'));
      await this.runHealthCheck();
    }
  }

  startContinuousMonitoring() {
    if (this.state.isRunning) {
      console.log(chalk.yellow('⚠️  Monitoring already running'));
      return;
    }
    
    this.state.isRunning = true;
    
    // Schedule health checks
    cron.schedule(this.config.monitoring.interval, async () => {
      await this.runHealthCheck();
    });
    
    // Schedule log cleanup
    cron.schedule('0 2 * * *', () => { // Daily at 2 AM
      this.cleanupOldLogs();
    });
    
    console.log(chalk.green('✅ Continuous monitoring started'));
    console.log(chalk.gray(`   Check interval: ${this.config.monitoring.interval}`));
    console.log(chalk.gray(`   Log retention: ${this.config.monitoring.logRetentionDays} days`));
    
    // Initial health check
    setTimeout(() => this.runHealthCheck(), 1000);
    
    // Keep the process running
    process.on('SIGINT', () => {
      console.log(chalk.yellow('\n🛑 Stopping health check monitor...'));
      this.state.isRunning = false;
      process.exit(0);
    });
  }

  async runHealthCheck() {
    const checkId = `check-${Date.now()}`;
    const startTime = Date.now();
    
    console.log(chalk.blue(`\n🔍 Health Check ${checkId} - ${new Date().toISOString()}`));
    
    const results = await this.checkAllServices();
    const duration = Date.now() - startTime;
    
    // Process results
    const summary = this.processHealthResults(results, checkId);
    
    // Log results
    await this.logHealthResults(checkId, results, summary, duration);
    
    // Check for alerts
    await this.checkAndSendAlerts(results, summary);
    
    // Display results
    this.displayHealthResults(results, summary, duration);
    
    this.state.lastCheck = {
      id: checkId,
      timestamp: new Date().toISOString(),
      results: results,
      summary: summary,
      duration: duration
    };
    
    return { results, summary, duration };
  }

  async checkAllServices() {
    const services = [
      {
        name: 'Cloud Bridge',
        type: 'service',
        checks: [
          { name: 'Health', url: `${this.config.endpoints.cloudBridge}/health`, critical: true },
          { name: 'Status', url: `${this.config.endpoints.cloudBridge}/status`, critical: false },
          { name: 'Root', url: `${this.config.endpoints.cloudBridge}/`, critical: false }
        ]
      },
      {
        name: 'Local Server',
        type: 'service', 
        checks: [
          { name: 'Health', url: `${this.config.endpoints.localServer}/health`, critical: true },
          { name: 'Root', url: `${this.config.endpoints.localServer}/`, critical: false }
        ]
      },
      {
        name: 'Monitoring Dashboard',
        type: 'monitoring',
        checks: [
          { name: 'Health', url: `${this.config.endpoints.monitoring}/api/health`, critical: false }
        ]
      }
    ];
    
    const allResults = [];
    
    for (const service of services) {
      console.log(chalk.gray(`   Checking ${service.name}...`));
      
      const serviceResults = {
        serviceName: service.name,
        serviceType: service.type,
        checks: [],
        overallStatus: 'unknown',
        criticalIssues: 0,
        warnings: 0
      };
      
      for (const check of service.checks) {
        const checkResult = await this.performHealthCheck(check);
        serviceResults.checks.push(checkResult);
        
        if (!checkResult.healthy) {
          if (check.critical) {
            serviceResults.criticalIssues++;
          } else {
            serviceResults.warnings++;
          }
        }
      }
      
      // Determine overall service status
      if (serviceResults.criticalIssues > 0) {
        serviceResults.overallStatus = 'critical';
      } else if (serviceResults.warnings > 0) {
        serviceResults.overallStatus = 'warning';
      } else {
        serviceResults.overallStatus = 'healthy';
      }
      
      allResults.push(serviceResults);
    }
    
    return allResults;
  }

  async performHealthCheck(check) {
    const checkStart = Date.now();
    
    try {
      const response = await this.makeHealthRequest(check.url);
      const responseTime = Date.now() - checkStart;
      
      const isHealthy = response.status === 200;
      const isSlowResponse = responseTime > this.config.alertThresholds.responseTime;
      
      return {
        checkName: check.name,
        url: check.url,
        critical: check.critical,
        healthy: isHealthy && !isSlowResponse,
        status: response.status,
        responseTime: responseTime,
        slowResponse: isSlowResponse,
        data: response.data || null,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      const responseTime = Date.now() - checkStart;
      
      return {
        checkName: check.name,
        url: check.url,
        critical: check.critical,
        healthy: false,
        error: error.message,
        responseTime: responseTime,
        timestamp: new Date().toISOString()
      };
    }
  }

  async makeHealthRequest(url) {
    for (let attempt = 1; attempt <= this.config.retryAttempts; attempt++) {
      try {
        const response = await axios.get(url, {
          timeout: this.config.timeout,
          headers: {
            'User-Agent': 'Health-Check-Monitor/1.0'
          },
          validateStatus: (status) => status < 500 // Don't retry on client errors
        });
        
        return response;
        
      } catch (error) {
        if (attempt === this.config.retryAttempts) {
          throw error;
        }
        
        // Wait before retry
        await this.sleep(this.config.retryDelay * attempt);
      }
    }
  }

  processHealthResults(results, checkId) {
    const summary = {
      checkId: checkId,
      timestamp: new Date().toISOString(),
      totalServices: results.length,
      healthyServices: 0,
      criticalServices: 0,
      warningServices: 0,
      totalChecks: 0,
      healthyChecks: 0,
      failedChecks: 0,
      averageResponseTime: 0,
      slowResponses: 0,
      overallStatus: 'unknown'
    };
    
    let totalResponseTime = 0;
    let responseCount = 0;
    
    results.forEach(service => {
      summary.totalChecks += service.checks.length;
      
      service.checks.forEach(check => {
        if (check.healthy) {
          summary.healthyChecks++;
        } else {
          summary.failedChecks++;
        }
        
        if (check.responseTime) {
          totalResponseTime += check.responseTime;
          responseCount++;
          
          if (check.slowResponse) {
            summary.slowResponses++;
          }
        }
      });
      
      switch (service.overallStatus) {
        case 'healthy':
          summary.healthyServices++;
          break;
        case 'critical':
          summary.criticalServices++;
          break;
        case 'warning':
          summary.warningServices++;
          break;
      }
    });
    
    summary.averageResponseTime = responseCount > 0 ? 
      Math.round(totalResponseTime / responseCount) : 0;
    
    // Determine overall system status
    if (summary.criticalServices > 0) {
      summary.overallStatus = 'critical';
    } else if (summary.warningServices > 0 || summary.slowResponses > 0) {
      summary.overallStatus = 'warning';
    } else {
      summary.overallStatus = 'healthy';
    }
    
    return summary;
  }

  async logHealthResults(checkId, results, summary, duration) {
    const logEntry = {
      checkId: checkId,
      timestamp: new Date().toISOString(),
      duration: duration,
      summary: summary,
      results: results
    };
    
    // Write to daily log file
    const logDate = new Date().toISOString().split('T')[0];
    const logFile = path.join(this.logDir, `health-${logDate}.log`);
    
    const logLine = JSON.stringify(logEntry) + '\n';
    fs.appendFileSync(logFile, logLine);
    
    // Add to in-memory history (keep last 100 checks)
    this.state.healthHistory.unshift(logEntry);
    if (this.state.healthHistory.length > 100) {
      this.state.healthHistory = this.state.healthHistory.slice(0, 100);
    }
  }

  async checkAndSendAlerts(results, summary) {
    const alertsToSend = [];
    
    // Check for critical service failures
    results.forEach(service => {
      if (service.overallStatus === 'critical') {
        // Track consecutive failures
        const serviceKey = service.serviceName;
        this.state.consecutiveFailures[serviceKey] = 
          (this.state.consecutiveFailures[serviceKey] || 0) + 1;
        
        if (this.state.consecutiveFailures[serviceKey] >= this.config.alertThresholds.consecutiveFailures) {
          alertsToSend.push({
            type: 'critical_service_failure',
            service: service.serviceName,
            consecutiveFailures: this.state.consecutiveFailures[serviceKey],
            details: service.checks.filter(c => !c.healthy).map(c => c.checkName).join(', ')
          });
        }
      } else {
        // Reset consecutive failures counter
        this.state.consecutiveFailures[service.serviceName] = 0;
      }
    });
    
    // Check for performance issues
    if (summary.slowResponses > 0) {
      alertsToSend.push({
        type: 'performance_degradation',
        slowResponses: summary.slowResponses,
        averageResponseTime: summary.averageResponseTime,
        threshold: this.config.alertThresholds.responseTime
      });
    }
    
    // Check for overall system health
    if (summary.overallStatus === 'critical') {
      alertsToSend.push({
        type: 'system_critical',
        criticalServices: summary.criticalServices,
        failedChecks: summary.failedChecks,
        totalChecks: summary.totalChecks
      });
    }
    
    // Send alerts (with cooldown)
    for (const alert of alertsToSend) {
      await this.sendAlert(alert);
    }
  }

  async sendAlert(alert) {
    const alertKey = `${alert.type}-${alert.service || 'system'}`;
    const now = Date.now();
    
    // Check cooldown
    if (this.state.lastAlert[alertKey] && 
        (now - this.state.lastAlert[alertKey]) < this.config.monitoring.alertCooldown) {
      return; // Still in cooldown period
    }
    
    console.log(chalk.red(`\n🚨 ALERT: ${alert.type}`));
    console.log(chalk.red(`   Details: ${JSON.stringify(alert, null, 2)}`));
    
    // Send email notification if configured
    if (this.config.notifications.enabled) {
      try {
        await this.sendEmailAlert(alert);
        console.log(chalk.green('   📧 Email alert sent'));
      } catch (error) {
        console.log(chalk.yellow(`   📧 Failed to send email: ${error.message}`));
      }
    }
    
    // Record alert timestamp
    this.state.lastAlert[alertKey] = now;
  }

  async sendEmailAlert(alert) {
    if (!this.config.notifications.email.host || !this.config.notifications.email.to) {
      throw new Error('Email configuration incomplete');
    }
    
    const transporter = nodemailer.createTransporter({
      host: this.config.notifications.email.host,
      port: this.config.notifications.email.port,
      secure: this.config.notifications.email.port === 465,
      auth: {
        user: this.config.notifications.email.user,
        pass: this.config.notifications.email.pass
      }
    });
    
    const subject = `🚨 Climbing Chatbot Alert: ${alert.type}`;
    const text = `
Health Check Alert

Alert Type: ${alert.type}
Timestamp: ${new Date().toISOString()}
Details: ${JSON.stringify(alert, null, 2)}

Please check the system status and take appropriate action.

---
Climbing Chatbot Health Monitor
`;
    
    await transporter.sendMail({
      from: this.config.notifications.email.from,
      to: this.config.notifications.email.to,
      subject: subject,
      text: text
    });
  }

  displayHealthResults(results, summary, duration) {
    console.log(chalk.blue('\n📊 Health Check Results'));
    console.log(chalk.gray(`   Duration: ${duration}ms`));
    console.log(chalk.gray(`   Overall Status: ${this.getStatusColor(summary.overallStatus)(summary.overallStatus.toUpperCase())}`));
    
    // Service breakdown
    results.forEach(service => {
      const statusColor = this.getStatusColor(service.overallStatus);
      const statusIcon = this.getStatusIcon(service.overallStatus);
      
      console.log(`\n${statusIcon} ${statusColor(service.serviceName)} (${service.overallStatus})`);
      
      service.checks.forEach(check => {
        const checkIcon = check.healthy ? '  ✅' : '  ❌';
        const checkColor = check.healthy ? chalk.green : chalk.red;
        const responseTimeColor = check.slowResponse ? chalk.yellow : chalk.gray;
        
        console.log(`${checkIcon} ${checkColor(check.checkName)} - ${responseTimeColor(check.responseTime + 'ms')}`);
        
        if (!check.healthy && check.error) {
          console.log(chalk.red(`     Error: ${check.error}`));
        }
      });
    });
    
    // Summary statistics
    console.log(chalk.blue('\n📈 Summary Statistics:'));
    console.log(chalk.gray(`   Services: ${summary.healthyServices}/${summary.totalServices} healthy`));
    console.log(chalk.gray(`   Checks: ${summary.healthyChecks}/${summary.totalChecks} passed`));
    console.log(chalk.gray(`   Avg Response Time: ${summary.averageResponseTime}ms`));
    if (summary.slowResponses > 0) {
      console.log(chalk.yellow(`   Slow Responses: ${summary.slowResponses}`));
    }
  }

  getStatusColor(status) {
    switch (status) {
      case 'healthy': return chalk.green;
      case 'warning': return chalk.yellow;
      case 'critical': return chalk.red;
      default: return chalk.gray;
    }
  }

  getStatusIcon(status) {
    switch (status) {
      case 'healthy': return '🟢';
      case 'warning': return '🟡';
      case 'critical': return '🔴';
      default: return '⚪';
    }
  }

  cleanupOldLogs() {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.config.monitoring.logRetentionDays);
    
    try {
      const files = fs.readdirSync(this.logDir);
      let cleanedCount = 0;
      
      files.forEach(file => {
        const filePath = path.join(this.logDir, file);
        const stats = fs.statSync(filePath);
        
        if (stats.mtime < cutoffDate) {
          fs.unlinkSync(filePath);
          cleanedCount++;
        }
      });
      
      if (cleanedCount > 0) {
        console.log(chalk.gray(`🧹 Cleaned up ${cleanedCount} old log files`));
      }
      
    } catch (error) {
      console.error(chalk.red(`Failed to cleanup logs: ${error.message}`));
    }
  }

  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // API methods for external access
  getHealthHistory(limit = 10) {
    return this.state.healthHistory.slice(0, limit);
  }

  getLastCheck() {
    return this.state.lastCheck;
  }

  getCurrentState() {
    return {
      isRunning: this.state.isRunning,
      lastCheck: this.state.lastCheck,
      consecutiveFailures: { ...this.state.consecutiveFailures },
      healthHistoryCount: this.state.healthHistory.length
    };
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const continuous = args.includes('--continuous') || args.includes('-c');
  const verbose = args.includes('--verbose') || args.includes('-v');
  
  if (verbose) {
    process.env.DEBUG = 'true';
  }
  
  const monitor = new HealthCheckMonitor();
  
  monitor.start({ continuous })
    .catch(error => {
      console.error(chalk.red('Health check error:'), error);
      process.exit(1);
    });
}

module.exports = { HealthCheckMonitor };