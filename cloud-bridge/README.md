# Cloud Bridge - Squarespace Message Router

A lightweight Express.js server designed for cloud deployment that receives messages from Squarespace and forwards them to your local server via ngrok tunnel.

## 🎯 Purpose

The Cloud Bridge acts as a reliable intermediary between Squarespace and your local development server:

- **Receives** webhook messages from Squarespace
- **Forwards** them to your local server through ngrok tunnel
- **Handles** connection failures gracefully
- **Returns** appropriate responses to Squarespace
- **Provides** monitoring and health check capabilities

## 🏗️ Architecture

```
Squarespace → Cloud Bridge → ngrok Tunnel → Local Server
     ↓             ↓              ↓            ↓
   Webhook    (Railway/Render)   (HTTPS)   (localhost:3001)
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your tunnel URL
```

### 3. Start Server

```bash
npm start
```

### 4. Test Endpoints

```bash
npm test
```

## 📡 API Endpoints

### POST /chat
Main endpoint for Squarespace messages.

**Request:**
```json
{
  "message": "User's message",
  "userId": "optional-user-id",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

**Response:**
```json
{
  "reply": "Message processed successfully",
  "status": "success",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "processingTimeMs": 150,
  "processedBy": "cloud-bridge"
}
```

### GET /health
Service health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "service": "cloud-bridge",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 3600,
  "tunnel": {
    "tunnelUrl": "https://abc123.ngrok-free.app",
    "healthStatus": "healthy"
  }
}
```

### GET /status
Detailed status information.

**Response:**
```json
{
  "service": "cloud-bridge",
  "status": "operational",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "tunnel": {
    "tunnelUrl": "https://abc123.ngrok-free.app",
    "healthStatus": "healthy",
    "lastHealthCheck": {...}
  }
}
```

### GET /
Service information and available endpoints.

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `TUNNEL_URL` | ngrok tunnel URL | - | ✅ |
| `NODE_ENV` | Environment mode | `development` | ❌ |
| `PORT` | Server port | `3000` | ❌ |
| `ENABLE_DETAILED_LOGGING` | Verbose logging | `true` | ❌ |
| `HEALTH_CHECK_INTERVAL` | Health check interval (ms) | `60000` | ❌ |
| `REQUEST_TIMEOUT` | Request timeout (ms) | `30000` | ❌ |
| `MAX_RETRIES` | Max retry attempts | `3` | ❌ |
| `RETRY_DELAY` | Retry delay (ms) | `2000` | ❌ |

### Tunnel Integration

The service automatically discovers your tunnel URL using multiple methods:

1. **Environment Variable**: `TUNNEL_URL` (recommended for production)
2. **File System**: Reads from `../local-server/logs/tunnel-url.txt`
3. **Auto-refresh**: Monitors tunnel health and updates URL when needed

## 🏥 Health Monitoring

### Built-in Health Checks

- **Service Health**: Checks if the Express server is responding
- **Tunnel Health**: Verifies ngrok tunnel connectivity  
- **Local Server Health**: Tests connection to your local server
- **Endpoint Functionality**: Validates chat endpoint operation

### Health Check Script

```bash
# Run comprehensive health check
node health-check.js

# Check specific component
node health-check.js service
node health-check.js tunnel
node health-check.js chat

# Start continuous monitoring
node health-check.js monitor

# Generate JSON report
node health-check.js report
```

### Monitoring Examples

```bash
# Monitor every 30 seconds
node health-check.js monitor 30000

# Check tunnel connectivity
node health-check.js tunnel

# Generate health report for external monitoring
node health-check.js report > health-report.json
```

## 🧪 Testing

### Test Suite

```bash
# Run all tests
npm test

# Performance test
npm test -- --perf

# Custom performance test
npm test -- --perf --requests=50

# Test specific base URL
TEST_BASE_URL=https://myapp.railway.app npm test
```

### Manual Testing

```bash
# Test health endpoint
curl https://your-app.com/health

# Test chat endpoint
curl -X POST https://your-app.com/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Test message","userId":"test-user"}'

# Test status endpoint
curl https://your-app.com/status
```

## ☁️ Cloud Deployment

### Supported Platforms

- **Railway** - Automatic deployment with zero config
- **Render** - Free tier available with blueprint deployment
- **Heroku** - Classic platform with extensive documentation

### Quick Deploy Links

- [Deploy to Railway](https://railway.app/new) (connect GitHub repo)
- [Deploy to Render](https://render.com/deploy) (use blueprint)

### Environment Setup

After deployment, set your tunnel URL:

```bash
# Railway CLI
railway variables set TUNNEL_URL=https://your-tunnel.ngrok-free.app

# Heroku CLI
heroku config:set TUNNEL_URL=https://your-tunnel.ngrok-free.app

# Render - set in dashboard environment variables
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

## 🔗 Integration

### Squarespace Integration

Use your deployed cloud bridge URL as the webhook endpoint in Squarespace:

```javascript
// In Squarespace Code Injection
const WEBHOOK_URL = 'https://your-app.com/chat';

fetch(WEBHOOK_URL, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    message: userInput,
    userId: getCurrentUserId(),
    timestamp: new Date().toISOString()
  })
});
```

### Local Server Integration

Ensure your local server is running with ngrok tunnel:

```bash
# In local-server directory
npm start          # Start local server
npm run tunnel     # Start ngrok tunnel
```

## 🛠️ Error Handling

### Graceful Failure Modes

1. **Tunnel Unavailable**: Returns acknowledgment to Squarespace, logs message
2. **Local Server Down**: Provides fallback response, maintains Squarespace connection
3. **Network Timeout**: Retries with exponential backoff
4. **Malformed Requests**: Returns appropriate error codes with helpful messages

### Retry Logic

- **Automatic Retries**: Up to 3 attempts with 2-second delays
- **Circuit Breaker**: Prevents cascade failures
- **Health Recovery**: Automatically restores service when tunnel comes back online

### Error Responses

The service always returns a 200 OK to Squarespace (to prevent retries) with error details in the response body:

```json
{
  "reply": "Thank you for your message. We're experiencing technical difficulties but your message has been received.",
  "status": "partial_success",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "note": "Local server temporarily unavailable - message logged"
}
```

## 📊 Monitoring & Logging

### Request Logging

All requests are logged with:
- Timestamp
- HTTP method and path
- User agent
- Request body (truncated for security)
- Processing time
- Response status

### Health Monitoring

- **Automatic**: Built-in health checks every 60 seconds
- **Manual**: Health check scripts and endpoints
- **External**: Integrate with UptimeRobot, Pingdom, or similar services

### Production Monitoring

Set up monitoring for these endpoints:
- `GET /health` - Service health
- `GET /status` - Detailed status
- Monitor for 4xx/5xx errors
- Track response times

## 🔒 Security

### CORS Configuration

Configured to accept requests from:
- Squarespace domains (`*.squarespace.com`, `*.sqsp.com`)
- Local development (`localhost:3000`)

### Environment Security

- Never commit `.env` files
- Use platform environment variables in production
- Rotate tunnel URLs regularly
- Monitor access logs

### Input Validation

- Validates required message fields
- Limits request body size (10MB)
- Sanitizes log output
- Implements request timeouts

## 🚨 Troubleshooting

### Common Issues

#### "Tunnel URL not found"
- Check if local server is running: `curl http://localhost:3001/health`
- Verify ngrok tunnel: `curl https://your-tunnel.ngrok-free.app/health`
- Update TUNNEL_URL environment variable

#### "Connection refused"
- Local server may be down
- Tunnel may have expired
- Check firewall settings
- Verify port configuration

#### "504 Gateway Timeout"
- Local server taking too long to respond
- Network connectivity issues
- Increase timeout settings

### Debug Mode

```bash
# Enable debug logging
NODE_ENV=development npm start

# Check tunnel file
cat ../local-server/logs/tunnel-url.txt

# Test tunnel manually
curl https://your-tunnel.ngrok-free.app/health
```

### Support

1. Check logs for error messages
2. Run health checks: `node health-check.js`
3. Test individual components
4. Verify environment variables
5. Check platform-specific documentation

## 📦 Dependencies

### Production Dependencies

- **express** (^4.18.2) - Web framework
- **cors** (^2.8.5) - CORS middleware
- **axios** (^1.6.0) - HTTP client for tunnel requests
- **dotenv** (^16.3.1) - Environment variable management

### Key Features

- **Minimal footprint** - Only essential dependencies
- **Cloud optimized** - Designed for Railway, Render, Heroku
- **Auto-scaling ready** - Stateless design supports horizontal scaling
- **Monitoring built-in** - Health checks and status reporting included

## 🔄 Development Workflow

### Local Development

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Start in development mode
NODE_ENV=development npm start

# Run tests
npm test

# Check health
node health-check.js
```

### Production Deployment

```bash
# Deploy to Railway
railway up

# Deploy to Render
git push origin main  # (if auto-deploy enabled)

# Deploy to Heroku
git push heroku main
```

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/new-feature`
3. Make changes and test: `npm test`
4. Commit changes: `git commit -m "Add new feature"`
5. Push to branch: `git push origin feature/new-feature`
6. Submit pull request

## 📚 Documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) - Detailed deployment guide
- [.env.example](./.env.example) - Environment configuration reference
- [package.json](./package.json) - Dependencies and scripts
- [Test Script](./test-endpoints.js) - Endpoint testing utilities
- [Health Check](./health-check.js) - Health monitoring utilities

---

🧗‍♂️ **Built for the Climbing Chatbot Project** - Connecting Squarespace to your local development server with reliability and ease.