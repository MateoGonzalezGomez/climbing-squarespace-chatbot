# Cloud Bridge Deployment Guide

This guide covers deploying the Cloud Bridge to various cloud platforms.

## 🚀 Deployment Platforms

### Railway Deployment

Railway provides easy deployment with automatic HTTPS and scaling.

#### 1. Prepare Your Repository

```bash
# Ensure your code is in a Git repository
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/your-username/climbing-squarespace-chatbot.git
git push -u origin main
```

#### 2. Deploy to Railway

**Option A: Using Railway CLI**

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Initialize and deploy
railway init
railway up
```

**Option B: Using Railway Dashboard**

1. Go to [Railway.app](https://railway.app)
2. Sign in with GitHub
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your repository
5. Choose `cloud-bridge` as root directory
6. Railway will automatically detect Node.js and deploy

#### 3. Configure Environment Variables

In Railway dashboard, go to your project → Variables:

```
TUNNEL_URL=https://your-ngrok-tunnel.ngrok-free.app
NODE_ENV=production
```

#### 4. Set Up Custom Domain (Optional)

1. In Railway dashboard, go to Settings
2. Add your custom domain
3. Update DNS records as instructed

### Render Deployment

Render offers free tier hosting with automatic SSL.

#### 1. Deploy Using Blueprint

**Option A: One-Click Deploy**

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

**Option B: Manual Setup**

1. Go to [Render.com](https://render.com)
2. Sign in with GitHub
3. Click "New" → "Blueprint"
4. Connect your repository
5. Select `cloud-bridge/render.yaml` as blueprint file
6. Click "Apply"

#### 2. Configure Environment Variables

In Render dashboard, go to your service → Environment:

```
TUNNEL_URL=https://your-ngrok-tunnel.ngrok-free.app
NODE_ENV=production
```

### Heroku Deployment

#### 1. Prepare Heroku Files

Create `Procfile` in cloud-bridge directory:

```
web: npm start
```

#### 2. Deploy to Heroku

```bash
# Install Heroku CLI
# https://devcenter.heroku.com/articles/heroku-cli

# Login to Heroku
heroku login

# Create Heroku app
heroku create your-app-name

# Set environment variables
heroku config:set TUNNEL_URL=https://your-ngrok-tunnel.ngrok-free.app
heroku config:set NODE_ENV=production

# Deploy
git push heroku main
```

## 🔧 Configuration

### Required Environment Variables

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `TUNNEL_URL` | Your ngrok tunnel URL | `https://abc123.ngrok-free.app` | ✅ Yes |
| `NODE_ENV` | Node environment | `production` | ✅ Yes |
| `PORT` | Server port (auto-set by platforms) | `3000` | ❌ Auto |

### Optional Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ENABLE_DETAILED_LOGGING` | Enable verbose logging | `true` |
| `HEALTH_CHECK_INTERVAL` | Health check interval (ms) | `60000` |
| `REQUEST_TIMEOUT` | Request timeout (ms) | `30000` |
| `MAX_RETRIES` | Max retry attempts | `3` |
| `RETRY_DELAY` | Delay between retries (ms) | `2000` |

## 🔗 Tunnel Integration

### Setting Up Tunnel URL

1. **Start your local server** (from `local-server` directory):
   ```bash
   npm start
   ```

2. **Start ngrok tunnel** (from `local-server` directory):
   ```bash
   npm run tunnel
   ```

3. **Get tunnel URL**:
   ```bash
   node get-tunnel-url.js url
   ```

4. **Update cloud environment**:
   ```bash
   # Railway
   railway variables set TUNNEL_URL=https://your-tunnel.ngrok-free.app
   
   # Render (via dashboard or CLI)
   # Heroku
   heroku config:set TUNNEL_URL=https://your-tunnel.ngrok-free.app
   ```

### Automated Tunnel URL Updates

For production setups, consider these approaches:

#### Option 1: Webhook Updates (Recommended)

Set up a webhook to automatically update the cloud environment when tunnel URL changes:

```javascript
// In your local server
const updateCloudEnvironment = async (newTunnelUrl) => {
  // Update Railway
  await fetch('https://api.railway.app/graphql', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.RAILWAY_API_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      query: `
        mutation {
          variableUpsert(
            environmentId: "${process.env.RAILWAY_ENVIRONMENT_ID}"
            name: "TUNNEL_URL"
            value: "${newTunnelUrl}"
          ) {
            id
          }
        }
      `
    })
  });
};
```

#### Option 2: Periodic Updates

Set up a cron job to regularly update tunnel URLs:

```bash
# Update every 30 minutes
*/30 * * * * /path/to/update-tunnel-url.sh
```

## 🏥 Health Monitoring

### Health Check Endpoints

| Endpoint | Purpose | Response |
|----------|---------|----------|
| `GET /health` | Service health | Health status + tunnel info |
| `GET /status` | Detailed status | Full system status |
| `GET /` | Service info | Basic service information |

### Monitoring Setup

#### Uptime Monitoring

Use these services to monitor your deployment:

1. **UptimeRobot** (Free)
   - Monitor: `https://your-app.com/health`
   - Alert on non-200 responses

2. **Pingdom**
   - Monitor: `https://your-app.com/health`
   - Set 5-minute intervals

3. **Railway/Render Built-in**
   - Both platforms provide basic uptime monitoring
   - Check platform dashboards for metrics

#### Health Check Script

Run periodic health checks:

```bash
# Check health every 5 minutes
*/5 * * * * curl -f https://your-app.com/health || echo "Health check failed"
```

### Log Monitoring

#### Railway Logs

```bash
# View real-time logs
railway logs

# View logs from specific time
railway logs --since 1h
```

#### Render Logs

1. Go to Render dashboard
2. Select your service
3. Click "Logs" tab
4. View real-time or historical logs

#### Heroku Logs

```bash
# View real-time logs
heroku logs --tail

# View last 1500 lines
heroku logs --num 1500
```

## 🔒 Security

### Environment Security

1. **Never commit sensitive data**:
   - Use `.env` files for local development
   - Use platform environment variables for production
   - Add `.env` to `.gitignore`

2. **Secure tunnel URLs**:
   - Use ngrok authentication tokens
   - Consider IP restrictions
   - Monitor tunnel access logs

3. **API Security**:
   - Implement rate limiting if needed
   - Monitor for suspicious traffic
   - Use HTTPS only

### CORS Configuration

Update CORS settings for your Squarespace domain:

```javascript
app.use(cors({
  origin: ['https://your-squarespace-site.com'],
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

## 🚨 Troubleshooting

### Common Issues

#### 1. Tunnel Connection Failed

**Symptoms**: 504 Gateway Timeout, Connection Refused

**Solutions**:
```bash
# Check local server is running
curl http://localhost:3001/health

# Check tunnel is active
curl https://your-tunnel.ngrok-free.app/health

# Restart tunnel
npm run tunnel:restart

# Update cloud environment
railway variables set TUNNEL_URL=https://new-tunnel.ngrok-free.app
```

#### 2. Deployment Failed

**Railway**:
```bash
# Check build logs
railway logs --deployment

# Check service status
railway status
```

**Render**:
- Check build logs in Render dashboard
- Verify root directory is set to `cloud-bridge`
- Check Node.js version compatibility

**Heroku**:
```bash
# Check dyno status
heroku ps

# Check logs
heroku logs --tail

# Restart dyno
heroku restart
```

#### 3. Environment Variables Not Set

```bash
# Railway
railway variables

# Heroku
heroku config

# Check in service dashboard for Render
```

### Debug Mode

Enable debug mode for development:

```bash
# Set debug environment
NODE_ENV=development
ENABLE_DETAILED_LOGGING=true

# Run with additional logging
npm start
```

### Testing Deployment

1. **Test health endpoint**:
   ```bash
   curl https://your-app.com/health
   ```

2. **Test chat endpoint**:
   ```bash
   curl -X POST https://your-app.com/chat \
     -H "Content-Type: application/json" \
     -d '{"message":"Test message","userId":"test"}'
   ```

3. **Run test suite**:
   ```bash
   BASE_URL=https://your-app.com npm test
   ```

## 📊 Performance Optimization

### Platform-Specific Optimizations

#### Railway
- Use appropriate service plan for traffic
- Enable auto-scaling if available
- Monitor resource usage

#### Render
- Choose appropriate instance type
- Use CDN for static assets
- Monitor response times

#### Heroku
- Use appropriate dyno type
- Consider Heroku Redis for caching
- Monitor dyno metrics

### Application Optimizations

1. **Connection Pooling**:
   ```javascript
   // Configure axios for connection reuse
   const agent = new https.Agent({
     keepAlive: true,
     maxSockets: 10
   });
   ```

2. **Request Caching**:
   ```javascript
   // Cache tunnel health checks
   const cache = new Map();
   ```

3. **Monitoring**:
   - Track response times
   - Monitor memory usage
   - Set up alerts

## 🎯 Integration with Squarespace

Once deployed, use your cloud bridge URL in Squarespace:

```html
<!-- In your Squarespace code injection -->
<script>
const WEBHOOK_URL = 'https://your-app.com/chat';

// Send message to cloud bridge
fetch(WEBHOOK_URL, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    message: userMessage,
    userId: userId,
    timestamp: new Date().toISOString()
  })
});
</script>
```

## 📝 Support

For deployment issues:

1. Check platform documentation:
   - [Railway Docs](https://docs.railway.app/)
   - [Render Docs](https://docs.render.com/)
   - [Heroku Docs](https://devcenter.heroku.com/)

2. Test locally first:
   ```bash
   npm install
   npm start
   npm test
   ```

3. Check logs for error messages
4. Verify environment variables are set correctly
5. Test tunnel connectivity manually

## 🔄 Updates and Maintenance

### Updating Your Deployment

1. **Push code changes**:
   ```bash
   git add .
   git commit -m "Update cloud bridge"
   git push origin main
   ```

2. **Automatic deployment** (if enabled) will trigger
3. **Manual deployment**:
   ```bash
   # Railway
   railway up
   
   # Heroku
   git push heroku main
   ```

### Monitoring Deployments

- Set up alerts for deployment failures
- Monitor health endpoints post-deployment
- Keep rollback plan ready
- Test critical functionality after updates

This completes the deployment guide for your Cloud Bridge service!