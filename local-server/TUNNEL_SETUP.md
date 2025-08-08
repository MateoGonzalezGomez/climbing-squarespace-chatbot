# ngrok Tunnel Setup Guide

Complete setup guide for exposing the local server at `localhost:3001` to the internet using ngrok tunneling.

## 🚀 Quick Start

1. **Install ngrok** (choose one method):
   ```bash
   # Windows with Chocolatey (recommended)
   choco install ngrok
   
   # Or download directly from https://ngrok.com/download
   # Extract to a folder and add to PATH
   ```

2. **Get ngrok Auth Token**:
   - Sign up at https://dashboard.ngrok.com/signup
   - Get your auth token from https://dashboard.ngrok.com/get-started/your-authtoken

3. **Configure Environment**:
   ```bash
   # Copy the template
   copy .env.tunnel.template .env.tunnel
   
   # Edit .env.tunnel and add your auth token
   NGROK_AUTH_TOKEN=your_actual_token_here
   ```

4. **Start Tunnel**:
   ```bash
   node tunnel-manager.js start
   ```

5. **Get Tunnel URL**:
   - Check console output for the tunnel URL
   - Or read from `logs/tunnel-url.txt`
   - Or run: `node tunnel-manager.js status`

## 📋 Installation Methods

### Method 1: Windows with Chocolatey (Recommended)

```bash
# Install Chocolatey first if you haven't
# Visit https://chocolatey.org/install for instructions

# Install ngrok
choco install ngrok

# Verify installation
ngrok version
```

### Method 2: Direct Download

1. Download ngrok from https://ngrok.com/download
2. Extract the .zip file to a folder (e.g., `C:\tools\ngrok\`)
3. Add the folder to your system PATH
4. Verify: `ngrok version`

### Method 3: NPM Package (for Node.js integration)

```bash
npm install -g @ngrok/ngrok
```

## ⚙️ Configuration

### Environment Variables

Copy `.env.tunnel.template` to `.env.tunnel` and configure:

```bash
# Required: Your ngrok authentication token
NGROK_AUTH_TOKEN=your_ngrok_auth_token_here

# Optional: Custom subdomain (requires paid ngrok plan)
NGROK_SUBDOMAIN=climbing-chatbot

# Tunnel Configuration
TUNNEL_PORT=3001
TUNNEL_REGION=us
TUNNEL_PROTOCOL=https

# Health Check Configuration
HEALTH_CHECK_INTERVAL=30000
HEALTH_CHECK_TIMEOUT=5000
HEALTH_CHECK_MAX_RETRIES=3

# Retry Configuration
TUNNEL_RETRY_ATTEMPTS=5
TUNNEL_RETRY_DELAY=2000
TUNNEL_BACKOFF_MULTIPLIER=1.5
```

### ngrok Configuration File

The `ngrok.yml` file provides advanced configuration:

```yaml
version: "2"
authtoken: ${NGROK_AUTH_TOKEN}
region: us
console_ui: true

tunnels:
  climbing-chatbot:
    proto: http
    addr: 3001
    schemes:
      - https
    inspect: true
    bind_tls: true
```

## 🛠️ Usage

### Tunnel Management

#### Start Tunnel
```bash
node tunnel-manager.js start
```

#### Stop Tunnel
```bash
node tunnel-manager.js stop
```

#### Check Status
```bash
node tunnel-manager.js status
```

#### Restart Tunnel
```bash
node tunnel-manager.js restart
```

### Health Monitoring

#### Single Health Check
```bash
node health-check.js check --verbose
```

#### Continuous Monitoring
```bash
node health-check.js monitor --interval 30000
```

#### Check Only Local Server
```bash
node health-check.js local
```

#### Check Only Tunnel
```bash
node health-check.js tunnel
```

### NPM Scripts (after updating package.json)

```bash
# Start tunnel
npm run tunnel:start

# Stop tunnel
npm run tunnel:stop

# Check tunnel status
npm run tunnel:status

# Health check
npm run tunnel:health

# Monitor continuously
npm run tunnel:monitor
```

## 📊 Monitoring & Health Checks

### Automatic Health Monitoring

The tunnel manager includes built-in health monitoring:

- **Interval**: Configurable (default 30 seconds)
- **Timeout**: Configurable (default 5 seconds)  
- **Retries**: Configurable (default 3 attempts)
- **Endpoints**: Monitors both `/health` locally and via tunnel

### Health Check Results

Health checks return detailed status information:

```json
{
  "timestamp": "2025-08-08T10:30:00.000Z",
  "overallStatus": "healthy",
  "checks": {
    "localServer": {
      "status": "healthy",
      "url": "http://localhost:3001/health",
      "duration": "45ms"
    },
    "tunnel": {
      "status": "healthy", 
      "url": "https://abc123.ngrok-free.app",
      "duration": "120ms"
    }
  },
  "summary": {
    "localServer": "OK",
    "tunnel": "OK",
    "overall": "HEALTHY"
  }
}
```

### Log Files

All activities are logged to the `logs/` directory:

- `tunnel-manager.log` - Tunnel management events
- `health-check.log` - Health monitoring results
- `ngrok.log` - ngrok process logs
- `tunnel-url.txt` - Current tunnel URL
- `health-status.json` - Latest health check results

## 🔄 Retry Logic & Failure Handling

### Automatic Recovery

The tunnel manager includes robust retry logic:

1. **Exponential Backoff**: Delays between retries increase exponentially
2. **Maximum Attempts**: Configurable retry limit (default: 5)
3. **Health Monitoring**: Continuous monitoring detects failures
4. **Automatic Restart**: Failed tunnels are automatically restarted

### Configuration

```bash
# Retry Configuration in .env.tunnel
TUNNEL_RETRY_ATTEMPTS=5
TUNNEL_RETRY_DELAY=2000
TUNNEL_BACKOFF_MULTIPLIER=1.5
```

### Failure Scenarios Handled

- ngrok process crashes
- Network connectivity issues
- Authentication failures
- Rate limiting
- Regional service outages

## 🌐 Getting the Tunnel URL

### Method 1: Console Output
When you start the tunnel, the URL is displayed:
```
✅ Tunnel started successfully
URL: https://abc123.ngrok-free.app
Local Port: 3001
```

### Method 2: Status Command
```bash
node tunnel-manager.js status
```

### Method 3: Read from File
```bash
# Windows
type logs\tunnel-url.txt

# Or in Node.js
const fs = require('fs');
const tunnelUrl = fs.readFileSync('./logs/tunnel-url.txt', 'utf8').trim();
```

### Method 4: ngrok API
```bash
curl http://localhost:4040/api/tunnels
```

## 🔗 Integration with Cloud Bridge

### For Task-Worker 2 (Cloud Bridge)

The tunnel URL can be accessed by the cloud bridge through several methods:

#### 1. Environment Variable Export
```bash
# After tunnel starts, export the URL
set TUNNEL_URL=https://abc123.ngrok-free.app
```

#### 2. Read from File
```javascript
// In your cloud bridge code
const fs = require('fs');
const path = require('path');

function getTunnelUrl() {
  const urlFile = path.join(__dirname, '../local-server/logs/tunnel-url.txt');
  if (fs.existsSync(urlFile)) {
    return fs.readFileSync(urlFile, 'utf8').trim();
  }
  throw new Error('Tunnel URL not available');
}

const tunnelUrl = getTunnelUrl();
console.log('Using tunnel URL:', tunnelUrl);
```

#### 3. Health Check Integration
```javascript
// Check tunnel health before using
const { exec } = require('child_process');

function checkTunnelHealth() {
  return new Promise((resolve, reject) => {
    exec('node ../local-server/health-check.js tunnel', (error, stdout) => {
      if (error) {
        reject(error);
      } else {
        const result = JSON.parse(stdout);
        resolve(result);
      }
    });
  });
}
```

## 📁 File Structure

```
local-server/
├── tunnel-manager.js          # Main tunnel management utility
├── health-check.js           # Health monitoring utility
├── ngrok.yml                # ngrok configuration file
├── .env.tunnel              # Environment variables (create from template)
├── .env.tunnel.template     # Environment template
├── TUNNEL_SETUP.md          # This documentation
├── logs/                    # Log directory (auto-created)
│   ├── tunnel-manager.log   # Tunnel management logs
│   ├── health-check.log     # Health check logs
│   ├── ngrok.log           # ngrok process logs
│   ├── tunnel-url.txt      # Current tunnel URL
│   └── health-status.json  # Latest health status
└── package.json            # Updated with tunnel scripts
```

## 🚨 Troubleshooting

### Common Issues

#### 1. "ngrok not found"
**Solution**: Install ngrok and add to PATH
```bash
# Check if ngrok is in PATH
ngrok version

# If not, install using Chocolatey or download manually
choco install ngrok
```

#### 2. "Authentication failed"
**Solution**: Check your auth token
```bash
# Verify token in .env.tunnel
cat .env.tunnel | grep NGROK_AUTH_TOKEN

# Re-authenticate if needed
ngrok config add-authtoken your_token_here
```

#### 3. "Port already in use"
**Solution**: Check if your local server is running
```bash
# Check what's running on port 3001
netstat -an | findstr :3001

# Start your local server first
npm start
```

#### 4. "Tunnel URL not stable"
**Solution**: Use a paid ngrok plan for custom subdomains
```bash
# In .env.tunnel, set:
NGROK_SUBDOMAIN=your-custom-name
```

#### 5. "Health checks failing"
**Solution**: Verify local server health endpoint
```bash
# Test local server directly
curl http://localhost:3001/health

# Check logs
type logs\health-check.log
```

### Debug Mode

Enable verbose logging for troubleshooting:

```bash
# Environment variable
set TUNNEL_LOG_LEVEL=debug

# Or command line
node health-check.js check --verbose
```

### Log Analysis

Check logs for detailed error information:

```bash
# View recent tunnel manager logs
type logs\tunnel-manager.log

# View health check logs
type logs\health-check.log

# View ngrok process logs
type logs\ngrok.log
```

## 🔒 Security Considerations

### Production Use

- **Use HTTPS only**: The configuration enforces HTTPS tunnels
- **Custom domains**: Consider paid plans for stable, brandable URLs
- **IP restrictions**: Use ngrok's IP filtering for production
- **Authentication**: Implement proper authentication in your application

### Development Safety

- **Local only**: The tunnel only exposes your local development server
- **Temporary URLs**: Free ngrok URLs change on each restart
- **Request inspection**: ngrok provides request inspection at http://localhost:4040

## 📚 Additional Resources

- [ngrok Documentation](https://ngrok.com/docs/)
- [ngrok Pricing](https://ngrok.com/pricing)
- [ngrok GitHub](https://github.com/inconshreveable/ngrok)
- [ngrok Status Page](https://status.ngrok.com/)

## 🆘 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review log files in the `logs/` directory
3. Test components individually (local server, tunnel, health checks)
4. Ensure all prerequisites are installed and configured

For ngrok-specific issues, consult their [documentation](https://ngrok.com/docs/) or [support](https://ngrok.com/support).