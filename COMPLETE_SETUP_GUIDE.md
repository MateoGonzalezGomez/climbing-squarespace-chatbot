# Climbing Chatbot - Complete Setup Guide

This comprehensive guide will walk you through the complete setup process for the climbing chatbot system, from initial installation to production deployment and testing.

## Table of Contents

- [System Overview](#system-overview)
- [Prerequisites](#prerequisites)
- [Quick Setup (Automated)](#quick-setup-automated)
- [Manual Setup](#manual-setup)
- [Testing and Verification](#testing-and-verification)
- [Production Deployment](#production-deployment)
- [Monitoring and Maintenance](#monitoring-and-maintenance)
- [Troubleshooting](#troubleshooting)

---

## System Overview

The climbing chatbot system consists of three main components:

```
[Squarespace Widget] → [Cloud Bridge] → [Local Server]
                           ↓
                    [Monitoring Dashboard]
```

### Architecture Components

1. **Squarespace Widget** (`squarespace-widget/`)
   - Frontend chat interface
   - Embedded in Squarespace site
   - Handles user interactions

2. **Cloud Bridge** (`cloud-bridge/`)
   - Hosted service (Heroku/Railway/Render)
   - Receives messages from widget
   - Routes to local server via tunnel

3. **Local Server** (`local-server/`)
   - Processes chat messages
   - Runs on your local machine
   - Accessible via ngrok tunnel

4. **Testing Suite** (`testing/`)
   - Comprehensive test coverage
   - Performance monitoring
   - Integration verification

---

## Prerequisites

### Required Software

1. **Node.js** (v16.0.0 or higher)
   ```bash
   # Check your version
   node --version
   npm --version
   
   # Download from https://nodejs.org/
   ```

2. **Git** (for version control)
   ```bash
   # Check if installed
   git --version
   
   # Download from https://git-scm.com/
   ```

3. **ngrok** (for tunneling)
   ```bash
   # Install globally
   npm install -g ngrok
   
   # Or download from https://ngrok.com/download
   ```

### Optional Tools

1. **PM2** (for process management)
   ```bash
   npm install -g pm2
   ```

2. **Visual Studio Code** (recommended editor)
   - Extensions: Node.js, Jest, REST Client

### System Requirements

- **RAM**: 4GB minimum, 8GB recommended
- **Storage**: 2GB free space
- **Network**: Stable internet connection
- **OS**: Windows 10+, macOS 10.15+, or Linux

---

## Quick Setup (Automated)

### Option 1: Full Automated Setup

```bash
# 1. Clone or navigate to project directory
cd climbing-squarespace-chatbot

# 2. Run automated setup
cd testing
npm install
node scripts/setup-all.js
```

The automated setup will:
- Check system requirements
- Install all dependencies
- Create configuration files
- Set up logging directories
- Verify system integration
- Generate documentation

### Option 2: Interactive Setup

```bash
# Run interactive setup with choices
cd testing
node scripts/setup-all.js --interactive
```

This provides options for:
- Environment selection (development/staging/production)
- Component selection
- Tunnel configuration
- Testing preferences

---

## Manual Setup

### Step 1: Project Structure Verification

Ensure your project has this structure:
```
climbing-squarespace-chatbot/
├── cloud-bridge/
│   ├── index.js
│   ├── package.json
│   └── logs/
├── local-server/
│   ├── server.js
│   ├── package.json
│   └── logs/
├── squarespace-widget/
│   ├── chat-client.js
│   ├── chat-widget.css
│   └── chat-widget.html
├── testing/
│   ├── package.json
│   ├── tests/
│   ├── monitoring/
│   └── scripts/
└── README.md
```

### Step 2: Install Dependencies

```bash
# Install dependencies for each component
cd cloud-bridge
npm install

cd ../local-server
npm install

cd ../testing
npm install
```

### Step 3: Configuration Setup

#### A. Cloud Bridge Configuration

Create `cloud-bridge/.env`:
```env
NODE_ENV=development
PORT=3000
LOCAL_SERVER_URL=http://localhost:3001
# TUNNEL_URL will be set automatically
```

#### B. Local Server Configuration

Create `local-server/.env`:
```env
NODE_ENV=development
PORT=3001
```

#### C. Testing Configuration

Create `testing/.env`:
```env
NODE_ENV=test
CLOUD_BRIDGE_URL=http://localhost:3000
LOCAL_SERVER_URL=http://localhost:3001
MONITOR_PORT=3333
DEBUG_TESTS=false
HEADLESS=true
```

### Step 4: Tunnel Setup

#### Option A: ngrok Setup

```bash
# 1. Get ngrok auth token from https://dashboard.ngrok.com/
ngrok authtoken YOUR_AUTH_TOKEN

# 2. Create ngrok configuration file
# local-server/ngrok.yml
authtoken: YOUR_AUTH_TOKEN
tunnels:
  climbing-server:
    addr: 3001
    proto: http
    bind_tls: true
```

#### Option B: Alternative Tunnel (localtunnel)

```bash
# Install localtunnel as alternative
npm install -g localtunnel

# Usage (run from local-server directory)
lt --port 3001 --subdomain climbing-chatbot
```

### Step 5: Service Startup

#### Start Services in Order

**Terminal 1 - Local Server:**
```bash
cd local-server
npm start
```

**Terminal 2 - Tunnel:**
```bash
cd local-server
npm run tunnel
# or: ngrok start climbing-server
```

**Terminal 3 - Cloud Bridge:**
```bash
cd cloud-bridge
npm start
```

**Terminal 4 - Monitoring (optional):**
```bash
cd testing
npm run monitor
```

### Step 6: Widget Integration

#### Squarespace Setup

1. **Add Code Block** in Squarespace:
   - Go to your page editor
   - Add a "Code" block
   - Insert the widget HTML

2. **Widget HTML Integration:**
```html
<!-- CSS Styles -->
<link rel="stylesheet" href="/path/to/chat-widget.css">

<!-- Widget HTML Structure -->
<div id="climbing-chat-widget" class="chat-widget">
  <button id="chat-toggle" class="chat-toggle" aria-label="Open climbing chat assistant" aria-expanded="false">
    💬
  </button>
  
  <div id="chat-container" class="chat-container" aria-hidden="true">
    <div class="chat-header">
      <h3>Climbing Assistant 🧗‍♂️</h3>
      <button id="chat-minimize" class="minimize-btn" aria-label="Minimize chat">−</button>
    </div>
    
    <div id="connection-status" class="connection-status connected">
      <div class="status-indicator"></div>
      <span class="status-text">Connected</span>
    </div>
    
    <div id="chat-messages" class="chat-messages" role="log" aria-live="polite">
      <div id="typing-indicator" class="typing-indicator" aria-hidden="true">
        <span>Assistant is typing...</span>
      </div>
    </div>
    
    <form id="chat-form" class="chat-form" role="form">
      <textarea id="chat-input" class="chat-input" placeholder="Ask about climbing techniques, routes, or gear..." maxlength="1000" aria-label="Chat message input"></textarea>
      <button id="send-button" class="send-button" type="submit" disabled aria-label="Send message">
        Send
      </button>
    </form>
  </div>
</div>

<!-- Error Modal -->
<div id="error-modal" class="modal" aria-hidden="true" role="dialog" aria-labelledby="error-title">
  <div class="modal-content">
    <h3 id="error-title">Connection Error</h3>
    <p id="error-message">Unable to connect to the climbing assistant. Please check your connection and try again.</p>
    <div class="modal-actions">
      <button class="btn modal-close" onclick="closeErrorModal()">Try Again</button>
    </div>
  </div>
</div>

<!-- Screen Reader Announcements -->
<div id="chat-announcements" aria-live="polite" aria-atomic="true" style="position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden;"></div>

<!-- Configuration Script -->
<script>
  window.CLIMBING_CHAT_CONFIG = {
    apiEndpoint: 'https://your-cloud-bridge-url.herokuapp.com/chat',
    theme: 'climbing',
    position: 'bottom-right',
    autoOpen: false,
    welcomeMessage: true,
    maxMessageLength: 1000,
    typingDelay: 1000,
    retryAttempts: 3,
    timeout: 30000
  };
</script>

<!-- Widget JavaScript -->
<script src="/path/to/chat-client.js"></script>
```

3. **Update Configuration:**
   - Replace `your-cloud-bridge-url.herokuapp.com` with your actual cloud bridge URL
   - Adjust paths to CSS and JS files
   - Customize configuration as needed

---

## Testing and Verification

### Automated Verification

```bash
# Run complete system verification
cd testing
node scripts/verify-integration.js

# Run health checks
node scripts/health-check-all.js

# Run test suites
npm test
```

### Manual Testing Checklist

#### ✅ Basic Functionality
- [ ] Local server starts without errors
- [ ] Cloud bridge starts without errors
- [ ] Tunnel connects successfully
- [ ] Widget loads on test page
- [ ] Chat toggle opens/closes widget
- [ ] Messages send and receive responses
- [ ] Error handling works (try invalid messages)

#### ✅ Integration Testing
- [ ] End-to-end message flow works
- [ ] Tunnel connectivity is stable
- [ ] CORS is properly configured
- [ ] Health endpoints respond correctly
- [ ] Status endpoints show correct information

#### ✅ Performance Testing
- [ ] Response times under 5 seconds
- [ ] Widget loads quickly
- [ ] Multiple messages handled correctly
- [ ] System stable under moderate load

#### ✅ Error Scenarios
- [ ] Graceful handling when local server is down
- [ ] Proper error messages in widget
- [ ] Recovery after network interruptions
- [ ] Timeout handling works

### Running Specific Test Suites

```bash
# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# End-to-end tests only
npm run test:e2e

# Performance tests only
npm run test:load

# All tests with coverage
npm run test:coverage
```

---

## Production Deployment

### Cloud Bridge Deployment

#### Option 1: Heroku Deployment

```bash
# 1. Install Heroku CLI
# Download from https://devcenter.heroku.com/articles/heroku-cli

# 2. Login and create app
heroku login
heroku create your-climbing-chatbot

# 3. Set environment variables
heroku config:set NODE_ENV=production
heroku config:set TUNNEL_URL=https://your-ngrok-url.ngrok.io

# 4. Deploy
cd cloud-bridge
git init
git add .
git commit -m "Initial deployment"
heroku git:remote -a your-climbing-chatbot
git push heroku main
```

#### Option 2: Railway Deployment

```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Login and deploy
railway login
cd cloud-bridge
railway init
railway up
```

#### Option 3: Render Deployment

1. Connect your GitHub repository to Render
2. Create a new Web Service
3. Set build command: `npm install`
4. Set start command: `npm start`
5. Set environment variables

### Local Server Production Setup

#### Process Manager Setup

```bash
# Install PM2 globally
npm install -g pm2

# Create ecosystem file
# ecosystem.config.js
module.exports = {
  apps: [{
    name: 'climbing-local-server',
    script: './server.js',
    cwd: './local-server',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log'
  }, {
    name: 'tunnel-manager',
    script: './tunnel-manager.js',
    cwd: './local-server',
    env: {
      NODE_ENV: 'production'
    },
    autorestart: true,
    max_restarts: 10
  }]
};

# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### Service Setup (Linux)

```bash
# Create systemd service file
sudo nano /etc/systemd/system/climbing-chatbot.service

# Service file content:
[Unit]
Description=Climbing Chatbot Local Server
After=network.target

[Service]
Type=simple
User=your-username
WorkingDirectory=/path/to/climbing-squarespace-chatbot/local-server
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3001

[Install]
WantedBy=multi-user.target

# Enable and start service
sudo systemctl enable climbing-chatbot
sudo systemctl start climbing-chatbot
```

### Security Configuration

#### Environment Variables

**Production .env (cloud-bridge):**
```env
NODE_ENV=production
PORT=${PORT}
TUNNEL_URL=${TUNNEL_URL}
LOCAL_SERVER_URL=https://your-ngrok-url.ngrok.io
CORS_ORIGINS=https://your-squarespace-site.com,https://your-squarespace-site.squarespace.com
```

#### Security Headers

Add to cloud bridge:
```javascript
// Security middleware
const helmet = require('helmet');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      connectSrc: ["'self'", "https:"],
    },
  },
}));

// Rate limiting
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/chat', limiter);
```

---

## Monitoring and Maintenance

### Health Monitoring Setup

```bash
# Start continuous health monitoring
cd testing
node scripts/health-check-all.js --continuous

# Or schedule as cron job (Linux/Mac)
# crontab -e
# Add: */5 * * * * cd /path/to/project/testing && node scripts/health-check-all.js >> /tmp/health-check.log 2>&1
```

### Performance Monitoring

```bash
# Start monitoring dashboard
cd testing
npm run monitor

# Access dashboard at http://localhost:3333
```

### Log Management

#### Log Rotation Setup

Create `logrotate.conf`:
```bash
/path/to/project/*/logs/*.log {
    daily
    missingok
    rotate 7
    compress
    notifempty
    create 644 your-user your-group
    postrotate
        pm2 reloadLogs
    endscript
}
```

#### Automated Cleanup

```bash
# Add to crontab for daily cleanup
0 2 * * * find /path/to/project -name "*.log" -type f -mtime +7 -delete
```

### Backup Strategy

```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="/backups/climbing-chatbot"
DATE=$(date +%Y%m%d-%H%M%S)

# Create backup directory
mkdir -p "$BACKUP_DIR/$DATE"

# Backup configuration files
cp cloud-bridge/.env "$BACKUP_DIR/$DATE/cloud-bridge.env"
cp local-server/.env "$BACKUP_DIR/$DATE/local-server.env"

# Backup recent logs (last 24 hours)
find */logs -name "*.log" -newermt "24 hours ago" -exec cp {} "$BACKUP_DIR/$DATE/" \;

# Compress backup
tar -czf "$BACKUP_DIR/backup-$DATE.tar.gz" -C "$BACKUP_DIR" "$DATE"
rm -rf "$BACKUP_DIR/$DATE"

# Keep only last 30 days of backups
find "$BACKUP_DIR" -name "backup-*.tar.gz" -mtime +30 -delete

echo "Backup completed: backup-$DATE.tar.gz"
```

---

## Troubleshooting

### Quick Diagnostic Commands

```bash
# System health check
cd testing
node scripts/health-check-all.js

# Integration verification
node scripts/verify-integration.js

# Service status check
curl http://localhost:3000/health
curl http://localhost:3001/health

# Check running processes
ps aux | grep node
netstat -tulpn | grep -E ":300[01]"
```

### Common Issues and Solutions

#### 1. Services Won't Start
```bash
# Check ports
lsof -ti:3000,3001 | xargs kill -9  # Mac/Linux
# Windows: Use Task Manager or netstat -ano | findstr :3000

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

#### 2. Tunnel Connection Issues
```bash
# Reset tunnel
pkill ngrok
cd local-server
npm run tunnel

# Check tunnel status
curl http://localhost:3000/status
```

#### 3. Widget Not Loading
- Verify CORS settings in cloud bridge
- Check browser console for errors
- Ensure correct API endpoint in widget config
- Verify Squarespace code block implementation

#### 4. Performance Issues
```bash
# Monitor resource usage
top -p $(pgrep -f "node")

# Check memory usage
node --inspect cloud-bridge/index.js
# Connect Chrome DevTools for memory profiling
```

### Advanced Troubleshooting

For complex issues, refer to:
- [TROUBLESHOOTING_GUIDE.md](./TROUBLESHOOTING_GUIDE.md)
- Health check logs in `testing/logs/health-checks/`
- Service logs in respective `logs/` directories
- Monitoring dashboard at `http://localhost:3333`

---

## Integration Verification Checklist

### Pre-Deployment Checklist

- [ ] **Environment Setup**
  - [ ] Node.js 16+ installed
  - [ ] All dependencies installed
  - [ ] Configuration files created
  - [ ] Log directories exist

- [ ] **Service Configuration**
  - [ ] Local server starts on port 3001
  - [ ] Cloud bridge starts on port 3000
  - [ ] Tunnel connects successfully
  - [ ] Environment variables set correctly

- [ ] **Integration Testing**
  - [ ] Health endpoints respond (200 OK)
  - [ ] Status endpoints return valid data
  - [ ] End-to-end message flow works
  - [ ] Error handling functions correctly

- [ ] **Performance Verification**
  - [ ] Response times < 5 seconds
  - [ ] System handles 10+ concurrent messages
  - [ ] Memory usage stable over time
  - [ ] No memory leaks detected

- [ ] **Security Check**
  - [ ] CORS properly configured
  - [ ] Input validation working
  - [ ] Error messages don't expose sensitive info
  - [ ] Rate limiting enabled (production)

### Post-Deployment Checklist

- [ ] **Production Verification**
  - [ ] Cloud bridge deployed and accessible
  - [ ] Webhook endpoints working
  - [ ] SSL certificates valid
  - [ ] Domain name configured

- [ ] **Widget Integration**
  - [ ] Widget loads on Squarespace site
  - [ ] Chat functionality works end-to-end
  - [ ] Mobile responsiveness verified
  - [ ] Accessibility features working

- [ ] **Monitoring Setup**
  - [ ] Health checks automated
  - [ ] Log rotation configured
  - [ ] Backup strategy implemented
  - [ ] Alert notifications set up

- [ ] **Documentation Complete**
  - [ ] Setup guide reviewed
  - [ ] Troubleshooting guide accessible
  - [ ] API documentation updated
  - [ ] User guide available

---

## Final Steps

### Success Verification

Run the complete verification suite:

```bash
cd testing
npm run test:all
node scripts/verify-integration.js
node scripts/health-check-all.js
```

### Documentation

Ensure you have:
- [ ] This setup guide
- [ ] [TROUBLESHOOTING_GUIDE.md](./TROUBLESHOOTING_GUIDE.md)
- [ ] Component README files
- [ ] API documentation
- [ ] User guide for the widget

### Maintenance Schedule

Set up regular maintenance:
- **Daily**: Health check monitoring
- **Weekly**: Performance review and optimization
- **Monthly**: Security updates and dependency updates
- **Quarterly**: Full system backup and disaster recovery test

---

## Getting Support

If you encounter issues not covered in this guide:

1. **Check logs** in respective `logs/` directories
2. **Run diagnostics** using provided scripts
3. **Review troubleshooting guide** for specific error messages
4. **Collect system information** using health check scripts
5. **Document the issue** with logs, configuration, and steps to reproduce

### Useful Commands Reference

```bash
# Complete system restart
cd testing && node scripts/restart-all.js

# Generate support package
node scripts/create-support-package.js

# Reset to clean state
node scripts/clean-reset.js

# Update all dependencies
npm run update-all
```

---

## Conclusion

Your climbing chatbot system is now fully set up and ready for production use! The system includes:

- ✅ Complete message pipeline (Widget → Cloud Bridge → Local Server)
- ✅ Comprehensive testing suite
- ✅ Real-time monitoring dashboard
- ✅ Automated health checking
- ✅ Production deployment guides
- ✅ Troubleshooting documentation

**Next Steps:**
1. Customize the chat responses in your local server
2. Style the widget to match your Squarespace site
3. Set up monitoring alerts for production
4. Plan regular maintenance and updates

Happy climbing! 🧗‍♂️