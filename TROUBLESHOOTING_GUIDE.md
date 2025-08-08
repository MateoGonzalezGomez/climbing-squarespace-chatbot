# Climbing Chatbot - Troubleshooting Guide

This comprehensive guide will help you diagnose and resolve common issues with the climbing chatbot system. The system consists of three main components: Squarespace Widget, Cloud Bridge, and Local Server.

## Table of Contents

- [Quick Diagnostics](#quick-diagnostics)
- [Common Issues](#common-issues)
- [Component-Specific Issues](#component-specific-issues)
- [Performance Issues](#performance-issues)
- [Connectivity Problems](#connectivity-problems)
- [Error Messages Reference](#error-messages-reference)
- [Monitoring and Logging](#monitoring-and-logging)
- [Advanced Troubleshooting](#advanced-troubleshooting)

---

## Quick Diagnostics

### Health Check Commands
```bash
# Quick health check of all services
cd testing
node scripts/health-check-all.js

# Comprehensive integration verification
node scripts/verify-integration.js

# Start monitoring dashboard for real-time diagnostics
npm run monitor
```

### Service Status Check
1. **Cloud Bridge**: Visit `http://localhost:3000/health`
2. **Local Server**: Visit `http://localhost:3001/health`
3. **Monitoring Dashboard**: Visit `http://localhost:3333`

### Quick System Test
```bash
# Send a test message through the complete pipeline
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Test message","userId":"troubleshoot","timestamp":"2024-01-01T00:00:00Z"}'
```

---

## Common Issues

### 1. Services Won't Start

**Symptoms:**
- Error messages when running `npm start`
- Ports already in use
- Connection refused errors

**Solutions:**

**A. Port Conflicts**
```bash
# Check what's using the ports
netstat -tulpn | grep :3000
netstat -tulpn | grep :3001

# Kill processes using the ports (Windows)
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Kill processes using the ports (Linux/Mac)
lsof -ti:3000 | xargs kill -9
lsof -ti:3001 | xargs kill -9
```

**B. Missing Dependencies**
```bash
# Install dependencies for each component
cd cloud-bridge && npm install
cd ../local-server && npm install
cd ../testing && npm install
```

**C. Environment Configuration**
```bash
# Check if .env files exist
ls cloud-bridge/.env
ls local-server/.env
ls testing/.env

# Run setup script to create missing configuration
cd testing
node scripts/setup-all.js
```

### 2. Messages Not Reaching Local Server

**Symptoms:**
- Widget shows "technical difficulties" 
- Cloud bridge returns `partial_success` status
- No response from local server

**Diagnosis Steps:**

1. **Check Local Server Health**
```bash
curl http://localhost:3001/health
```

2. **Check Tunnel Connection**
```bash
curl http://localhost:3000/status
# Look for tunnel information in response
```

3. **Test Direct Local Server**
```bash
curl -X POST http://localhost:3001/api/message \
  -H "Content-Type: application/json" \
  -d '{"message":"Direct test","userId":"test"}'
```

**Solutions:**

**A. Local Server Not Running**
```bash
cd local-server
npm start
```

**B. Tunnel Not Configured**
```bash
# Start ngrok tunnel
cd local-server
npm run tunnel

# Or start with custom port
ngrok http 3001
```

**C. Tunnel URL Not Updated**
```bash
# Check if tunnel URL file exists
cat local-server/logs/tunnel-url.txt

# Restart cloud bridge to pick up new tunnel URL
cd cloud-bridge
npm start
```

### 3. Widget Not Loading on Squarespace

**Symptoms:**
- Chat widget doesn't appear
- JavaScript errors in browser console
- CORS errors

**Solutions:**

**A. CORS Configuration**
Check that cloud bridge allows Squarespace origins:
```javascript
// In cloud-bridge/index.js, verify CORS settings
app.use(cors({
  origin: ['https://*.squarespace.com', 'https://*.sqsp.com'],
  credentials: true
}));
```

**B. Widget Integration**
Verify widget code is properly embedded:
```html
<!-- Ensure all three files are included -->
<link rel="stylesheet" href="path/to/chat-widget.css">
<!-- Widget HTML structure -->
<script src="path/to/chat-client.js"></script>
```

**C. API Endpoint Configuration**
Check widget configuration:
```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-cloud-bridge-url.herokuapp.com/chat',
  // Other configuration...
};
```

---

## Component-Specific Issues

### Cloud Bridge Issues

#### High Response Times
**Symptoms:** Slow responses, timeouts

**Diagnosis:**
```bash
# Check cloud bridge performance
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:3000/health

# Create curl-format.txt:
echo "time_namelookup:  %{time_namelookup}\ntime_connect:     %{time_connect}\ntime_appconnect:  %{time_appconnect}\ntime_pretransfer: %{time_pretransfer}\ntime_redirect:    %{time_redirect}\ntime_starttransfer: %{time_starttransfer}\ntime_total:       %{time_total}\n" > curl-format.txt
```

**Solutions:**
1. **Check System Resources**
```bash
# Monitor CPU and memory usage
top -p $(pgrep -f "node.*cloud-bridge")
```

2. **Optimize Tunnel Settings**
```bash
# Reduce tunnel health check frequency
# Edit cloud-bridge/index.js
startHealthMonitoring(120000); // 2 minutes instead of 1
```

#### Memory Leaks
**Symptoms:** Increasing memory usage over time

**Solutions:**
1. **Monitor Memory Usage**
```bash
# Add to cloud-bridge startup
NODE_OPTIONS="--max-old-space-size=512" npm start
```

2. **Check for Unclosed Connections**
```javascript
// Add connection pooling
const axios = require('axios');
const agent = new require('http').Agent({
  keepAlive: true,
  maxSockets: 50
});
```

### Local Server Issues

#### Database Connection Errors
**Symptoms:** Server starts but can't process messages

**Solutions:**
1. **Check File Permissions**
```bash
# Ensure logs directory is writable
chmod 755 local-server/logs
```

2. **Clear Temporary Files**
```bash
# Clean up any corrupted temporary files
rm -f local-server/logs/*.tmp
```

#### Process Crashes
**Symptoms:** Server stops unexpectedly

**Solutions:**
1. **Add Process Manager**
```bash
# Install PM2 for process management
npm install -g pm2

# Start with PM2
cd local-server
pm2 start server.js --name climbing-local-server
pm2 logs climbing-local-server
```

2. **Check Error Logs**
```bash
# View recent errors
tail -f local-server/logs/error.log
```

### Widget Issues

#### JavaScript Errors
**Common Errors and Solutions:**

1. **"Cannot read property of undefined"**
```javascript
// Add null checks
if (window.ClimbingChat && window.ClimbingChat.config) {
  // Safe to use config
}
```

2. **CORS Policy Errors**
```javascript
// Ensure proper headers are set
const response = await fetch(apiEndpoint, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  credentials: 'include'  // Include if needed
});
```

3. **Timeout Errors**
```javascript
// Increase timeout for slow connections
const CONFIG = {
  timeout: 30000, // 30 seconds
  retryAttempts: 3
};
```

---

## Performance Issues

### High Latency

**Diagnosis Steps:**
1. **Measure Component Response Times**
```bash
cd testing
npm test -- --testNamePattern="Response Time"
```

2. **Check Network Path**
```bash
# Test each hop in the pipeline
curl -w "%{time_total}\n" -o /dev/null -s http://localhost:3000/health
curl -w "%{time_total}\n" -o /dev/null -s http://localhost:3001/health
```

**Solutions:**
1. **Optimize Tunnel Performance**
```bash
# Use ngrok premium for better performance
ngrok http 3001 --region us --hostname your-custom-hostname.ngrok.io
```

2. **Enable Response Caching**
```javascript
// Add response caching to cloud bridge
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 300 }); // 5 minutes

// Cache health check responses
app.get('/health', (req, res) => {
  const cacheKey = 'health-status';
  let status = cache.get(cacheKey);
  
  if (!status) {
    status = generateHealthStatus();
    cache.set(cacheKey, status);
  }
  
  res.json(status);
});
```

### Memory Usage

**Monitoring Commands:**
```bash
# Check memory usage per component
ps aux | grep "node.*cloud-bridge"
ps aux | grep "node.*local-server"

# Detailed memory analysis
node --inspect cloud-bridge/index.js
# Then connect Chrome DevTools to memory profiler
```

**Solutions:**
1. **Limit Message History**
```javascript
// In widget, limit stored messages
const MAX_MESSAGES = 50;
messageHistory = messageHistory.slice(0, MAX_MESSAGES);
```

2. **Implement Message Cleanup**
```javascript
// Clean up old messages periodically
setInterval(() => {
  cleanupOldMessages();
}, 300000); // Every 5 minutes
```

### Connection Pool Exhaustion

**Symptoms:** "ECONNRESET" or "socket hang up" errors

**Solutions:**
```javascript
// Configure connection pooling
const http = require('http');
const agent = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 1000,
  maxSockets: 256,
  maxFreeSockets: 256,
  timeout: 60000,
  freeSocketTimeout: 30000
});

// Use agent in axios requests
axios.defaults.httpAgent = agent;
```

---

## Connectivity Problems

### Tunnel Issues

#### Ngrok Tunnel Not Starting
**Error Messages:**
- "ngrok not found"
- "Authentication failed"
- "Tunnel registration failed"

**Solutions:**
1. **Install/Update Ngrok**
```bash
# Install ngrok
npm install -g ngrok

# Or download from https://ngrok.com/download
# Add to PATH
```

2. **Authentication Setup**
```bash
# Get auth token from ngrok dashboard
ngrok authtoken YOUR_AUTH_TOKEN
```

3. **Alternative Tunnel Services**
```bash
# Use localtunnel as alternative
npm install -g localtunnel
lt --port 3001 --subdomain climbing-chatbot
```

#### Tunnel URL Changes Frequently
**Solutions:**
1. **Use Ngrok Premium**
- Provides stable URLs
- Custom subdomains

2. **Implement Dynamic URL Updates**
```javascript
// Auto-update cloud bridge with new tunnel URL
const chokidar = require('chokidar');

chokidar.watch('local-server/logs/tunnel-url.txt')
  .on('change', async () => {
    console.log('Tunnel URL changed, updating configuration...');
    await updateTunnelConfiguration();
  });
```

### Network Timeout Issues

**Diagnosis:**
```bash
# Test network connectivity
ping google.com
traceroute google.com  # Linux/Mac
tracert google.com     # Windows

# Test specific endpoints
curl -v --connect-timeout 10 http://localhost:3000/health
```

**Solutions:**
1. **Increase Timeout Values**
```javascript
// In all axios configurations
const axiosConfig = {
  timeout: 30000,  // 30 seconds
  retry: 3,
  retryDelay: 2000
};
```

2. **Implement Exponential Backoff**
```javascript
async function retryWithBackoff(fn, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await sleep(Math.pow(2, i) * 1000);
    }
  }
}
```

---

## Error Messages Reference

### Cloud Bridge Errors

| Error Message | Cause | Solution |
|---------------|-------|----------|
| "No tunnel URL available" | Tunnel not started or configured | Start ngrok tunnel, check TUNNEL_URL env var |
| "Failed to forward request" | Local server unreachable | Check local server status, restart tunnel |
| "Tunnel health check failed" | Tunnel connection lost | Restart tunnel, check network connectivity |
| "Request timeout" | Slow response or network issues | Increase timeout, check system performance |

### Local Server Errors

| Error Message | Cause | Solution |
|---------------|-------|----------|
| "Missing required field: message" | Invalid request format | Check request body structure |
| "Port already in use" | Another process using port 3001 | Kill conflicting process, use different port |
| "Cannot write to logs directory" | Permission issues | Fix directory permissions |
| "Internal server error" | Unexpected application error | Check server logs, restart service |

### Widget Errors

| Error Message | Cause | Solution |
|---------------|-------|----------|
| "Failed to fetch" | CORS or network error | Check CORS settings, verify API endpoint |
| "Network error" | Internet connectivity | Check internet connection |
| "Request timed out" | Slow API response | Increase timeout in widget config |
| "Chat service is temporarily unavailable" | API endpoint down | Check cloud bridge status |

---

## Monitoring and Logging

### Enable Debug Logging

**Cloud Bridge:**
```bash
cd cloud-bridge
DEBUG=* npm start
```

**Local Server:**
```bash
cd local-server
NODE_ENV=development npm start
```

**Testing:**
```bash
cd testing
DEBUG_TESTS=true npm test
```

### Log File Locations

- **Cloud Bridge**: `cloud-bridge/logs/`
- **Local Server**: `local-server/logs/`
- **Health Checks**: `testing/logs/health-checks/`
- **Test Results**: `testing/logs/`

### Monitoring Dashboard

**Start Monitoring:**
```bash
cd testing
npm run monitor
```

**Access Dashboard:**
- URL: `http://localhost:3333`
- Real-time metrics and health status
- Test message functionality
- System logs viewer

### Performance Monitoring

**Add Custom Metrics:**
```javascript
// Add to any component
const performanceTracker = {
  start: Date.now(),
  track: function(operation) {
    const duration = Date.now() - this.start;
    console.log(`${operation} took ${duration}ms`);
    return duration;
  }
};
```

---

## Advanced Troubleshooting

### Memory Leak Detection

```bash
# Use Node.js built-in inspector
node --inspect --inspect-brk cloud-bridge/index.js

# Generate heap dumps
kill -USR2 <process_id>
```

### Network Packet Analysis

```bash
# Monitor network traffic (Linux/Mac)
sudo tcpdump -i lo port 3000
sudo tcpdump -i lo port 3001

# Windows equivalent
netsh trace start capture=yes tracefile=network.etl provider=Microsoft-Windows-TCPIP
```

### Database/Storage Issues

```bash
# Check disk space
df -h  # Linux/Mac
dir    # Windows

# Check file system permissions
ls -la local-server/logs/
ls -la cloud-bridge/logs/

# Clean up old log files
find . -name "*.log" -type f -mtime +7 -delete
```

### Performance Profiling

```javascript
// Add to application startup
if (process.env.NODE_ENV === 'development') {
  const v8Profiler = require('v8-profiler-next');
  const title = 'climbing-chatbot-profile';
  
  v8Profiler.startProfiling(title, true);
  
  setTimeout(() => {
    const profile = v8Profiler.stopProfiling(title);
    profile.export(function(error, result) {
      fs.writeFileSync('./profile.cpuprofile', result);
      profile.delete();
      console.log('CPU profile saved to profile.cpuprofile');
    });
  }, 30000); // Profile for 30 seconds
}
```

### Load Testing Issues

```bash
# Run load tests to identify bottlenecks
cd testing
npm run test:load

# Monitor system during load test
# Terminal 1: Run load test
# Terminal 2: Monitor resources
watch -n 1 'ps aux | grep node | grep -v grep'
```

---

## Emergency Procedures

### Complete System Reset

```bash
# 1. Stop all services
pkill -f "node.*cloud-bridge"
pkill -f "node.*local-server"
pkill -f "ngrok"

# 2. Clean up processes
ps aux | grep node
# Kill any remaining Node.js processes

# 3. Clean temporary files
rm -f cloud-bridge/logs/*.tmp
rm -f local-server/logs/*.tmp
rm -f local-server/logs/tunnel-url.txt

# 4. Restart services
cd local-server && npm start &
cd cloud-bridge && npm start &
cd local-server && npm run tunnel &

# 5. Verify system health
cd testing && node scripts/health-check-all.js
```

### Rollback Procedures

```bash
# If issues after update, rollback to previous version
git log --oneline -10
git checkout <previous-working-commit>

# Rebuild and restart
npm run setup
npm start
```

### Data Recovery

```bash
# Backup important logs before cleanup
mkdir backup-$(date +%Y%m%d)
cp -r */logs backup-$(date +%Y%m%d)/

# Recover from backup
cp -r backup-YYYYMMDD/logs/* ./current-logs/
```

---

## Getting Help

### Collecting Debug Information

Before seeking help, collect this information:

```bash
# System information
echo "OS: $(uname -a)"
echo "Node.js: $(node --version)"
echo "NPM: $(npm --version)"

# Service status
curl -s http://localhost:3000/health || echo "Cloud Bridge: DOWN"
curl -s http://localhost:3001/health || echo "Local Server: DOWN"

# Recent logs
tail -50 cloud-bridge/logs/latest.log
tail -50 local-server/logs/latest.log

# Process information
ps aux | grep node
netstat -tulpn | grep -E ":300[01]"
```

### Creating Support Package

```bash
cd testing
node scripts/create-support-package.js
# This will create a zip file with logs, configuration, and system info
```

### Common Solutions Checklist

Before asking for help, verify:

- [ ] All services are running (`npm start` in each directory)
- [ ] Ports 3000 and 3001 are available
- [ ] Dependencies are installed (`npm install` in each directory)
- [ ] Tunnel is active (ngrok or alternative)
- [ ] Configuration files exist (`.env` files)
- [ ] Network connectivity is working
- [ ] No firewall blocking connections
- [ ] Browser allows the widget domain
- [ ] CORS settings include your domain

---

## Conclusion

This troubleshooting guide covers the most common issues you might encounter. For persistent problems:

1. Enable debug logging
2. Use the monitoring dashboard
3. Run the integration verification script
4. Check the specific error messages against this guide
5. Collect debug information before seeking help

The system is designed to be resilient, but like any distributed system, issues can occur. Most problems can be resolved by following the systematic approach outlined in this guide.

For additional help, refer to:
- Component README files
- Setup documentation
- Integration verification results
- Health check reports