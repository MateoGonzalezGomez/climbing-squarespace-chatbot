const express = require('express');
const cors = require('cors');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Global variables
let tunnelUrl = null;
let lastTunnelCheck = null;
let tunnelHealthStatus = 'unknown';

// Middleware
app.use(cors({
  origin: ['https://*.squarespace.com', 'https://*.sqsp.com', 'https://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'User-Agent']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path} - ${req.get('user-agent')?.substring(0, 50) || 'unknown'}`);
  
  // Log request body for POST requests (but limit size for security)
  if (req.method === 'POST' && req.body) {
    const bodyStr = JSON.stringify(req.body);
    const truncatedBody = bodyStr.length > 500 ? bodyStr.substring(0, 500) + '...' : bodyStr;
    console.log('Request body:', truncatedBody);
  }
  
  next();
});

// Tunnel URL Management
class TunnelManager {
  constructor() {
    this.tunnelUrl = null;
    this.lastHealthCheck = null;
    this.healthCheckInterval = null;
    this.maxRetries = 3;
    this.retryDelay = 2000;
  }

  // Get tunnel URL from environment variable or file
  async getTunnelUrl() {
    // First try environment variable (for cloud deployment)
    if (process.env.TUNNEL_URL) {
      this.tunnelUrl = process.env.TUNNEL_URL;
      console.log('Using tunnel URL from environment variable');
      return this.tunnelUrl;
    }

    // Fallback to file method (for local development)
    try {
      const urlFile = path.join(__dirname, '../local-server/logs/tunnel-url.txt');
      
      if (fs.existsSync(urlFile)) {
        const url = fs.readFileSync(urlFile, 'utf8').trim();
        if (url && url.startsWith('https://')) {
          this.tunnelUrl = url;
          console.log('Loaded tunnel URL from file:', url);
          return this.tunnelUrl;
        }
      }
    } catch (error) {
      console.warn('Failed to read tunnel URL from file:', error.message);
    }

    throw new Error('No tunnel URL available. Set TUNNEL_URL environment variable or ensure local tunnel is running.');
  }

  // Check if tunnel is healthy
  async checkTunnelHealth() {
    if (!this.tunnelUrl) {
      throw new Error('No tunnel URL available for health check');
    }

    try {
      const response = await axios.get(`${this.tunnelUrl}/health`, {
        timeout: 10000,
        headers: {
          'User-Agent': 'CloudBridge/1.0',
          'ngrok-skip-browser-warning': 'true'
        },
        validateStatus: (status) => status === 200
      });

      this.lastHealthCheck = {
        timestamp: new Date().toISOString(),
        status: 'healthy',
        statusCode: response.status,
        responseTime: response.headers['response-time'] || 'unknown'
      };

      tunnelHealthStatus = 'healthy';
      return true;

    } catch (error) {
      this.lastHealthCheck = {
        timestamp: new Date().toISOString(),
        status: 'unhealthy',
        error: error.message,
        code: error.code
      };

      tunnelHealthStatus = 'unhealthy';
      throw error;
    }
  }

  // Initialize tunnel connection with retries
  async initialize() {
    let lastError;
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        console.log(`Initializing tunnel connection (attempt ${attempt}/${this.maxRetries})...`);
        
        await this.getTunnelUrl();
        await this.checkTunnelHealth();
        
        console.log('✅ Tunnel connection initialized successfully');
        console.log('🔗 Tunnel URL:', this.tunnelUrl);
        
        // Start health monitoring
        this.startHealthMonitoring();
        return this.tunnelUrl;

      } catch (error) {
        lastError = error;
        console.warn(`❌ Tunnel initialization attempt ${attempt} failed:`, error.message);
        
        if (attempt < this.maxRetries) {
          console.log(`⏱️  Retrying in ${this.retryDelay / 1000} seconds...`);
          await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        }
      }
    }

    console.error('🚨 Failed to initialize tunnel connection after all attempts');
    throw lastError;
  }

  // Start periodic health monitoring
  startHealthMonitoring(interval = 60000) {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }

    this.healthCheckInterval = setInterval(async () => {
      try {
        await this.checkTunnelHealth();
        // console.log('🏥 Tunnel health check: OK');
      } catch (error) {
        console.warn('🏥 Tunnel health check failed:', error.message);
        
        // Try to refresh tunnel URL on health failure
        try {
          await this.getTunnelUrl();
          await this.checkTunnelHealth();
          console.log('🔄 Tunnel URL refreshed and health restored');
        } catch (refreshError) {
          console.error('🚨 Failed to refresh tunnel connection:', refreshError.message);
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

  // Forward request to tunnel with retries
  async forwardRequest(endpoint, data, options = {}) {
    if (!this.tunnelUrl) {
      await this.getTunnelUrl();
    }

    const url = `${this.tunnelUrl}${endpoint}`;
    const requestConfig = {
      method: 'POST',
      url: url,
      data: data,
      timeout: options.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'CloudBridge/1.0',
        'ngrok-skip-browser-warning': 'true',
        ...options.headers
      },
      validateStatus: (status) => status >= 200 && status < 300
    };

    let lastError;
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        console.log(`🔄 Forwarding to tunnel (attempt ${attempt}/${this.maxRetries}):`, url);
        
        const response = await axios(requestConfig);
        
        console.log('✅ Successfully forwarded request');
        console.log('📥 Response status:', response.status);
        console.log('📥 Response data:', JSON.stringify(response.data, null, 2));
        
        return response.data;

      } catch (error) {
        lastError = error;
        const errorMsg = error.response?.data?.message || error.message;
        console.warn(`❌ Forward attempt ${attempt} failed:`, errorMsg);
        
        if (attempt < this.maxRetries) {
          console.log(`⏱️  Retrying in ${this.retryDelay / 1000} seconds...`);
          await new Promise(resolve => setTimeout(resolve, this.retryDelay));
          
          // Try to refresh tunnel URL if connection failed
          if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
            try {
              await this.getTunnelUrl();
            } catch (refreshError) {
              console.warn('Failed to refresh tunnel URL:', refreshError.message);
            }
          }
        }
      }
    }

    console.error('🚨 Failed to forward request after all attempts');
    throw new Error(`Failed to forward request: ${lastError.message}`);
  }

  // Get current status
  getStatus() {
    return {
      tunnelUrl: this.tunnelUrl,
      healthStatus: tunnelHealthStatus,
      lastHealthCheck: this.lastHealthCheck,
      isMonitoring: !!this.healthCheckInterval,
      timestamp: new Date().toISOString()
    };
  }

  // Shutdown
  shutdown() {
    this.stopHealthMonitoring();
    console.log('🛑 Tunnel manager shut down');
  }
}

// Initialize tunnel manager
const tunnelManager = new TunnelManager();

// Health check endpoint
app.get('/health', (req, res) => {
  const healthStatus = {
    status: 'healthy',
    service: 'cloud-bridge',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    port: PORT,
    tunnel: tunnelManager.getStatus(),
    version: require('./package.json').version
  };
  
  console.log('🏥 Health check requested');
  res.json(healthStatus);
});

// Status endpoint for monitoring
app.get('/status', (req, res) => {
  const status = {
    service: 'cloud-bridge',
    status: tunnelHealthStatus === 'healthy' ? 'operational' : 'degraded',
    timestamp: new Date().toISOString(),
    tunnel: tunnelManager.getStatus(),
    endpoints: {
      health: 'GET /health',
      status: 'GET /status', 
      chat: 'POST /chat'
    }
  };
  
  res.json(status);
});

// Main chat endpoint for Squarespace
app.post('/chat', async (req, res) => {
  const startTime = Date.now();
  
  try {
    const { message, userId, timestamp, ...otherData } = req.body;
    
    // Validate required fields
    if (!message) {
      console.log('❌ Missing required field: message');
      return res.status(400).json({
        reply: 'Message is required',
        status: 'error',
        timestamp: new Date().toISOString(),
        source: 'cloud-bridge'
      });
    }

    // Log incoming message
    console.log('\n🚀 NEW SQUARESPACE MESSAGE RECEIVED:');
    console.log('═'.repeat(60));
    console.log(`📝 Message: ${message}`);
    console.log(`👤 User ID: ${userId || 'anonymous'}`);
    console.log(`⏰ Client Timestamp: ${timestamp || 'not provided'}`);
    console.log(`🌐 User Agent: ${req.get('user-agent')?.substring(0, 100) || 'unknown'}`);
    console.log(`📡 Source IP: ${req.ip}`);
    if (Object.keys(otherData).length > 0) {
      console.log(`📊 Additional Data:`, JSON.stringify(otherData, null, 2));
    }
    console.log('═'.repeat(60));

    // Prepare data for local server
    const forwardData = {
      message,
      userId: userId || 'anonymous',
      timestamp: timestamp || new Date().toISOString(),
      source: 'squarespace-via-cloud-bridge',
      bridgeTimestamp: new Date().toISOString(),
      ...otherData
    };

    // Forward to local server via tunnel
    console.log('📡 Forwarding message to local server...');
    
    try {
      const localResponse = await tunnelManager.forwardRequest('/api/message', forwardData, {
        timeout: 25000 // Give local server enough time to respond
      });

      const processingTime = Date.now() - startTime;
      
      // Return response to Squarespace
      const response = {
        reply: localResponse.reply || 'Message processed successfully',
        status: 'success',
        timestamp: new Date().toISOString(),
        processingTimeMs: processingTime,
        processedBy: 'cloud-bridge',
        localServerResponse: localResponse
      };

      console.log('\n✅ MESSAGE PROCESSING COMPLETE:');
      console.log('─'.repeat(50));
      console.log(`⏱️  Processing time: ${processingTime}ms`);
      console.log(`📤 Response to Squarespace:`, JSON.stringify(response, null, 2));
      console.log('─'.repeat(50));
      console.log('');

      res.json(response);

    } catch (forwardError) {
      console.error('🚨 FORWARD ERROR:', forwardError.message);
      
      // Return graceful fallback response to Squarespace
      const fallbackResponse = {
        reply: 'Thank you for your message. We\'re experiencing technical difficulties but your message has been received. Please try again shortly.',
        status: 'partial_success',
        timestamp: new Date().toISOString(),
        processingTimeMs: Date.now() - startTime,
        processedBy: 'cloud-bridge',
        note: 'Local server temporarily unavailable - message logged'
      };

      console.log('📤 Fallback response to Squarespace:', JSON.stringify(fallbackResponse, null, 2));
      
      // Return 200 to Squarespace so they don't retry
      res.status(200).json(fallbackResponse);
    }

  } catch (error) {
    console.error('💥 CRITICAL ERROR in /chat endpoint:', error);
    
    const errorResponse = {
      reply: 'We\'re sorry, but we\'re experiencing technical difficulties. Please try again later.',
      status: 'error',
      timestamp: new Date().toISOString(),
      processingTimeMs: Date.now() - startTime,
      processedBy: 'cloud-bridge',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    };

    res.status(500).json(errorResponse);
  }
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Climbing Chatbot Cloud Bridge',
    description: 'Receives messages from Squarespace and forwards them to local server via ngrok tunnel',
    status: 'running',
    timestamp: new Date().toISOString(),
    tunnel: tunnelManager.getStatus(),
    endpoints: {
      root: 'GET /',
      health: 'GET /health',
      status: 'GET /status',
      chat: 'POST /chat (main endpoint for Squarespace)'
    },
    version: require('./package.json').version
  });
});

// 404 handler
app.use('*', (req, res) => {
  console.log(`❌ 404 - Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    message: 'Route not found',
    availableEndpoints: {
      root: 'GET /',
      health: 'GET /health',
      status: 'GET /status', 
      chat: 'POST /chat'
    },
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('💥 GLOBAL ERROR HANDLER:', error);
  res.status(500).json({
    message: 'An unexpected error occurred',
    status: 'error',
    timestamp: new Date().toISOString(),
    source: 'cloud-bridge'
  });
});

// Startup sequence
async function startServer() {
  try {
    console.log('🚀 Starting Climbing Chatbot Cloud Bridge...');
    console.log('═'.repeat(60));
    
    // Initialize tunnel connection
    console.log('🔗 Initializing tunnel connection...');
    await tunnelManager.initialize();
    
    // Start Express server
    app.listen(PORT, () => {
      console.log('✅ Cloud Bridge Server Started Successfully!');
      console.log('═'.repeat(60));
      console.log(`📍 Server running on: http://localhost:${PORT}`);
      console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 Tunnel URL: ${tunnelManager.tunnelUrl}`);
      console.log(`🏥 Health check: http://localhost:${PORT}/health`);
      console.log(`📊 Status page: http://localhost:${PORT}/status`);
      console.log(`💬 Chat endpoint: POST http://localhost:${PORT}/chat`);
      console.log(`📅 Started at: ${new Date().toISOString()}`);
      console.log('═'.repeat(60));
      console.log('🎯 Ready to receive messages from Squarespace!');
      console.log('');
    });

  } catch (error) {
    console.error('🚨 STARTUP FAILED:', error.message);
    console.log('');
    console.log('🔧 Troubleshooting:');
    console.log('1. Ensure local server is running');
    console.log('2. Verify tunnel is active (run: npm run tunnel)');
    console.log('3. Check TUNNEL_URL environment variable');
    console.log('4. Review logs for connection issues');
    console.log('');
    
    if (process.env.NODE_ENV !== 'production') {
      console.log('💡 Development mode: Starting server without tunnel (limited functionality)');
      app.listen(PORT, () => {
        console.log(`🟡 Server started in limited mode on port ${PORT}`);
        console.log('⚠️  /chat endpoint will not work without tunnel connection');
      });
    } else {
      process.exit(1);
    }
  }
}

// Graceful shutdown
function gracefulShutdown(signal) {
  console.log(`\n🛑 ${signal} received, shutting down gracefully...`);
  
  tunnelManager.shutdown();
  
  console.log('✅ Shutdown complete');
  process.exit(0);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Unhandled errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

// Start the server
startServer();