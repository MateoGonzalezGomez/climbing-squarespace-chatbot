const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'https://*.squarespace.com', 'https://*.sqsp.com'],
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path} - ${req.ip}`);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('Request body:', JSON.stringify(req.body, null, 2));
  }
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  const healthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    port: PORT
  };
  
  console.log('Health check requested');
  res.json(healthStatus);
});

// Main message endpoint
app.post('/api/message', (req, res) => {
  try {
    const { message, userId, timestamp } = req.body;
    
    // Validate required fields
    if (!message) {
      console.log('❌ Missing required field: message');
      return res.status(400).json({
        reply: 'Missing required field: message',
        status: 'error',
        timestamp: new Date().toISOString()
      });
    }
    
    // Log the incoming message
    console.log('\n🔥 NEW MESSAGE RECEIVED:');
    console.log('─'.repeat(50));
    console.log(`User ID: ${userId || 'anonymous'}`);
    console.log(`Message: ${message}`);
    console.log(`Client Timestamp: ${timestamp || 'not provided'}`);
    console.log(`Server Timestamp: ${new Date().toISOString()}`);
    console.log('─'.repeat(50));
    
    // Create response
    const response = {
      reply: `Message received: "${message}". This is a basic acknowledgment from the local server.`,
      status: 'success',
      timestamp: new Date().toISOString(),
      messageLength: message.length,
      processedBy: 'local-server'
    };
    
    // Log the response
    console.log('📤 SENDING RESPONSE:', JSON.stringify(response, null, 2));
    console.log('');
    
    res.json(response);
    
  } catch (error) {
    console.error('❌ ERROR in /api/message:', error);
    
    res.status(500).json({
      reply: 'Internal server error occurred while processing your message.',
      status: 'error',
      timestamp: new Date().toISOString(),
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Climbing Chatbot Local Server',
    status: 'running',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: 'GET /health',
      message: 'POST /api/message'
    }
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
      message: 'POST /api/message'
    }
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('❌ GLOBAL ERROR HANDLER:', error);
  res.status(500).json({
    reply: 'An unexpected error occurred.',
    status: 'error',
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log('🚀 Climbing Chatbot Local Server Started');
  console.log('=' .repeat(50));
  console.log(`📍 Server running on: http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log(`💬 Message endpoint: POST http://localhost:${PORT}/api/message`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📅 Started at: ${new Date().toISOString()}`);
  console.log('=' .repeat(50));
  console.log('Ready to receive messages from Squarespace! 🧗‍♂️');
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n🛑 SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n🛑 SIGINT received, shutting down gracefully...');
  process.exit(0);
});